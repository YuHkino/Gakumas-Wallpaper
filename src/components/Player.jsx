import React from "react";
import { assetUrl, getSongTitle } from "../catalog";
import { useEffectEvent, toReadableTime } from "../helpers";

const Player = (props) => {
  const [keypress] = React.useState(() => new Audio());
  const [userPaused, setUserPaused] = React.useState(true);
  const [trackProgress, setProgress] = React.useState(0);
  const [volume, setVolume] = React.useState(() => {
    const storedVolume = Number(localStorage.getItem("volume") ?? 0.2);
    return storedVolume >= 0 && storedVolume <= 1 ? storedVolume : 0.2;
  });
  const [volumeBarOpacity, setVolumeBarOpacity] = React.useState(0);
  const volumeBarFadeTimeoutId = React.useRef(null);
  const [duration, setDuration] = React.useState(0);

  const audioRef = React.useRef(props.audioRef.current);
  const { audioPath } = props.song;

  const clickAudio = () => {
    keypress.src = "./assets/audios/keypress.mp3";
    keypress.volume = props.uiVolume;
    keypress.play().catch(() => {});
  };

  const onScrub = (value) => {
    // Clear any timers already running
    audioRef.current.currentTime = value;
  };

  const onScrubEnd = () => {
    // If not already playing, start
    setUserPaused(false);
  };

  const prevButton = () => {
    if (audioRef.current.currentTime >= 3) {
      audioRef.current.currentTime = 0;
    } else {
      //Just send False
      props.changeSong(false);
    }

    clickAudio();
  };

  const skipButton = (e) => {
    //Just send True
    const changed = props.changeSong(true);
    if (e) {
      clickAudio();
    }
    return changed;
  };

  const playButton = () => {
    setUserPaused(false);
    clickAudio();
  };

  const pauseButton = () => {
    setUserPaused(true);
    clickAudio();
  };

  const lessVolume = () => {
    if (volume - 0.1 > 0) {
      setVolume(Math.round((volume - 0.1) * 10) / 10);
    } else {
      setVolume(0);
    }
    clickAudio();
    setVolumeBarOpacity(1);
    clearTimeout(volumeBarFadeTimeoutId.current);
    volumeBarFadeTimeoutId.current = setTimeout(() => setVolumeBarOpacity(0), 2000);
  };

  const addVolume = () => {
    if (volume < 1) {
      setVolume(Math.round((volume + 0.1) * 10) / 10);
    }
    clickAudio();
    setVolumeBarOpacity(1);
    clearTimeout(volumeBarFadeTimeoutId.current);
    volumeBarFadeTimeoutId.current = setTimeout(() => setVolumeBarOpacity(0), 2000);
  };

  const onReplay = () => {
    props.reShuffle("replay", props.replay === true ? false : true);
    clickAudio();
  };

  const shuffle = () => {
    props.reShuffle("shuffle", props.shuffle === true ? false : true);
    clickAudio();
  };

  React.useEffect(() => {
    audioRef.current.volume = volume;
    localStorage.setItem("volume", volume);
  }, [volume]);

  React.useEffect(() => {
    const audio = audioRef.current;
    audio.pause();
    audio.src = assetUrl(audioPath);
    setProgress(0);
    setDuration(0);
    setUserPaused(false);
  }, [audioPath, props.song.id]);

  React.useEffect(() => {
    const audio = audioRef.current;
    if (userPaused || props.wpePaused) {
      audio.pause();
    } else {
      audio.play().catch((error) => {
        if (error.name !== "AbortError") setUserPaused(true);
      });
    }
  }, [audioPath, props.song.id, userPaused, props.wpePaused]);

  React.useEffect(() => {
    const audio = audioRef.current;
    return () => {
      clearTimeout(volumeBarFadeTimeoutId.current);
      audio.pause();
    };
  }, []);

  //July 2023 Resizing Update
  const [titleSize, setTitleSize] = React.useState(1.25);

  React.useLayoutEffect(() => {
    const updateTitleSize = () => {
      if (window.innerWidth <= 1370) {
        setTitleSize(0.875);
      } else {
        setTitleSize(1.25);
      }
    }
    updateTitleSize();
    window.addEventListener("resize", updateTitleSize);
    return () => window.removeEventListener("resize", updateTitleSize);
  }, []);

  React.useEffect(() => {
    const audio = audioRef.current;
    const updateProgress = () => setProgress(Math.floor(audio.currentTime))
    audio.addEventListener("timeupdate", updateProgress);
    return () => audio.removeEventListener("timeupdate", updateProgress);
  }, [])

  React.useEffect(() => {
    const audio = audioRef.current;
    const updateDuration = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0)
    audio.addEventListener("durationchange", updateDuration);
    return () => audio.removeEventListener("durationchange", updateDuration);
  }, [])

  const onSongEnded = useEffectEvent(() => {
    if (props.wpePaused) return;
    if (props.replay || (props.hasQueue && !skipButton(false))) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => setUserPaused(true));
    } else if (!props.hasQueue) {
      setUserPaused(true);
    }
  });

  React.useEffect(() => {
    const audio = audioRef.current;
    audio.addEventListener("ended", onSongEnded);
    return () => audio.removeEventListener("ended", onSongEnded);
  // TODO: can probably remove after useEffectEvent is native
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const title = getSongTitle(props.song, props.titleDisplay);

  return (
    <div className="player ">
      <div className="h-full w-full flex-col">
        <div className="w-full">
          <p
            className="playerText"
            style={{
              fontSize: `${titleSize * props.textSize}rem`,
            }}
          >{`${
            title
          }`}</p>
        </div>{" "}
        <div
          className="w-full flex items-center justify-center"
          style={{ marginTop: "10px" }}
        >
          <div className="text-right flex-1">{toReadableTime(trackProgress)}</div>
          <input
            type="range"
            step="1"
            min="0"
            value={trackProgress}
            max={duration}
            disabled={!duration}
            aria-label="播放进度"
            className="audio-progress"
            onChange={(e) => onScrub(e.target.value)}
            onClick={onScrubEnd}
            onKeyUp={onScrubEnd}
          />
          <div className="text-left flex-1">{toReadableTime(duration)}</div>
        </div>
        <div className="audioControls flex items-center justify-between">
          <img
            className="audioIcon"
            onClick={() => onReplay()}
            style={{ marginLeft: "0%", opacity: ".85" }}
            alt=""
            src={
              props.replay
                ? "./assets/icons/replayToggle.png"
                : "./assets/icons/replay.png"
            }
          />
          <img
            className="audioIcon"
            onClick={lessVolume}
            alt=""
            src="./assets/icons/volumeMinus.png"
          />
          <img
            className="audioIcon"
            onClick={prevButton}
            alt=""
            src="./assets/icons/backward.png"
          />
          {userPaused || props.wpePaused ? (
            <img
              className="audioIcon"
              onClick={playButton}
              alt=""
              src="./assets/icons/play.png"
            />
          ) : (
            <img
              className="audioIcon"
              onClick={pauseButton}
              alt=""
              src="./assets/icons/pause.png"
            />
          )}
          <img
            className="audioIcon"
            onClick={() => skipButton(true)}
            alt=""
            src="./assets/icons/forward.png"
          />
          <img
            className="audioIcon"
            onClick={addVolume}
            alt=""
            src="./assets/icons/volumePlus.png"
          />
          <img
            className="audioIcon"
            onClick={() => shuffle()}
            style={{ opacity: ".85" }}
            alt=""
            src={
              props.shuffle
                ? "./assets/icons/shuffleToggle.png"
                : "./assets/icons/shuffle.png"
            }
          />{" "}
        </div>
        <div
            className="flex items-center justify-center"
            style={{ opacity: volumeBarOpacity, transition: "opacity 0.5s ease-out", marginTop: "10px" }}
        >
          <div style={{ width: "50px"}}></div>
          <div className="volume-bar">
            <div
              className="volume-bar-current"
              style={{width: `${volume * 100}%`}}>
            </div>
          </div>
          <div style={{ width: "50px"}}>
            {Math.round(volume * 100)}%
          </div>
        </div>
      </div>
    </div>
  );
};

export default Player;
