import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ApplianceRule } from "./applianceRulesApi";
import { RuleConditionsExpandPanel } from "./RuleConditionsExpandPanel";

const baseRule: ApplianceRule = {
  name: "Example",
  vendor: "Vendor",
  category: "Cat",
  osv_verdict: "unknown",
  max_confidence: "high",
  kind: "custom",
  active: true,
  min_matched: 1,
  conditions: [],
};

describe("RuleConditionsExpandPanel", () => {
  it("shows the stored expression in a code element", () => {
    render(
      <RuleConditionsExpandPanel
        rule={{
          ...baseRule,
          conditions: [
            {
              name: "annotation",
              expression: "Annotation ~ /(?i)\\bcacti/",
            },
          ],
        }}
      />,
    );
    const code = screen.getByText("Annotation ~ /(?i)\\bcacti/");
    expect(code.tagName).toBe("CODE");
    expect(screen.getByText(/Annotation:/)).toBeInTheDocument();
  });

  it("shows VMware Tools OS conditions using the display label", () => {
    render(
      <RuleConditionsExpandPanel
        rule={{
          ...baseRule,
          conditions: [
            {
              name: "os_tools",
              expression: "os_tools ~ /(?i)photon/",
            },
          ],
        }}
      />,
    );
    expect(
      screen.getByText(/OS reported by VMware Tools:/),
    ).toBeInTheDocument();
    expect(screen.getByText("os_tools ~ /(?i)photon/")).toBeInTheDocument();
  });

  it("shows disk geometry detail without a code element", () => {
    render(
      <RuleConditionsExpandPanel
        rule={{
          ...baseRule,
          conditions: [
            {
              name: "disk_geometry",
              function: {
                name: "disk_geometry",
                disk_geometry: {
                  disks: [100, 200],
                  mode: "exact",
                  tolerance_mib: 5,
                },
              },
            },
          ],
        }}
      />,
    );
    expect(
      screen.getByText("Disk geometry (exact): 100, 200 MiB, tolerance 5 MiB"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("code")).not.toBeInTheDocument();
  });
});
