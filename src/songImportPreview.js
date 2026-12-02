import { assetUrl, songs } from "./catalog";

const supportedAudio = /\.(mp3|flac|m4a|wav|ogg|opus)$/i;

async function coverPreview(source) {
  const url = typeof source === "string" ? source : URL.createObjectURL(source);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 48;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(image, 0, 0, 48, 48);
    const pixels = context.getImageData(0, 0, 48, 48).data;
    const bins = new Map();
    let color = [112, 130, 166];
    let highestCount = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const channels = [pixels[i], pixels[i + 1], pixels[i + 2]];
      const max = Math.max(...channels);
      if (pixels[i + 3] < 128 || max <= 40 || max >= 246 || max - Math.min(...channels) < 25) continue;
      const bucket = channels.map(channel => Math.floor(channel / 24) * 24 + 12);
      const key = bucket.join(",");
      const count = (bins.get(key) ?? 0) + 1;
      bins.set(key, count);
      if (count > highestCount) {
        highestCount = count;
        color = bucket;
      }
    }
    const hex = (convert) =>
      "#" + color.map(channel => Math.round(convert(channel)).toString(16).padStart(2, "0")).join("");
    const result = {
      backgroundColor: hex(channel => channel * 0.28),
      lineColor: hex(channel => channel * 0.55 + 255 * 0.45),
    };
    if (typeof source === "string") return { ...result, previewImage: source };
    const scale = Math.min(1, 768 / Math.max(image.naturalWidth, image.naturalHeight));
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return { ...result, previewImage: canvas.toDataURL("image/jpeg", 0.85) };
  } finally {
    if (typeof source !== "string") URL.revokeObjectURL(url);
  }
}

function fallbackCover(idolId) {
  return assetUrl(songs.find(song => song.idolId === idolId)?.coverPath ?? "assets/icons/thumbnail.jpg");
}

async function previewResult(name, source, coverSource) {
  const { previewImage, ...colors } = await coverPreview(source);
  return { previewImage, coverSource, song: { name, ...colors } };
}

export async function previewAudio(file, idolId) {
  if (!supportedAudio.test(file.name)) throw new Error("请选择 MP3、FLAC、M4A、WAV、OGG 或 Opus 文件。");
  if (file.size > 100 * 1024 * 1024) throw new Error("请选择不超过 100 MiB 的音频。");
  const { parseBlob, selectCover } = await import("music-metadata");
  let common;
  try {
    ({ common } = await parseBlob(file));
  } catch {
    throw new Error("无法读取音频。请检查文件能否正常播放。");
  }
  const name = (common.title?.trim() || file.name.replace(/\.[^.]+$/, "")).slice(0, 180);
  const cover = selectCover(common.picture);
  if (cover) {
    try {
      return await previewResult(name, new Blob([cover.data], { type: cover.format }), "embedded");
    } catch {
      // Artwork that the browser cannot decode uses the same fallback as a missing cover.
    }
  }
  return previewResult(name, fallbackCover(idolId), "fallback");
}

export function previewExample(idolId) {
  return previewResult("示例曲目", fallbackCover(idolId), "fallback");
}

export function previewReplacement(file, name) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("请选择 JPEG、PNG 或 WebP 封面。");
  }
  if (file.size > 10 * 1024 * 1024) throw new Error("请选择不超过 10 MiB 的封面。");
  return previewResult(name, file, "custom");
}
