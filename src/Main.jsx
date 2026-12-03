import React from "react";
import Navigation from "./components/Navigation";
import CopyrightCredits from "./components/CopyrightCredits";
import Clock from "./components/Clock";
import Player from "./components/Player";
import AudioVisualizer from "./components/AudioVisualizer";
import { getCoverUrl, getPlaylistSongs, songsById, songs } from "./catalog";
import Localization from "./components/Localization.json";
import Playlist from "./components/Playlist";
import TitleDisplay from "./TitleDisplay";
import LyricsDisplay from "./LyricsDisplay";
import { convertWPEColorToCSS } from "./helpers";
import Lyrics from "./components/Lyrics";
import util from "util";

const pagesPreview = process.env.REACT_APP_PAGES_PREVIEW === "true";

const Main = () => {
  const [songId, setSongId] = React.useState(songs[0].id);
  const [idolId, setIdolId] = React.useState("");
  const [player, setPlayer] = React.useState("true");
  const [clock, setClock] = React.useState("true");
  const [audioVis, setAudioVis] = React.useState("true");
  const [mode, setMode] = React.useState(0);
  const [playlist, setPlaylist] = React.useState("true");
  const [hasLyrics, setHasLyrics] = React.useState("true");
  const [shuffle, setShuffle] = React.useState(true);
  const [replay, setReplay] = React.useState(false);
  const [wpePaused, setWPEPaused] = React.useState(false);
  const [songList, setSongList] = React.useState([[], []]);
  const [uiVolume, setUiVolume] = React.useState(0.5);
  const [textSize, setTextSize] = React.useState(1);
  const [titleDisplay, setTitleDisplay] = React.useState(TitleDisplay.English);
  const [lyricsDisplay, setLyricsDisplay] = React.useState(LyricsDisplay.Original);
  const [use24HourClock, set24HourClock] = React.useState(true);
  const [showSeconds, setShowSeconds] = React.useState(true);
  const [overrideBackgroundColor, setOverrideBackgroundColor] = React.useState(false);
  const [customBackgroundColor, setCustomBackgroundColor] = React.useState("#000000");
  const [overrideLineColor, setOverrideLineColor] = React.useState(false);
  const [customLineColor, setCustomLineColor] = React.useState("#ffffff");
  const [language, setLanguage] = React.useState("zh-chs");
  const [audio] = React.useState(() => pagesPreview ? null : new Audio());
  const audioRef = React.useRef(audio);
  const song = songsById.get(songId);
  const showLyrics = hasLyrics === "true" && (song.lyrics?.original || song.lyrics?.romanized);
  const visibleSongs = React.useMemo(
    () => getPlaylistSongs(mode, songList, idolId),
    [mode, songList, idolId],
  );

  const backgroundColor = overrideBackgroundColor ? customBackgroundColor : song.backgroundColor;
  const lineColor = overrideLineColor ? customLineColor : song.lineColor;

  const preloadAdjacentCovers = () => {
    const index = visibleSongs.findIndex((entry) => entry.id === songId);
    const count = visibleSongs.length;
    if (index < 0 || count < 2) return;
    const adjacent = new Set([
      visibleSongs[(index - 1 + count) % count],
      visibleSongs[(index + 1) % count],
    ]);
    adjacent.forEach((entry) => {
      const image = new Image();
      image.fetchPriority = "low";
      image.src = getCoverUrl(entry.coverPath, true);
    });
  };

  const translate = (key, ...args) => {
    const fallbackLanguage = Localization["en-us"];
    const currentLanguage = Localization[language] ?? fallbackLanguage;
    const translation = currentLanguage[key] ?? fallbackLanguage[key];
    return util.format(translation, ...args);
  }

  const playerHandler = () => {
    //Changes and sets the music player
    setPlayer(player === "true" ? "false" : "true");
    localStorage.setItem("player", player === "true" ? "false" : "true");
  };

  const clockHandler = () => {
    //Changes and sets the clock
    setClock(clock === "true" ? "false" : "true");
    localStorage.setItem("clock", clock === "true" ? "false" : "true");
  };

  const visualizerHandler = () => {
    //Changes and sets the visualizer
    setAudioVis(audioVis === "true" ? "false" : "true");
    localStorage.setItem("audioVis", audioVis === "true" ? "false" : "true");
  };

  const playlistHandler = () => {
    //Changes and sets the playlist
    setPlaylist(playlist === "true" ? "false" : "true");
    localStorage.setItem("playlistH", playlist === "true" ? "false" : "true");
  };

  const lyricsHandler = () => {
    const next = hasLyrics === "true" ? "false" : "true";
    setHasLyrics(next);
    localStorage.setItem("gakumas-lyrics", next);
  };

  const reShuffle = (x, y) => {
    //Replay and Shuffle
    if (x === "shuffle") {
      setShuffle(y);
      setReplay(false);
      localStorage.setItem("gakumas-playback", `[${false}, ${y}]`);
    } else {
      setReplay(y);
      setShuffle(false);
      localStorage.setItem("gakumas-playback", `[${y}, ${false}]`);
    }
  };

  const changeSong = (forward) => {
    if (!visibleSongs.length) return false;
    const currentIndex = visibleSongs.findIndex((entry) => entry.id === songId);
    const alternatives = visibleSongs.filter((entry) => entry.id !== songId);
    const nextIndex = currentIndex === -1
      ? (forward ? 0 : visibleSongs.length - 1)
      : (currentIndex + (forward ? 1 : -1) + visibleSongs.length) % visibleSongs.length;
    const next = shuffle && alternatives.length
      ? alternatives[Math.floor(Math.random() * alternatives.length)]
      : visibleSongs[nextIndex];
    setSongId(next.id);
    return next.id !== songId;
  };

  const updatePlaylist = (playlistNumber, update) => {
    const playlists = songList.map((ids, index) =>
      index === playlistNumber - 1 ? update(ids) : ids,
    );
    setSongList(playlists);
    localStorage.setItem("gakumas-playlists", JSON.stringify(playlists));
  };

  const addSong = (id, playlistNumber) => {
    updatePlaylist(playlistNumber, (ids) => ids.includes(id) ? ids : [...ids, id]);
  };

  const removeSong = (playlistNumber) => {
    updatePlaylist(playlistNumber, (ids) => ids.filter((id) => id !== songId));
  };

  const changeMode = (nextMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    localStorage.setItem("gakumas-mode", nextMode);
    const entries = getPlaylistSongs(nextMode, songList, idolId);
    if (entries.length) {
      setSongId(entries[Math.floor(Math.random() * entries.length)].id);
    }
  };

  React.useEffect(() => {
    //Loads and sets data onstart
    try {
      setAudioVis(
        localStorage.getItem("audioVis") !== null
          ? localStorage.getItem("audioVis")
          : "true",
      );
      setClock(
        localStorage.getItem("clock") !== null
          ? localStorage.getItem("clock")
          : "true",
      );
      setPlayer(
        localStorage.getItem("player") !== null
          ? localStorage.getItem("player")
          : "true",
      );
      setPlaylist(
        localStorage.getItem("playlistH") !== null
          ? localStorage.getItem("playlistH")
          : "true",
      );
      const storedMode = Number(localStorage.getItem("gakumas-mode"));
      const initialMode = [0, 1, 2].includes(storedMode) ? storedMode : 0;
      const storedLists = JSON.parse(localStorage.getItem("gakumas-playlists"));
      const playlists = [0, 1].map((index) => {
        const ids = storedLists?.[index];
        return Array.isArray(ids) ? Array.from(new Set(ids.filter((id) => songsById.has(id)))) : [];
      });
      setMode(initialMode);
      setSongList(playlists);
      const entries = getPlaylistSongs(initialMode, playlists);
      if (entries.length) setSongId(entries[Math.floor(Math.random() * entries.length)].id);
      setHasLyrics(
        localStorage.getItem("gakumas-lyrics") !== null
          ? localStorage.getItem("gakumas-lyrics")
          : "true",
      );
      if (localStorage.getItem("gakumas-playback") !== null) {
        const [storedReplay, storedShuffle] = JSON.parse(localStorage.getItem("gakumas-playback"));
        setReplay(storedReplay === true);
        setShuffle(storedShuffle === true);
      } else {
        setReplay(false);
        setShuffle(true);
      }
    } catch (e) {
      setAudioVis("true");
      localStorage.setItem("audioVis", "true");
      setClock("true");
      localStorage.setItem("clock", "true");
      setPlayer("true");
      localStorage.setItem("player", "true");
      setPlaylist("true");
      localStorage.setItem("playlistH", "true");
      setMode(0);
      localStorage.setItem("gakumas-mode", 0);
      setSongList([[], []]);
      localStorage.setItem("gakumas-playlists", JSON.stringify([[], []]));
      setReplay(false);
      setShuffle(true);
      localStorage.setItem("gakumas-playback", JSON.stringify([false, true]));
      localStorage.setItem("gakumas-lyrics", "true");
    }
  }, []);

  //Wallpaper Engine Functions
  try {
    window.wallpaperPropertyListener = {
      applyUserProperties: function (properties) {
        if (properties.uiVolume) setUiVolume(properties.uiVolume.value * 0.1);
        if (properties.textsize) setTextSize(properties.textsize.value / 10);
        if (properties.titledisplay) setTitleDisplay(properties.titledisplay.value)
        if (properties.lyricsdisplay) setLyricsDisplay(properties.lyricsdisplay.value)
        if (properties.use24hourclock) set24HourClock(properties.use24hourclock.value)
        if (properties.showseconds) setShowSeconds(properties.showseconds.value)
        if (properties.overridebackgroundcolor) setOverrideBackgroundColor(properties.overridebackgroundcolor.value)
        if (properties.custombackgroundcolor) setCustomBackgroundColor(convertWPEColorToCSS(properties.custombackgroundcolor.value))
        // Wallpaper Engine properties are named with "accent" instead of "line" as the color is being used in places other than border lines
        // TODO: rename line color to accent color in another refactor
        if (properties.overrideaccentcolor) setOverrideLineColor(properties.overrideaccentcolor.value)
        if (properties.customaccentcolor) setCustomLineColor(convertWPEColorToCSS(properties.customaccentcolor.value, .9))
      },
      applyGeneralProperties: function (properties) {
        if (properties.language) setLanguage(properties.language);
      },
      setPaused: function (isPaused) {
        setWPEPaused(isPaused);
      },
    };
  } catch (e) {
    console.log(e);
  }

  return (
    <div
      className="Main"
      style={{ backgroundColor, "--song-accent": lineColor }}
    >
      {!pagesPreview && audioVis === "true" ? (
        <AudioVisualizer lineColor={lineColor} />
      ) : null}
      <img
        className="mainImage"
        src={getCoverUrl(song.coverPath, pagesPreview)}
        onLoad={pagesPreview ? preloadAdjacentCovers : undefined}
        alt=""
        style={{ boxShadow: "1px 1px 12px #150625" }}
      />
      <Navigation
        uiVolume={uiVolume}
        playerHandler={playerHandler}
        clockHandler={clockHandler}
        playlistHandler={playlistHandler}
        changeSong={changeSong}
        visualizerHandler={pagesPreview ? undefined : visualizerHandler}
        lyricsHandler={lyricsHandler}
      />
      {playlist === "true" ? (
        <Playlist
          textSize={textSize}
          uiVolume={uiVolume}
          song={song}
          visibleSongs={visibleSongs}
          idolId={idolId}
          setIdolId={setIdolId}
          changeId={setSongId}
          songList={songList}
          changeMode={changeMode}
          mode={mode}
          addSong={addSong}
          removeSong={removeSong}
          titleDisplay={titleDisplay}
          backgroundColor={backgroundColor}
          lineColor={lineColor}
          translate={translate}
        />
      ) : null}
      {clock === "true" ? (
        <Clock
          textShadow={song.clockTextShadow}
          textSize={textSize}
          use24HourClock={use24HourClock}
          showSeconds={showSeconds}
        />
      ) : null}
      {player === "true" ? (
        <Player
          preview={pagesPreview}
          uiVolume={uiVolume}
          playerTextShadow={song.playerTextShadow}
          song={song}
          changeSong={changeSong}
          hasQueue={visibleSongs.length > 0}
          shuffle={shuffle}
          replay={replay}
          reShuffle={reShuffle}
          textSize={textSize}
          titleDisplay={titleDisplay}
          audioRef={audioRef}
          wpePaused={wpePaused}
        />
      ) : null}
      {
        showLyrics && (
          <Lyrics
            key={song.id}
            song={song}
            audioRef={audioRef}
            uiVolume={uiVolume}
            lyricsDisplay={lyricsDisplay}
            backgroundColor={backgroundColor}
            lineColor={lineColor}
            textSize={textSize}
          />
        )
      }
      <CopyrightCredits language={language} backgroundColor={backgroundColor} />
   </div>
  );
};

export default Main;
