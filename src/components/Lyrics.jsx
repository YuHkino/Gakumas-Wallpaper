import React from "react";
import { MultipleLrc, useRecoverAutoScrollImmediately } from "react-lrc";
import LyricsDisplay from "../LyricsDisplay";

const Lyrics = (props) => {
  const { original, romanized } = props.song.lyrics ?? {};
  const lyrics = props.lyricsDisplay === LyricsDisplay.Both
    ? [original, romanized].filter(Boolean)
    : [props.song.lyrics?.[props.lyricsDisplay] ?? original ?? romanized].filter(Boolean);
  const [currentTime, setCurrentTime] = React.useState(() =>
    props.audioRef.current ? props.audioRef.current.currentTime * 1000 : -1,
  );
  const [windowTextSize, setWindowTextSize] = React.useState(1);
  const { signal, recoverAutoScrollImmediately } = useRecoverAutoScrollImmediately();
  const audioRef = React.useRef(props.audioRef.current);
  const [keyPress] = React.useState(() => new Audio());

  React.useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const updateCurrentTime = () => setCurrentTime(audio.currentTime * 1000);
    audio.addEventListener("timeupdate", updateCurrentTime);
    return () => audio.removeEventListener("timeupdate", updateCurrentTime);
  }, [])

  React.useLayoutEffect(() => {
    const updateWindowTextSize = () => {
      if (window.innerWidth <= 1370) {
        setWindowTextSize(0.875); //0.875
      } else {
        setWindowTextSize(1);
      }
    }
    updateWindowTextSize();
    window.addEventListener("resize", updateWindowTextSize);
    return () => window.removeEventListener("resize", updateWindowTextSize);
  }, []);

  const onLineClicked = (startMillisecond) => {
    // Nudge value to fix floating-point issue
    audioRef.current.currentTime = (startMillisecond + 1) / 1000;
    recoverAutoScrollImmediately();
    keyPress.src = "./assets/audios/keypress.mp3";
    keyPress.volume = props.uiVolume;
    keyPress.play().catch(() => {});
  }

  const lineRenderer = ({ active, line: { children, startMillisecond } }) =>
    <div
      style={{
        opacity: ".85",
        backgroundColor: active
          ? props.lineColor
          : `transparent`,
        padding: `10px`,
        color: active ? props.backgroundColor : `white`,
        fontWeight: active ? "500" : "normal",
        borderRadius: active ? "5px" : "0px",
        fontSize: `${windowTextSize * props.textSize}rem`,
      }}
      onClick={audioRef.current ? () => onLineClicked(startMillisecond) : undefined}
    >
      {
        (children[0].content !== children[1]?.content)
          ? children.map(child => (
            <div key={child.id}>{child.content}</div>
          ))
          : children[0].content
      }
    </div>

  return (
    <div
      className="lrc-container"
      style={{ border: `4.5px solid ${props.lineColor}` }}
    >
      <MultipleLrc
        className="lrc"
        lrcs={lyrics}
        lineRenderer={lineRenderer}
        currentMillisecond={currentTime}
        recoverAutoScrollSingal={signal}
      />
    </div>
  );
};

export default Lyrics;
