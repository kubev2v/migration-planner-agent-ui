import { describe, expect, it } from "vitest";
import {
  buildEsxiHostHardwareRows,
  formatHostMemoryGiB,
} from "../esxiHostHardwareModel.js";

describe("formatHostMemoryGiB", () => {
  it("formats mebibytes as gibibytes with one decimal", () => {
    expect(formatHostMemoryGiB(196608)).toBe("192.0 GiB");
    expect(formatHostMemoryGiB(261734)).toBe("255.6 GiB");
  });

  it("returns em dash for missing values", () => {
    expect(formatHostMemoryGiB(undefined)).toBe("—");
    expect(formatHostMemoryGiB(null)).toBe("—");
  });
});

describe("buildEsxiHostHardwareRows", () => {
  it("maps host hardware fields and sorts by host id", () => {
    const rows = buildEsxiHostHardwareRows([
      {
        id: "host-12657",
        vendor: "HPE",
        model: "ProLiant DL380 Gen10",
        cpuSockets: 2,
        cpuCores: 32,
        memoryMB: 261734,
      },
      {
        id: "host-3152",
        vendor: "HPE",
        model: "ProLiant DL380 Gen10",
        cpuSockets: 2,
        cpuCores: 32,
        memoryMB: 261734,
      },
    ]);

    expect(rows).toHaveLength(2);
    expect(rows[0]?.hostId).toBe("host-12657");
    expect(rows[1]?.hostId).toBe("host-3152");
    expect(rows[0]?.memory).toBe("255.6 GiB");
    expect(rows[0]?.cpuSockets).toBe("2");
    expect(rows[0]?.cpuCores).toBe("32");
  });

  it("returns an empty list when hosts are missing", () => {
    expect(buildEsxiHostHardwareRows(undefined)).toEqual([]);
  });
});
