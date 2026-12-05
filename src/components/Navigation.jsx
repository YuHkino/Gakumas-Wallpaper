import React from "react";
import CopyrightCredits from "./CopyrightCredits";
import Optionbar from "./Optionbar";

const Navigation = (props) => {
  const [activate, setActivate] = React.useState(false);
  const [aboutOpen, setAboutOpen] = React.useState(false);
  const aboutTrigger = React.useRef(null);
  const menuId = React.useId();
  const [keyPress] = React.useState(() => new Audio());

  const onActivate = () => {
    setActivate(!activate);
    keyPress.src = "./assets/audios/notes.mp3";
    keyPress.volume = props.uiVolume;
    keyPress.play().catch(() => {});
  };

  return (
    <div>
      <button
        type="button"
        className="navigation opacity-70"
        aria-label="设置"
        aria-expanded={activate}
        aria-controls={activate ? menuId : undefined}
        onClick={onActivate}
      >
        <img src="./assets/icons/darksetting.png" alt="" draggable={false} />
      </button>
      {activate && (
        <Optionbar
          id={menuId}
          uiVolume={props.uiVolume}
          playerHandler={props.playerHandler}
          clockHandler={props.clockHandler}
          playlistHandler={props.playlistHandler}
          visualizerHandler={props.visualizerHandler}
          changeSong={props.changeSong}
          lyricsHandler={props.lyricsHandler}
          aboutRef={aboutTrigger}
          aboutLabel={props.language.startsWith("zh") ? "关于此壁纸" : "About this wallpaper"}
          onAbout={() => setAboutOpen(true)}
        />
      )}
      {aboutOpen && (
        <CopyrightCredits
          language={props.language}
          onClose={() => {
            setAboutOpen(false);
            aboutTrigger.current?.focus();
          }}
        />
      )}
    </div>
  );
};

export default Navigation;
