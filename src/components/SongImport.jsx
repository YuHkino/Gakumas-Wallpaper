import React from "react";
import { assetUrl, idols } from "../catalog";
import { previewAudio, previewExample, previewReplacement } from "../songImportPreview";

const endpoint = "./__gakumas_import";

async function sendImportRequest(path, options) {
  const response = await fetch(`${endpoint}/${path}`, { method: "POST", ...options });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "导入失败。");
  return data;
}

export default function SongImport({ backgroundColor, canSave, onClose }) {
  const [idolId, setIdolId] = React.useState(idols[0].id);
  const [preview, setPreview] = React.useState(null);
  const [title, setTitle] = React.useState("");
  const [colors, setColors] = React.useState({});
  const [operation, setOperation] = React.useState("");
  const busy = Boolean(operation);
  const [error, setError] = React.useState("");
  const [saved, setSaved] = React.useState("");
  const heading = React.useRef(null);
  const fileInput = React.useRef(null);

  React.useEffect(() => heading.current.focus(), []);
  React.useEffect(() => {
    const onEscape = (event) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [busy, onClose]);

  const showPreview = (result) => {
    setColors({ backgroundColor: result.song.backgroundColor, lineColor: result.song.lineColor });
    setPreview(result);
  };

  const readAudio = async (file) => {
    if (busy || (!file && canSave)) return;
    setPreview(null);
    setError("");
    setSaved("");
    setOperation("正在读取音频…");
    try {
      let result;
      if (canSave) {
        const query = new URLSearchParams({ idol: idolId, name: file.name });
        result = await sendImportRequest(`preview?${query}`, { body: file });
      } else {
        result = file ? await previewAudio(file, idolId) : await previewExample(idolId);
      }
      setTitle(result.song.name);
      showPreview(result);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setOperation("");
    }
  };

  const replaceCover = async (file) => {
    if (!preview || !file || busy) return;
    setError("");
    setOperation("正在读取封面…");
    try {
      const query = new URLSearchParams({ token: preview.token });
      const result = canSave
        ? await sendImportRequest(`cover?${query}`, { body: file })
        : await previewReplacement(file, title);
      showPreview(result);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setOperation("");
    }
  };

  const save = async (event) => {
    event.preventDefault();
    if (!canSave || !preview || busy) return;
    setError("");
    setOperation("正在保存…");
    try {
      const result = await sendImportRequest("save", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: preview.token, title, ...colors }),
      });
      setPreview(null);
      fileInput.current.value = "";
      setSaved(`已将《${result.song.name}》写入本地曲库。重新构建后即可在歌单里播放。`);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setOperation("");
    }
  };

  return (
    <section
      className="song-import"
      aria-labelledby="song-import-title"
      style={preview ? { backgroundColor: colors.backgroundColor, "--song-accent": colors.lineColor } : { backgroundColor }}
    >
      <header>
        <h2 id="song-import-title" ref={heading} tabIndex={-1}>{canSave ? "导入歌曲" : "歌曲导入预览"}</h2>
        <button type="button" disabled={busy} onClick={onClose}>关闭</button>
      </header>
      <form onSubmit={save}>
        {!canSave && <p>文件仅在当前浏览器预览。要保存到曲库，请使用本地管理服务。</p>}
        <label>
          角色
          <select
            value={idolId}
            disabled={busy}
            onChange={(event) => {
              setIdolId(event.target.value);
              setPreview(null);
              setError("");
              setSaved("");
              fileInput.current.value = "";
            }}
          >
            {idols.map((idol) => <option key={idol.id} value={idol.id}>{idol.name}</option>)}
          </select>
        </label>
        <label
          className="song-import-drop"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            readAudio(event.dataTransfer.files[0]);
          }}
        >
          音频文件（也可以拖到这里）
          <input
            ref={fileInput}
            type="file"
            accept=".mp3,.flac,.m4a,.wav,.ogg,.opus"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files[0];
              readAudio(file);
              if (file) event.target.value = "";
            }}
          />
        </label>
        {!canSave && <button type="button" disabled={busy} onClick={() => readAudio()}>试用示例</button>}
        {preview && (
          <>
            <div className="song-import-artwork">
              <img
                src={preview.previewImage ?? (preview.artwork
                  ? `data:image/jpeg;base64,${preview.artwork}`
                  : assetUrl(preview.song.coverPath))}
                alt=""
              />
              <div>
                <p>{preview.coverSource === "custom" ? "自选封面" : preview.coverSource === "embedded" ? "内嵌封面" : "备用封面"}</p>
                <label>
                  曲名
                  <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={180} required />
                </label>
              </div>
            </div>
            <label>
              更换封面（可选）
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={(event) => {
                  const file = event.target.files[0];
                  replaceCover(file);
                  if (file) event.target.value = "";
                }}
              />
            </label>
            <div className="song-import-colors">
              <label>
                背景色
                <input
                  type="color"
                  value={colors.backgroundColor}
                  onChange={(event) => setColors({ ...colors, backgroundColor: event.target.value })}
                />
              </label>
              <label>
                强调色
                <input
                  type="color"
                  value={colors.lineColor}
                  onChange={(event) => setColors({ ...colors, lineColor: event.target.value })}
                />
              </label>
            </div>
            {canSave && <button type="submit" disabled={busy || !title.trim()}>保存到曲库</button>}
          </>
        )}
        {busy && <p role="status">{operation}</p>}
        {saved && <p role="status">{saved}</p>}
        {error && <p role="alert">{error}</p>}
      </form>
    </section>
  );
}
