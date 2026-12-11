import { describe, expect, it } from "vitest";
import {
  getVmVSphereAnnotation,
  getVmVSphereTags,
  normalizeVmMetadata,
} from "./vsphereMetadata.js";

describe("getVmVSphereTags", () => {
  it("flattens metadata into sorted category:value labels", () => {
    const tags = getVmVSphereTags({
      metadata: {
        Owner: ["Platform team"],
        Environment: ["Production"],
        Application: ["Customer portal"],
      },
    });

    expect(tags).toEqual([
      "Application:Customer portal",
      "Environment:Production",
      "Owner:Platform team",
    ]);
  });

  it("returns an empty list when metadata is absent", () => {
    expect(getVmVSphereTags({})).toEqual([]);
    expect(getVmVSphereTags(undefined)).toEqual([]);
  });
});

describe("normalizeVmMetadata", () => {
  it("normalizes string metadata values", () => {
    expect(normalizeVmMetadata({ Forklift: "migrated" })).toEqual({
      Forklift: ["migrated"],
    });
  });
});

describe("getVmVSphereAnnotation", () => {
  it("trims annotation text", () => {
    expect(getVmVSphereAnnotation({ annotation: "  VM  " })).toBe("VM");
    expect(getVmVSphereAnnotation({ annotation: "   " })).toBeUndefined();
  });
});
