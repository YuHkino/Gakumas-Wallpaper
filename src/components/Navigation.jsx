import React from "react";
import Optionbar from "./Optionbar";
import SongImport from "./SongImport";

const Navigation = (props) => {
  const [activate, setActivate] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);
  const importButton = React.useRef(null);
  const canSaveSong = Boolean(document.querySelector('meta[name="gakumas-local-import"]'));
  const importEnabled = canSaveSong ||
    (/^https?:$/.test(window.location.protocol) && typeof window.wallpaperRegisterAudioListener !== "function");
  const closeImport = React.useCallback(() => {
    setImportOpen(false);
    importButton.current?.focus();
  }, []);
  let keyPress = new Audio();
  const onActivate = () => {
    setActivate(!activate);
    keyPress.src = "./assets/audios/notes.mp3";
    keyPress.volume = props.uiVolume;
    keyPress.play().catch(() => {});
  };
  return (
    <div>
      {activate ? (
        <Optionbar
          onImport={importEnabled ? () => setImportOpen(true) : undefined}
          importButton={importButton}
          uiVolume={props.uiVolume}
          playerHandler={props.playerHandler}
          clockHandler={props.clockHandler}
          playlistHandler={props.playlistHandler}
          visualizerHandler={props.visualizerHandler}
          changeSong={props.changeSong}
          lyricsHandler={props.lyricsHandler}
        />
      ) : null}
      {importOpen && (
        <SongImport backgroundColor={props.backgroundColor} canSave={canSaveSong} onClose={closeImport} />
      )}
      <img
        src={`./assets/icons/darksetting.png`}
        width="5vh"
        height="5vh"
        className="navigation opacity-70"
        onClick={onActivate}
        alt=""
      />
    </div>
  );
};

export default Navigation;
