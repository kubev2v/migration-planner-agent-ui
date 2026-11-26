import { describe, expect, it } from "vitest";
import {
  buildInventoryDetailsTabUrl,
  buildOverviewTabUrl,
  buildVmDetailUrl,
  buildVmsTabUrl,
  CLUSTER_PARAM,
  getClusterParam,
  REPORT_TAB,
  resolveReportTab,
  setClusterParam,
  setTabParam,
} from "./reportTabNavigation";

describe("resolveReportTab", () => {
  it("returns the VMs tab from the URL", () => {
    expect(resolveReportTab(new URLSearchParams("tab=vms"), false)).toBe(
      REPORT_TAB.vms,
    );
  });

  it("opens the VMs tab when filters are active without a tab param", () => {
    expect(resolveReportTab(new URLSearchParams("search=web"), true)).toBe(
      REPORT_TAB.vms,
    );
  });

  it("defaults to overview", () => {
    expect(resolveReportTab(new URLSearchParams(), false)).toBe(
      REPORT_TAB.overview,
    );
  });

  it("returns the recommendations tab from the URL", () => {
    expect(
      resolveReportTab(new URLSearchParams("tab=recommendations"), false),
    ).toBe(REPORT_TAB.recommendations);
  });

  it("returns the inventory details tab from the URL", () => {
    expect(
      resolveReportTab(new URLSearchParams("tab=inventory-details"), false),
    ).toBe(REPORT_TAB.inventoryDetails);
  });
});

describe("buildInventoryDetailsTabUrl", () => {
  it("sets the inventory-details tab and clears vmId", () => {
    const params = buildInventoryDetailsTabUrl(
      new URLSearchParams("tab=vms&vmId=vm-1&recommendationTool=architecture"),
    );
    expect(params.get("tab")).toBe("inventory-details");
    expect(params.get("vmId")).toBeNull();
    expect(params.get("recommendationTool")).toBeNull();
  });
});

describe("buildVmDetailUrl", () => {
  it("sets tab and vmId", () => {
    const params = buildVmDetailUrl(
      new URLSearchParams("search=web&tab=overview"),
      "vm-123",
    );
    expect(params.get("tab")).toBe("vms");
    expect(params.get("vmId")).toBe("vm-123");
    expect(params.get("search")).toBe("web");
  });

  it("sets vmSection when a detail section is requested", () => {
    const params = buildVmDetailUrl(new URLSearchParams("tab=vms"), "vm-123", {
      section: "issues",
    });
    expect(params.get("vmSection")).toBe("issues");
  });

  it("passes through any section name without validating it", () => {
    const params = buildVmDetailUrl(new URLSearchParams("tab=vms"), "vm-123", {
      section: "issues_errors",
    });
    expect(params.get("vmSection")).toBe("issues_errors");
  });
});

describe("tab navigation URLs", () => {
  it("preserves VM filters when switching to the overview tab", () => {
    const params = buildOverviewTabUrl(
      new URLSearchParams("tab=vms&reportInclusion=included&search=web"),
    );
    expect(params.get("tab")).toBe("overview");
    expect(params.get("reportInclusion")).toBe("included");
    expect(params.get("search")).toBe("web");
    expect(params.get("vmId")).toBeNull();
  });

  it("preserves VM filters when switching back to the VMs tab", () => {
    const params = buildVmsTabUrl(
      new URLSearchParams("tab=overview&reportInclusion=included"),
    );
    expect(params.get("tab")).toBe("vms");
    expect(params.get("reportInclusion")).toBe("included");
  });

  it("preserves cluster scope when switching tabs", () => {
    const params = buildVmsTabUrl(
      new URLSearchParams("tab=overview&cluster=prod-cluster"),
    );
    expect(params.get(CLUSTER_PARAM)).toBe("prod-cluster");
  });
});

describe("cluster selection URL helpers", () => {
  it("defaults to all when the cluster param is missing", () => {
    expect(getClusterParam(new URLSearchParams())).toBe("all");
  });

  it("reads and writes the cluster scope param", () => {
    const params = new URLSearchParams();
    setClusterParam(params, "prod-cluster");
    expect(params.get(CLUSTER_PARAM)).toBe("prod-cluster");
    expect(getClusterParam(params)).toBe("prod-cluster");

    setClusterParam(params, "all");
    expect(params.get(CLUSTER_PARAM)).toBeNull();
  });

  it("copies cluster scope into a rebuilt filter URL", () => {
    const source = new URLSearchParams("cluster=prod-cluster&tab=vms");
    const target = new URLSearchParams("tab=vms&search=web");
    setClusterParam(target, getClusterParam(source));
    expect(target.get(CLUSTER_PARAM)).toBe("prod-cluster");
    expect(target.get("search")).toBe("web");
  });

  it("writes the tab param from a tab index", () => {
    const params = new URLSearchParams();
    setTabParam(params, REPORT_TAB.vms);
    expect(params.get("tab")).toBe("vms");
  });
});
