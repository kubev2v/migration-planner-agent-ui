import type { AgentStatus } from "@openshift-migration-advisor/agent-sdk";
import { describe, expect, it } from "vitest";
import { getDiscoverySharingStatus } from "./formatDiscoveryStatus";

const minimalImageUpgradeStatus: AgentStatus["imageUpgradeStatus"] = {
  currentVersion: "0.0.0",
  latest: null,
  upload: { state: "idle", lastError: null },
  upgrade: null,
  upgradeError: null,
};

function agentStatus(
  partial: Pick<AgentStatus, "mode" | "consoleConnection">,
): AgentStatus {
  return { ...partial, imageUpgradeStatus: minimalImageUpgradeStatus };
}

describe("getDiscoverySharingStatus", () => {
  it("returns Sharing when console connection is connected", () => {
    expect(
      getDiscoverySharingStatus(
        agentStatus({
          mode: "connected",
          consoleConnection: { status: "connected" },
        }),
      ),
    ).toEqual("Sharing");
  });

  it("returns Not sharing when console connection is disconnected", () => {
    expect(
      getDiscoverySharingStatus(
        agentStatus({
          mode: "disconnected",
          consoleConnection: { status: "disconnected" },
        }),
      ),
    ).toEqual("Not sharing");
  });

  it("returns Sharing error when console connection has an error", () => {
    expect(
      getDiscoverySharingStatus(
        agentStatus({
          mode: "connected",
          consoleConnection: { status: "disconnected", error: "timeout" },
        }),
      ),
    ).toEqual("Sharing error");
  });

  it("returns Not sharing when agent status is null", () => {
    expect(getDiscoverySharingStatus(null)).toEqual("Not sharing");
  });
});
