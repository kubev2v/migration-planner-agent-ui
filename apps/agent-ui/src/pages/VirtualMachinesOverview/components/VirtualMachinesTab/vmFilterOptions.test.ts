import { describe, expect, it } from "vitest";
import {
  mergeGroupNamesIntoFilterOptions,
  parseVmTableFilterOptionsFromJson,
} from "./vmFilterOptions";

describe("parseVmTableFilterOptionsFromJson", () => {
  it("maps metadata into vSphere tag filter options", () => {
    const options = parseVmTableFilterOptionsFromJson(
      {
        metadata: {
          Forklift: ["migrated"],
          ami: ["ttt"],
        },
        clusters: ["c1"],
        datacenters: ["dc1"],
        concernLabels: [],
        concernCategories: [],
        applications: ["SAP ERP"],
      },
      ["prod"],
      ["group-a"],
    );

    expect(options.vsphereTags).toEqual(["ami:ttt", "Forklift:migrated"]);
    expect(options.applications).toEqual(["SAP ERP"]);
    expect(options.groups).toEqual(["group-a"]);
  });

  it("keeps configured and VMware Tools guest OS lists separate", () => {
    const options = parseVmTableFilterOptionsFromJson(
      {
        osConfigs: ["Other Linux (64-bit)"],
        osTools: ["VMware Photon OS (64-bit)"],
      },
      [],
      [],
    );
    expect(options.osConfigs).toEqual(["Other Linux (64-bit)"]);
    expect(options.osTools).toEqual(["VMware Photon OS (64-bit)"]);
    expect(options.guestOs).toEqual([
      "Other Linux (64-bit)",
      "VMware Photon OS (64-bit)",
    ]);
  });
});

describe("mergeGroupNamesIntoFilterOptions", () => {
  it("adds membership group names to empty filter options", () => {
    expect(
      mergeGroupNamesIntoFilterOptions(undefined, ["group2", "group1"]),
    ).toEqual({
      clusters: [],
      datacenters: [],
      concernLabels: [],
      concernCategories: [],
      vmLabels: [],
      vsphereTags: [],
      groups: ["group1", "group2"],
      applications: [],
      guestOs: [],
      osConfigs: [],
      osTools: [],
    });
  });

  it("merges and deduplicates group names", () => {
    expect(
      mergeGroupNamesIntoFilterOptions(
        {
          clusters: [],
          datacenters: [],
          concernLabels: [],
          concernCategories: [],
          vmLabels: [],
          vsphereTags: [],
          groups: ["group1"],
          applications: [],
          guestOs: [],
          osConfigs: [],
          osTools: [],
        },
        ["group2", "group1"],
      ).groups,
    ).toEqual(["group1", "group2"]);
  });
});
