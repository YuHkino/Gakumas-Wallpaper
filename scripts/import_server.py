"""Serve the built wallpaper with a loopback-only song importer."""

import argparse
import base64
from collections import Counter
import hashlib
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from threading import Lock
from urllib.parse import parse_qs, urlsplit
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
BUILD = ROOT / "build"
DATA = ROOT / "src" / "components"
CATALOG = DATA / "SongData.json"
MARKER = '<meta name="gakumas-local-import" content="1">'
FORMATS = {
    ".mp3": "mp3", ".flac": "flac", ".m4a": "mov",
    ".wav": "wav", ".ogg": "ogg", ".opus": "ogg",
}
MAX_AUDIO = 100 * 1024 * 1024
MAX_DRAFTS = 4
MAX_COVER = 10 * 1024 * 1024


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def media_command(program, *args):
    return subprocess.run(
        [program, "-v", "error", *args],
        check=True, capture_output=True, timeout=30,
    ).stdout


def artwork(source, destination, *stream):
    media_command(
        "ffmpeg", "-nostdin", "-y", "-protocol_whitelist", "file,pipe", "-i", str(source),
        *stream, "-frames:v", "1", "-vf", "scale=768:768:force_original_aspect_ratio=decrease",
        "-threads", "1", "-q:v", "3", str(destination),
    )


def theme(cover):
    pixels = media_command(
        "ffmpeg", "-nostdin", "-protocol_whitelist", "file,pipe", "-i", str(cover),
        "-frames:v", "1", "-vf", "scale=48:48", "-threads", "1",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1",
    )
    buckets = Counter()
    for r, g, b in zip(pixels[::3], pixels[1::3], pixels[2::3]):
        if 40 < max(r, g, b) < 246 and max(r, g, b) - min(r, g, b) >= 25:
            buckets[tuple(channel // 24 * 24 + 12 for channel in (r, g, b))] += 1
    color = buckets.most_common(1)[0][0] if buckets else (112, 130, 166)
    background = "#" + "".join(f"{round(channel * 0.28):02x}" for channel in color)
    accent = "#" + "".join(f"{round(channel * 0.55 + 255 * 0.45):02x}" for channel in color)
    return {"backgroundColor": background, "lineColor": accent}


def media_path(relative):
    target = (PUBLIC / relative).resolve()
    if not target.is_relative_to((PUBLIC / "assets").resolve()):
        raise ValueError("素材路径必须位于 public/assets。")
    return target


def local_idol(idol_id):
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", idol_id):
        raise ValueError("请选择有效角色。")
    idol = next((item for item in read_json(DATA / "IdolData.json") if item["id"] == idol_id), None)
    if idol is None:
        raise ValueError("该角色已不存在，请重新选择。")
    return idol


def prepare_audio(folder, filename, idol):
    suffix = Path(filename).suffix.lower()
    if suffix not in FORMATS:
        raise ValueError("请选择 MP3、FLAC、M4A、WAV、OGG 或 Opus 文件。")
    source = folder / "upload"
    info = json.loads(media_command(
        "ffprobe", "-protocol_whitelist", "file,pipe", "-show_streams",
        "-show_format", "-of", "json", str(source),
    ))
    container = info.get("format", {})
    streams = info.get("streams", [])
    audio = next((stream for stream in streams if stream.get("codec_type") == "audio"), None)
    if not audio or FORMATS[suffix] not in container.get("format_name", "").split(","):
        raise ValueError("音频格式与文件扩展名不符。")

    tags = {k.lower(): v for k, v in {**audio.get("tags", {}), **container.get("tags", {})}.items()}
    title = tags.get("title", "").strip() or Path(filename).stem.strip()
    if not title:
        raise ValueError("音频没有曲名，请重命名文件后重试。")

    with source.open("rb") as file:
        digest = hashlib.file_digest(file, "sha256").hexdigest()[:24]
    song_id = f'{idol["id"]}-{digest}'
    if any(song["id"] == song_id for song in read_json(CATALOG)):
        raise ValueError("此角色的曲库已导入同一音频。")

    attached = next((
        stream["index"] for stream in streams
        if stream.get("disposition", {}).get("attached_pic")
    ), None)
    cover = folder / "cover.jpg"
    if attached is not None:
        artwork(source, cover, "-map", f"0:{attached}")
        cover_path = f'assets/covers/{idol["id"]}/{song_id}.jpg'
    else:
        cover_path = next((
            song["coverPath"] for song in read_json(CATALOG)
            if song["idolId"] == idol["id"] and media_path(song["coverPath"]).is_file()
        ), "assets/icons/thumbnail.jpg")
        cover = media_path(cover_path)

    return {
        "id": song_id,
        "name": title[:180],
        "idolId": idol["id"],
        "idolName": idol["name"],
        "audioPath": f'assets/songs/{idol["id"]}/{song_id}{suffix}',
        "coverPath": cover_path,
        **theme(cover),
    }, cover, attached is not None


def preview_result(token, song, cover, cover_source):
    return {
        "token": token,
        "song": song,
        "artwork": base64.b64encode(cover.read_bytes()).decode() if cover_source != "fallback" else None,
        "coverSource": cover_source,
    }


def save_song(draft, changes):
    song, cover, extracted, folder = draft
    original_catalog = CATALOG.read_bytes()
    songs = json.loads(original_catalog)
    local_idol(song["idolId"])
    if any(item["id"] == song["id"] or item["audioPath"] == song["audioPath"] for item in songs):
        raise ValueError("此角色的曲库已导入同一音频。")
    title = changes.get("title")
    if not isinstance(title, str) or not 1 <= len(title.strip()) <= 180:
        raise ValueError("曲名应为 1 至 180 个字符。")
    song = {**song, "name": title.strip()}
    for key in ("backgroundColor", "lineColor"):
        color = changes.get(key)
        if not isinstance(color, str) or not re.fullmatch(r"#[0-9a-fA-F]{6}", color):
            raise ValueError("主题色必须为六位十六进制颜色。")
        song[key] = color.upper()

    files = [(folder / "upload", media_path(song["audioPath"]))]
    if extracted:
        files.append((cover, media_path(song["coverPath"])))
    if any(target.exists() for _, target in files):
        raise ValueError("目标文件已存在，请检查该曲目是否已经导入。")

    created = []
    staged = CATALOG.with_name(f".{CATALOG.name}.{uuid4().hex}.tmp")
    try:
        for source, target in files:
            target.parent.mkdir(parents=True, exist_ok=True)
            with source.open("rb") as input_file, target.open("xb") as output_file:
                created.append(target)
                shutil.copyfileobj(input_file, output_file)
        staged.write_text(json.dumps([*songs, song], ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        if CATALOG.read_bytes() != original_catalog:
            raise ValueError("曲库在保存时发生变化，请重试。")
        staged.replace(CATALOG)
    except Exception:
        for path in created:
            path.unlink(missing_ok=True)
        raise
    finally:
        staged.unlink(missing_ok=True)
    return song


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BUILD), **kwargs)

    def do_GET(self):
        if self.headers.get("Host") != self.server.authority:
            self.send_error(HTTPStatus.FORBIDDEN)
        elif urlsplit(self.path).path in ("/", "/index.html"):
            html = (BUILD / "index.html").read_text(encoding="utf-8").replace("</head>", f"{MARKER}</head>", 1)
            self.respond(HTTPStatus.OK, html.encode(), "text/html; charset=utf-8")
        else:
            super().do_GET()

    def respond(self, status, content, mime):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(content)

    def json_response(self, status, data):
        self.respond(status, json.dumps(data, ensure_ascii=False).encode(), "application/json")

    def body_length(self, limit):
        length = int(self.headers.get("Content-Length", "0"))
        if not 0 < length <= limit:
            raise ValueError(f"请选择不超过 {limit // (1024 * 1024) or 1} MB 的文件，或检查请求体。")
        return length

    def preview(self, query):
        idol = local_idol(query.get("idol", [""])[0])
        filename = query.get("name", [""])[0]
        length = self.body_length(MAX_AUDIO)
        token = uuid4().hex
        folder = self.server.draft_root / token
        folder.mkdir()
        try:
            with (folder / "upload").open("wb") as output:
                remaining = length
                while remaining:
                    chunk = self.rfile.read(min(1024 * 1024, remaining))
                    if not chunk:
                        raise ValueError("音频传输未完成，请重试。")
                    output.write(chunk)
                    remaining -= len(chunk)
            song, cover, extracted = prepare_audio(folder, filename, idol)
            result = preview_result(token, song, cover, "embedded" if extracted else "fallback")
            self.server.drafts[token] = (song, cover, extracted, folder)
            if len(self.server.drafts) > MAX_DRAFTS:
                oldest = next(iter(self.server.drafts))
                shutil.rmtree(self.server.drafts.pop(oldest)[3])
            return result
        except Exception:
            shutil.rmtree(folder)
            raise

    def replace_cover(self, query):
        token = query.get("token", [""])[0]
        draft = self.server.drafts.get(token)
        if draft is None:
            raise ValueError("预览已失效，请重新选择音频。")
        song, _, _, folder = draft
        replacement = folder / "replacement"
        new_cover = folder / "replacement.jpg"
        data = self.rfile.read(self.body_length(MAX_COVER))
        if not data.startswith((b"\xff\xd8\xff", b"\x89PNG\r\n\x1a\n")) and data[8:12] != b"WEBP":
            raise ValueError("请选择 JPEG、PNG 或 WebP 封面。")
        replacement.write_bytes(data)
        try:
            artwork(replacement, new_cover, "-map", "0:v:0")
            song = {
                **song,
                "coverPath": f'assets/covers/{song["idolId"]}/{song["id"]}.jpg',
                **theme(new_cover),
            }
            result = preview_result(token, song, new_cover, "custom")
            cover = folder / "cover.jpg"
            new_cover.replace(cover)
            self.server.drafts[token] = (song, cover, True, folder)
            return result
        finally:
            replacement.unlink(missing_ok=True)
            new_cover.unlink(missing_ok=True)

    def save(self):
        request = json.loads(self.rfile.read(self.body_length(8192)))
        if not isinstance(request, dict):
            raise ValueError("保存请求格式有误。")
        token = request.get("token")
        draft = self.server.drafts.get(token) if isinstance(token, str) else None
        if draft is None:
            raise ValueError("预览已失效，请重新选择音频。")
        song = save_song(draft, request)
        shutil.rmtree(self.server.drafts.pop(token)[3])
        return {"song": song}

    def do_POST(self):
        if (self.headers.get("Host") != self.server.authority
                or self.headers.get("Origin") != f"http://{self.server.authority}"):
            self.send_error(HTTPStatus.FORBIDDEN)
            return
        url = urlsplit(self.path)
        try:
            with self.server.import_lock:
                if url.path == "/__gakumas_import/preview":
                    data = self.preview(parse_qs(url.query))
                elif url.path == "/__gakumas_import/cover":
                    data = self.replace_cover(parse_qs(url.query))
                elif url.path == "/__gakumas_import/save":
                    data = self.save()
                else:
                    self.send_error(HTTPStatus.NOT_FOUND)
                    return
        except ValueError as error:
            self.json_response(HTTPStatus.BAD_REQUEST, {"error": str(error)})
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
            self.json_response(HTTPStatus.BAD_REQUEST, {"error": "无法读取音频或封面。请检查文件能否正常播放。"})
        except OSError as error:
            self.log_error("%s", error)
            self.json_response(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": "无法保存文件，请检查仓库目录的写入权限。"})
        else:
            self.json_response(HTTPStatus.OK, data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    if not (BUILD / "index.html").is_file():
        parser.error("请先运行 npm run build")
    if any(shutil.which(program) is None for program in ("ffmpeg", "ffprobe")):
        parser.error("请先安装 FFmpeg 并将 ffmpeg 和 ffprobe 添加到 PATH")
    with tempfile.TemporaryDirectory(prefix="gakumas-import-") as directory, \
            ThreadingHTTPServer(("127.0.0.1", args.port), Handler) as server:
        server.authority = f"127.0.0.1:{server.server_port}"
        server.draft_root = Path(directory)
        server.drafts = {}
        server.import_lock = Lock()
        print(f"Open http://{server.authority}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
