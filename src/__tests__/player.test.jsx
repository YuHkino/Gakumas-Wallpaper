import React from "react";
import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import Player from "../components/Player";

test("the volume slider restores and persists individual percentage points", () => {
  const audio = document.createElement("audio");
  jest.spyOn(audio, "pause").mockImplementation(() => {});
  localStorage.setItem("volume", "0.2");
  const props = {
    audioRef: { current: audio },
    song: { id: "song", name: "Song", audioPath: "song.mp3" },
    textSize: 1,
    wpePaused: true,
  };
  const { unmount } = render(<Player {...props} />);
  const slider = screen.getByRole("slider", { name: "音量" });
  expect(slider.value).toBe("20");
  expect(slider.step).toBe("1");
  fireEvent.change(slider, { target: { value: "37" } });
  expect(screen.getByText("37%")).toBeTruthy();
  expect(audio.volume).toBe(0.37);
  expect(localStorage.getItem("volume")).toBe("0.37");
  unmount();

  render(<Player {...props} />);
  expect(screen.getByRole("slider", { name: "音量" }).value).toBe("37");
});

test("the progress slider seeks and follows playback within a second", () => {
  const audio = document.createElement("audio");
  jest.spyOn(audio, "pause").mockImplementation(() => {});
  jest.spyOn(audio, "duration", "get").mockReturnValue(90.7);
  render(<Player
    audioRef={{ current: audio }}
    song={{ id: "song", name: "Song", audioPath: "song.mp3" }}
    textSize={1}
    wpePaused
  />);
  const slider = screen.getByRole("slider", { name: "播放进度" });
  expect(slider.disabled).toBe(true);
  fireEvent.durationChange(audio);
  expect(slider.disabled).toBe(false);
  expect(slider.step).toBe("any");
  fireEvent.change(slider, { target: { value: "12.375" } });
  expect(audio.currentTime).toBe(12.375);
  expect(slider.value).toBe("12.375");

  audio.currentTime = 12.625;
  fireEvent.timeUpdate(audio);
  expect(slider.value).toBe("12.625");
  expect(slider.getAttribute("aria-valuetext")).toBe("0:12");

  slider.setPointerCapture = jest.fn();
  const pointerDown = createEvent.pointerDown(slider);
  Object.defineProperties(pointerDown, { button: { value: 0 }, pointerId: { value: 1 } });
  fireEvent(slider, pointerDown);
  fireEvent.change(slider, { target: { value: "43.25" } });
  fireEvent.change(slider, { target: { value: "48.125" } });
  audio.currentTime = 13;
  fireEvent.timeUpdate(audio);
  expect(slider.value).toBe("48.125");
  expect(audio.currentTime).toBe(13);

  const pointerUp = createEvent.pointerUp(slider);
  Object.defineProperty(pointerUp, "pointerId", { value: 1 });
  fireEvent(slider, pointerUp);
  expect(audio.currentTime).toBe(48.125);
});
