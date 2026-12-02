import React from "react";
import { getSongTitle } from "../catalog";

const PlaylistItem = (props) => {
  let keypress = new Audio();
  const clickHandle = () => {
    props.changeId(props.song.id);
    keypress.src = "./assets/audios/keypress.mp3";
    keypress.volume = props.uiVolume;
    keypress.play().catch(() => {});
  };

  const title = getSongTitle(props.song, props.titleDisplay);

  return (
    <div className="playlist-item">
      <button
        title={`${title} · ${props.song.idolName}`}
        className="playlist-song"
        onClick={clickHandle}
        style={{
          opacity: ".85",
          borderBottom: `3px solid ${props.lineColor}`,
          backgroundColor:
            props.active
              ? props.lineColor
              : `transparent`,
          padding: `5px`,
          color:
            props.active
              ? props.backgroundColor
              : "white",
          fontWeight: props.active ? "500" : "normal",
          borderRadius: props.active ? "5px" : "0px",
        }}
      >
        {props.index}. {title}
      </button>
    </div>
  );
};

export default PlaylistItem;
