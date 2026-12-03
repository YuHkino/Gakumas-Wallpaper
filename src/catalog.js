import SongData from "./components/SongData.json";
import IdolData from "./components/IdolData.json";
import TitleDisplay from "./TitleDisplay";

export const idols = IdolData;
const idolsById = new Map(idols.map((idol) => [idol.id, idol]));

export const songs = SongData.map((song) => ({
  ...song,
  idolName: song.idolName ?? idolsById.get(song.idolId)?.name ?? song.idolId,
}));

export const songsById = new Map(songs.map((song) => [song.id, song]));

export function getPlaylistSongs(mode, playlists, idolId = "") {
  const entries = mode === 0 ? songs : playlists[mode - 1].map((id) => songsById.get(id));
  return entries.filter((song) => song && (!idolId || song.idolId === idolId));
}

export function getSongTitle(song, display) {
  if (display === TitleDisplay.Original) return song.nameOriginal ?? song.name;
  if (display === TitleDisplay.Romanized) return song.nameRomanized ?? song.name;
  return song.name;
}

export function assetUrl(path) {
  return "./" + path.split("/").map(encodeURIComponent).join("/");
}

export function getCoverUrl(path, preview) {
  return assetUrl(preview ? path.replace(/\.[^./]+$/, ".webp") : path);
}
