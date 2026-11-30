import { describe, expect, it } from "vitest";
import {
  formatReportCollectionLineTimestamp,
  resolveReportTimestamps,
} from "../reportCollectionTimestamps.js";

describe("resolveReportTimestamps", () => {
  it("prefers inventory collection time for data collected on", () => {
    const collected = new Date("2026-08-17T10:30:00Z");
    const built = new Date("2026-08-17T12:45:00Z");
    const result = resolveReportTimestamps({
      collectionTime: collected,
      inventoryBuiltAt: built,
    });
    expect(result.dataCollectedOn).toEqual(collected);
    expect(result.lastUpdated).toEqual(built);
  });

  it("uses group updatedAt as last updated when present", () => {
    const groupUpdated = new Date("2026-09-16T15:55:00Z");
    const built = new Date("2026-08-17T12:45:00Z");
    const result = resolveReportTimestamps({
      entityUpdatedAt: groupUpdated,
      inventoryBuiltAt: built,
    });
    expect(result.lastUpdated).toEqual(groupUpdated);
  });

  it("formatReportCollectionLineTimestamp matches report header style", () => {
    const formatted = formatReportCollectionLineTimestamp(
      new Date("2026-08-17T10:30:00"),
    );
    expect(formatted).toMatch(/8\/17\/2026/);
    expect(formatted).toMatch(/10:30:00/);
    expect(formatted).toMatch(/AM|PM/);
  });

  it("falls back to collection createdAt", () => {
    const created = new Date("2026-11-29T22:05:00Z");
    const result = resolveReportTimestamps({
      collectionCreatedAt: created,
    });
    expect(result.dataCollectedOn).toEqual(created);
    expect(result.lastUpdated).toEqual(created);
  });
});
