import { describe, expect, it } from "vitest";
import { formatBytes } from "./disk.js";

describe("formatBytes", () => {
  it("formats bytes using decimal units", () => {
    expect(formatBytes(214_748_364_800)).toBe("214.75 GB");
  });

  it("keeps whole values compact and rounds to two decimal places", () => {
    expect(formatBytes(1_000)).toBe("1 KB");
    expect(formatBytes(1_234_567)).toBe("1.23 MB");
    expect(formatBytes(999_999)).toBe("1 MB");
  });

  it("formats values below one kilobyte and zero", () => {
    expect(formatBytes(500)).toBe("500 B");
    expect(formatBytes(0)).toBe("0 B");
  });

  it("uses an em dash when the byte count is missing or invalid", () => {
    expect(formatBytes(undefined)).toBe("—");
    expect(formatBytes(null)).toBe("—");
    expect(formatBytes(Number.NaN)).toBe("—");
    expect(formatBytes(-1)).toBe("—");
  });
});
