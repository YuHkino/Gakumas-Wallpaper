import React from "react";
import project from "../../package.json";

const links = {
  lite: "https://github.com/YuHkino/Gakumas-Wallpaper-Lite",
  project: "https://github.com/YuHkino/Gakumas-Wallpaper",
  upstream: "https://github.com/OriginalCube/Bocchi-Wallpaper",
  official: "https://gakuen.idolmaster-official.jp/",
  disclaimer: "./DISCLAIMER.md",
};

const copy = {
  en: {
    title: "Copyright & Credits",
    close: "Close",
    version: "Version",
    projectHeading: "Project & Credits",
    rightsHeading: "Rights & License",
    linksHeading: "Project Links",
    status: "An independent, non-commercial Gakuen Idolmaster fan project with no official affiliation, endorsement, or sponsorship from Bandai Namco Entertainment Inc. or other rights holders.",
    attribution: "Based on Bocchi-Wallpaper by Lance Miraflor (OriginalCube).",
    materials: "Rights to third-party music, lyrics, cover art, and other assets belong to their respective owners.",
    license: "The MIT License applies to source code that contributors are entitled to license. Third-party materials retain their own licensing terms.",
    links: {
      lite: "Lite repository",
      project: "Main repository",
      upstream: "Original project",
      official: "Official game website",
      disclaimer: "Full copyright notice and disclaimer",
    },
  },
  "zh-CN": {
    title: "版权与鸣谢",
    close: "关闭",
    version: "版本",
    projectHeading: "项目与原作者",
    rightsHeading: "素材权利",
    linksHeading: "项目链接",
    status: "本项目是以《学园偶像大师》为主题的独立、非商业同人项目，与万代南梦宫娱乐及其他相关权利方无官方合作、背书或赞助关系。",
    attribution: "基于 Lance Miraflor（OriginalCube）的 Bocchi-Wallpaper 制作。",
    materials: "第三方音乐、歌词、封面及其他素材的相关权利归各自权利人所有。",
    license: "MIT 许可证适用于贡献者有权授权的源代码。第三方素材适用各自的授权条款。",
    links: {
      lite: "轻量版仓库",
      project: "原版仓库",
      upstream: "原作者项目",
      official: "游戏官方网站",
      disclaimer: "完整版权声明与免责声明",
    },
  },
  ja: {
    title: "著作権・クレジット",
    close: "閉じる",
    version: "バージョン",
    projectHeading: "プロジェクトと原作者",
    rightsHeading: "素材の権利",
    linksHeading: "関連リンク",
    status: "『学園アイドルマスター』を題材にファンが独自に制作した非営利作品です。株式会社バンダイナムコエンターテインメントおよび関係権利者との公式な提携・公認・協賛関係はありません。",
    attribution: "Lance Miraflor（OriginalCube）氏の Bocchi-Wallpaper をもとに制作しました。",
    materials: "第三者の楽曲、歌詞、ジャケット画像などの素材に関する権利は、それぞれの権利者に帰属します。",
    license: "MITライセンスは、プロジェクトの貢献者が許諾できるソースコードに適用されます。第三者の素材には、それぞれの利用条件が適用されます。",
    links: {
      lite: "Lite版リポジトリ",
      project: "通常版リポジトリ",
      upstream: "原作者のプロジェクト",
      official: "ゲーム公式サイト",
      disclaimer: "著作権・免責事項の全文",
    },
  },
  ko: {
    title: "저작권 및 제작진",
    close: "닫기",
    version: "버전",
    projectHeading: "프로젝트 및 원작자",
    rightsHeading: "자료의 권리",
    linksHeading: "관련 링크",
    status: "『학원 아이돌마스터』를 바탕으로 팬이 독립적으로 제작한 비영리 프로젝트입니다. 반다이남코 엔터테인먼트 및 관련 권리자와 공식 제휴·승인·후원 관계가 없습니다.",
    attribution: "Lance Miraflor(OriginalCube)의 Bocchi-Wallpaper를 바탕으로 제작했습니다.",
    materials: "제3자의 음악, 가사, 앨범 커버 등 수록 자료에 관한 권리는 각 권리자에게 있습니다.",
    license: "MIT 라이선스는 프로젝트 기여자가 사용을 허락할 권한이 있는 소스 코드에 적용됩니다. 제3자 자료에는 각 권리자의 이용 조건이 적용됩니다.",
    links: {
      lite: "Lite 버전 저장소",
      project: "기본 버전 저장소",
      upstream: "원작자 프로젝트",
      official: "게임 공식 사이트",
      disclaimer: "저작권 및 면책 고지 전문",
    },
  },
};

const languageNames = { "zh-CN": "简体中文", en: "English", ja: "日本語", ko: "한국어" };

export default function CopyrightCredits({ language, onClose }) {
  const [selectedLanguage, setSelectedLanguage] = React.useState(null);
  const locale = language.toLowerCase().split("-")[0];
  const defaultLanguage = locale === "zh" ? "zh-CN" : locale;
  const displayLanguage = selectedLanguage ?? (Object.hasOwn(copy, defaultLanguage) ? defaultLanguage : "en");
  const text = copy[displayLanguage];
  const dialog = React.useRef(null);
  const closeButton = React.useRef(null);

  React.useLayoutEffect(() => {
    const element = dialog.current;
    if (typeof element.showModal === "function") {
      if (!element.open) element.showModal();
    } else {
      element.setAttribute("open", "");
    }
    closeButton.current.focus();
  }, []);

  const close = () => {
    const element = dialog.current;
    if (typeof element.close === "function") element.close();
    else element.removeAttribute("open");
    onClose();
  };

  return (
    <dialog
      ref={dialog}
      className="copyright-credits-dialog"
      aria-labelledby="copyright-credits-heading"
      aria-modal="true"
      lang={displayLanguage}
      onCancel={(event) => { event.preventDefault(); close(); }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="copyright-credits-panel wallpaper-panel">
        <header className="copyright-credits-header">
          <div>
            <h2 id="copyright-credits-heading">{text.title}</h2>
            <p>Gakumas-Wallpaper · {text.version} {project.version}</p>
          </div>
          <button ref={closeButton} type="button" className="copyright-credits-close" aria-label={text.close} onClick={close}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </header>
        <div className="copyright-credits-body">
          <section>
            <h3>{text.projectHeading}</h3>
            <p>{text.status}</p>
            <p>{text.attribution}</p>
          </section>
          <section>
            <h3>{text.rightsHeading}</h3>
            <p>{text.materials}</p>
            <p>{text.license}</p>
          </section>
          <section>
            <h3>{text.linksHeading}</h3>
            <ul className="copyright-credits-links">
              {Object.entries(links).map(([key, href]) => (
                <li key={key}>
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    {text.links[key]} <span aria-hidden="true">↗</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <footer className="copyright-credits-footer">
          {Object.entries(languageNames).map(([code, label]) => (
            <button
              key={code}
              type="button"
              lang={code}
              aria-pressed={displayLanguage === code}
              onClick={() => setSelectedLanguage(code)}
            >
              {label}
            </button>
          ))}
        </footer>
      </div>
    </dialog>
  );
}
