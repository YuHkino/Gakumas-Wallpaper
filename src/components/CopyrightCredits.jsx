import React from "react";
import project from "../../package.json";

const projectUrl = "https://github.com/YuHkino/Gakumas-Wallpaper";
const upstreamUrl = "https://github.com/OriginalCube/Bocchi-Wallpaper";
const officialUrl = "https://gakuen.idolmaster-official.jp/";

const copy = {
  en: {
    title: "Copyright & Credits",
    wallpaperHint: "Alt-click to open",
    version: "Version",
    close: "Close",
    status: "An unofficial, non-commercial Gakuen Idolmaster fan project with no affiliation, endorsement, or sponsorship from Bandai Namco Entertainment Inc. or other rights holders.",
    materials: "Third-party music and artwork belong to their respective rights holders.",
    attribution: "Based on Bocchi-Wallpaper by Lance Miraflor (OriginalCube).",
    license: "The MIT License covers source code that contributors are entitled to license. Third-party materials retain their own licensing terms.",
    upstream: "Original project on GitHub",
    project: "Gakumas-Wallpaper on GitHub",
    official: "Official Gakuen Idolmaster website",
    disclaimer: "Full copyright notice and disclaimer",
  },
  "zh-CN": {
    title: "版权与鸣谢",
    wallpaperHint: "按住 Alt 键再点击",
    version: "版本",
    close: "关闭",
    status: "本项目是《学园偶像大师》的非官方、非商业同人项目，与万代南梦宫娱乐及其他相关权利人不存在官方关联、授权背书或赞助关系。",
    materials: "第三方音乐及美术素材的相关权利归各自权利人所有。",
    attribution: "基于 Lance Miraflor（OriginalCube）的 Bocchi-Wallpaper 进行二次开发。",
    license: "MIT 许可证适用于贡献者有权授权的源代码。第三方素材仍适用各自的授权条款。",
    upstream: "原项目 GitHub 仓库",
    project: "Gakumas-Wallpaper GitHub 仓库",
    official: "《学园偶像大师》官方网站",
    disclaimer: "完整版权声明与免责声明",
  },
};

export default function CopyrightCredits({ language, backgroundColor }) {
  const [open, setOpen] = React.useState(false);
  const [selectedLanguage, setSelectedLanguage] = React.useState(null);
  const displayLanguage = selectedLanguage ?? (language.startsWith("zh") ? "zh-CN" : "en");
  const text = copy[displayLanguage];
  const inWallpaperEngine = typeof window.wallpaperRegisterAudioListener === "function";
  const trigger = React.useRef(null);
  const panel = React.useRef(null);

  React.useEffect(() => {
    if (open) panel.current.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    trigger.current.focus();
  };

  const toggle = (event) => {
    // A desktop click can also reach the wallpaper. Require Alt before opening.
    if (inWallpaperEngine && !event.altKey) return;
    if (open) close();
    else setOpen(true);
  };

  return (
    <div
      className="copyright-credits"
      lang={displayLanguage}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.stopPropagation();
          close();
        }
      }}
    >
      <button
        type="button"
        ref={trigger}
        className="copyright-credits-trigger"
        aria-label={text.title}
        title={inWallpaperEngine ? `${text.title} · ${text.wallpaperHint}` : text.title}
        aria-expanded={open}
        aria-controls={open ? "copyright-credits-panel" : undefined}
        onClick={toggle}
      >
        <img src="./assets/icons/creditsInfo.png" alt="" draggable={false} />
      </button>
      {open && (
        <section
          className="copyright-credits-panel"
          id="copyright-credits-panel"
          aria-labelledby="copyright-credits-heading"
          ref={panel}
          tabIndex={-1}
          style={{ backgroundColor }}
        >
          <div className="copyright-credits-controls">
            <button
              type="button"
              lang={displayLanguage === "en" ? "zh-CN" : "en"}
              onClick={() => setSelectedLanguage(displayLanguage === "en" ? "zh-CN" : "en")}
            >
              {displayLanguage === "en" ? "简体中文" : "English"}
            </button>
            <button type="button" onClick={close}>{text.close}</button>
          </div>
          <h2 id="copyright-credits-heading">{text.title}</h2>
          <p>Gakumas-Wallpaper · {text.version} {project.version}</p>
          <p>{text.status}</p>
          <p>{text.materials}</p>
          <p>{text.attribution}</p>
          <p>{text.license}</p>
          <ul>
            <li><a href={upstreamUrl} target="_blank" rel="noopener noreferrer">{text.upstream}</a></li>
            <li><a href={projectUrl} target="_blank" rel="noopener noreferrer">{text.project}</a></li>
            <li><a href={officialUrl} target="_blank" rel="noopener noreferrer">{text.official}</a></li>
            <li><a href="./DISCLAIMER.md" target="_blank" rel="noopener noreferrer">{text.disclaimer}</a></li>
          </ul>
        </section>
      )}
    </div>
  );
}
