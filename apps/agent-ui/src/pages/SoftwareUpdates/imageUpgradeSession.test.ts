import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  clearImageUpgradePending,
  handleImageUpgradeUploadAccepted,
  readImageUpgradePending,
  writeImageUpgradePending,
} from "./imageUpgradeSession";
import { useImageUpgradePending } from "./useImageUpgradePending";

describe("imageUpgradeSession", () => {
  it("returns a stable snapshot across repeated reads", () => {
    writeImageUpgradePending({
      targetVersion: "1.2.3",
      previousVersion: "v0.31.0",
      startedAt: 1,
    });

    const first = readImageUpgradePending();
    const second = readImageUpgradePending();

    expect(first).not.toBeNull();
    expect(second).toBe(first);
  });

  it("clears pending when upload is accepted in dev", () => {
    const session = {
      targetVersion: "1.2.3",
      previousVersion: "v0.31.0",
      startedAt: 1,
    };
    writeImageUpgradePending(session);

    const outcome = handleImageUpgradeUploadAccepted(session);

    if (import.meta.env.DEV) {
      expect(outcome).toBe("dev-skipped");
      expect(readImageUpgradePending()).toBeNull();
    } else {
      expect(outcome).toBe("pending");
      expect(readImageUpgradePending()).not.toBeNull();
    }
  });

  it("does not loop when subscribed through useSyncExternalStore", () => {
    writeImageUpgradePending({
      targetVersion: null,
      previousVersion: "v0.31.0",
      startedAt: 1,
    });

    expect(() => {
      renderHook(() => useImageUpgradePending());
    }).not.toThrow();

    clearImageUpgradePending();
  });
});
