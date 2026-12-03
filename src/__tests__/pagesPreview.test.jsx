import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { getCoverUrl, songs } from "../catalog";

test("Pages exposes covers, lyrics and playlist navigation without loading song audio", () => {
  const previousPreview = process.env.REACT_APP_PAGES_PREVIEW;
  process.env.REACT_APP_PAGES_PREVIEW = "true";
  const Main = require("../Main").default;
  if (previousPreview === undefined) {
    delete process.env.REACT_APP_PAGES_PREVIEW;
  } else {
    process.env.REACT_APP_PAGES_PREVIEW = previousPreview;
  }

  localStorage.clear();
  let randomValue = 0;
  jest.spyOn(Math, "random").mockImplementation(() => {
    randomValue += 0.000001;
    return randomValue;
  });
  const play = jest.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  const source = jest.spyOn(HTMLMediaElement.prototype, "src", "set");
  try {
    const { container } = render(<Main />);
    const cover = container.querySelector(".mainImage");
    const firstCover = cover.getAttribute("src");
    expect(firstCover).toMatch(/\.webp$/);
    const preloaded = [];
    jest.spyOn(window, "Image").mockImplementation(function () {
      preloaded.push(this);
    });
    fireEvent.load(cover);
    expect(preloaded.map((image) => image.src)).toEqual([
      getCoverUrl(songs[songs.length - 1].coverPath, true),
      getCoverUrl(songs[1].coverPath, true),
    ]);
    expect(screen.getByText("网页预览 · 歌曲播放关闭")).toBeTruthy();
    const firstLyric = screen.getByText("モノクロな ホログラム");
    fireEvent.click(firstLyric);
    expect(play).not.toHaveBeenCalled();
    expect(screen.queryByRole("slider", { name: "播放进度" })).toBeNull();
    expect(screen.queryByRole("slider", { name: "音量" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "上一页" }));
    expect(screen.getByRole("button", { name: `${songs.length}. ${songs[songs.length - 1].name}` })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "下一页" }));
    expect(screen.getByRole("button", { name: "1. コントラスト" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "随机切换" }));
    fireEvent.click(screen.getByRole("button", { name: "下一首" }));
    expect(cover.getAttribute("src")).not.toBe(firstCover);
    expect(container.querySelector(".lrc-container")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "+ 歌单 1" }));
    fireEvent.click(screen.getByRole("button", { name: "歌单 1" }));
    expect(screen.getByRole("button", { name: /サンフェーデッド/ })).toBeTruthy();
    expect(source).toHaveBeenCalled();
    expect(source.mock.calls.every(([url]) => url.startsWith("./assets/audios/"))).toBe(true);
  } finally {
    jest.restoreAllMocks();
    localStorage.clear();
  }
});
