import type { ImageUpgradeStatus } from "@openshift-migration-advisor/agent-sdk";
import { describe, expect, it } from "vitest";
import {
  canStartConnectedInPlaceUpgrade,
  didImageUpgradeApply,
  didImageUpgradeFail,
  getLatestAvailableVersion,
  guessVersionFromImageFilename,
  isInPlaceUpdateSupported,
  isValidApplianceImageFile,
} from "./imageUpgradeUtils";

const baseStatus = (
  partial: Partial<ImageUpgradeStatus> = {},
): ImageUpgradeStatus => ({
  currentVersion: "1.0.0",
  latest: null,
  upload: { state: "idle", lastError: null },
  upgrade: null,
  upgradeError: null,
  ...partial,
});

describe("imageUpgradeUtils", () => {
  it("accepts appliance image archives by extension", () => {
    expect(isValidApplianceImageFile(new File([], "appliance.ova"))).toBe(true);
    expect(
      isValidApplianceImageFile(new File([], "migration-planner-agent.tar")),
    ).toBe(true);
    expect(isValidApplianceImageFile(new File([], "image.tar.gz"))).toBe(true);
    expect(isValidApplianceImageFile(new File([], "image.tgz"))).toBe(true);
    expect(isValidApplianceImageFile(new File([], "notes.txt"))).toBe(false);
  });

  it("parses a semver from typical image file names", () => {
    expect(guessVersionFromImageFilename("migration-advisor-1.2.3.ova")).toBe(
      "1.2.3",
    );
    expect(guessVersionFromImageFilename("image.ova")).toBeNull();
  });

  it("reads latest version from connected console check", () => {
    expect(
      getLatestAvailableVersion(
        baseStatus({
          latest: {
            updateAvailable: true,
            latestVersion: "1.1.0",
            meetsMinimumVersion: true,
            reason: null,
          },
        }),
      ),
    ).toBe("1.1.0");
    expect(
      getLatestAvailableVersion(
        baseStatus({
          currentVersion: "1.1.0",
          latest: {
            updateAvailable: true,
            latestVersion: "1.1.0",
            meetsMinimumVersion: true,
            reason: null,
          },
        }),
      ),
    ).toBeNull();
    expect(
      getLatestAvailableVersion(
        baseStatus({
          latest: {
            updateAvailable: false,
            latestVersion: "1.1.0",
            meetsMinimumVersion: true,
            reason: null,
          },
        }),
      ),
    ).toBeNull();
  });

  it("treats new-ova-required as not in-place upgradable", () => {
    const status = baseStatus({
      latest: {
        updateAvailable: true,
        latestVersion: "2.0.0",
        meetsMinimumVersion: false,
        reason: "new-ova-required",
      },
    });
    expect(isInPlaceUpdateSupported(status)).toBe(false);
    expect(canStartConnectedInPlaceUpgrade(status)).toBe(false);
    expect(getLatestAvailableVersion(status)).toBe("2.0.0");
  });

  it("detects applied and failed host upgrade results", () => {
    expect(didImageUpgradeApply("1.0.0", baseStatus())).toBe(false);
    expect(
      didImageUpgradeApply("1.0.0", baseStatus({ currentVersion: "1.1.0" })),
    ).toBe(true);
    expect(
      didImageUpgradeFail(
        baseStatus({
          upgrade: {
            file: "x.ova",
            outcome: "failed",
            time: new Date(),
            error: "bad image",
          },
        }),
      ),
    ).toBe(true);
  });
});
