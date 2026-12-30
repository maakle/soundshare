import { describe, expect, it } from "vitest";
import { attachment } from "./attachment";
import { audioExtension, isOwnUploadPath, titleFrom } from "./audio-file";
import { formatBytes } from "./file-size";
import { parseRange } from "./range";
import { safeNext } from "./safe-next";
import { formatTime } from "./time";

describe("formatTime", () => {
  it.each([
    [0, "0:00"],
    [40_000, "0:40"],
    [92_999, "1:32"],
    [3_725_000, "1:02:05"],
  ])("%i -> %s", (ms, expected) => expect(formatTime(ms)).toBe(expected));
});

describe("formatBytes", () => {
  const MB = 1024 * 1024;
  it.each([
    [0, "0 MB"],
    [2_000, "0.1 MB"],
    [4.25 * MB, "4.3 MB"],
    [300 * MB, "300 MB"],
    [1023.7 * MB, "1 GB"],
    [1.5 * 1024 * MB, "1.5 GB"],
    [2500 * 1024 * MB, "2,500 GB"],
  ])("%d -> %s", (bytes, expected) => expect(formatBytes(bytes)).toBe(expected));
});

describe("safeNext", () => {
  it("keeps paths on this site", () => {
    expect(safeNext("/p/abc?x=1")).toBe("/p/abc?x=1");
  });
  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "", undefined, ["/a"]])(
    "rejects %j",
    (next) => expect(safeNext(next)).toBe("/projects"),
  );
});

describe("isOwnUploadPath", () => {
  const id = "a".repeat(24);
  it("accepts the user's own folder only", () => {
    expect(isOwnUploadPath(`tracks/me/${id}.wav`, "me")).toBe(true);
    expect(isOwnUploadPath(`tracks/you/${id}.wav`, "me")).toBe(false);
  });
  it.each([`tracks/me/../you/${id}.wav`, `tracks/me/${id}.html`, "tracks/me", `x/me/${id}.mp3`])(
    "rejects %s",
    (path) => expect(isOwnUploadPath(path, "me")).toBe(false),
  );
});

describe("audio files", () => {
  it("goes by extension, ignoring case", () => {
    expect(audioExtension("Mix.v2.WAV")).toBe("wav");
    expect(audioExtension("mix.flac")).toBeNull();
    expect(audioExtension("mix.constructor")).toBeNull();
  });
  it("makes a title", () => expect(titleFrom("Mix.v2.wav")).toBe("Mix.v2"));
});

describe("parseRange", () => {
  it.each([
    [null, null],
    ["bytes=-", null],
    ["bytes=0-1,4-5", null],
    ["bytes=0-", { start: 0, end: 99 }],
    ["bytes=10-19", { start: 10, end: 19 }],
    ["bytes=90-500", { start: 90, end: 99 }],
    ["bytes=-10", { start: 90, end: 99 }],
    ["bytes=100-", "unsatisfiable"],
  ])("%s", (header, expected) => expect(parseRange(header, 100)).toEqual(expected));
});

describe("attachment", () => {
  it("keeps any file name without breaking out of the header", () => {
    expect(attachment('Größe "v2".wav')).toBe(
      `attachment; filename="Gr__e _v2_.wav"; filename*=UTF-8''Gr%C3%B6%C3%9Fe%20%22v2%22.wav`,
    );
    expect(attachment("a\r\nX: 1.mp3")).not.toMatch(/[\r\n]/);
  });
});
