import { describe, expect, it } from "vitest";
import {
  formatGroupLabelsCell,
  parseVmLabelsFromGroupFilter,
} from "../groupFilterLabels.js";

describe("parseVmLabelsFromGroupFilter", () => {
  it("extracts unique label names from contains clauses", () => {
    expect(
      parseVmLabelsFromGroupFilter(
        "labels contains 'prod' and labels contains 'tier-1'",
      ),
    ).toEqual(["prod", "tier-1"]);
  });

  it("returns empty for id-only filters", () => {
    expect(parseVmLabelsFromGroupFilter("id in ['a','b']")).toEqual([]);
  });
});

describe("formatGroupLabelsCell", () => {
  it("shows dash when empty", () => {
    expect(formatGroupLabelsCell([])).toBe("—");
  });

  it("joins label names", () => {
    expect(formatGroupLabelsCell(["a", "b"])).toBe("a, b");
  });
});
