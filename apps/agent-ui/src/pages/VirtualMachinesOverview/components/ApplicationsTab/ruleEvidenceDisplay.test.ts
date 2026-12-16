import { describe, expect, it } from "vitest";
import {
  formatRuleEvidenceCollectedValue,
  formatUnmatchedVmRuleEvaluationSummary,
  formatVmRuleEvidenceResultSummary,
  unmatchedVmMatchesEvaluationFilter,
} from "./ruleEvidenceDisplay";

describe("ruleEvidenceDisplay", () => {
  it("formats rule evaluation summary for the unmatched VM table", () => {
    expect(
      formatUnmatchedVmRuleEvaluationSummary({
        unmatchedRuleCount: 9,
        missingDataRuleCount: 9,
      }),
    ).toBe("9 did not match · 9 missing data");
  });

  it("formats rule result summaries for the detection details drawer", () => {
    expect(
      formatVmRuleEvidenceResultSummary({
        ruleId: "1",
        name: "Cisco ISE product signature",
        kind: "default",
        result: "data_unavailable",
      }),
    ).toBe(
      "Required condition data was unavailable, so this rule could not be evaluated conclusively.",
    );
    expect(
      formatVmRuleEvidenceResultSummary({
        ruleId: "2",
        name: "Cisco ISE annotation signature",
        kind: "default",
        result: "did_not_match",
        matchedConditions: 0,
        totalConditions: 3,
        minMatched: 2,
      }),
    ).toBe("0 of 3 conditions matched. At least 2 matches are required.");
  });

  it("shows Not collected when condition data is unavailable", () => {
    expect(formatRuleEvidenceCollectedValue({}, "data_unavailable")).toBe(
      "Not collected",
    );
  });

  it("filters unmatched VMs by evaluation summary counts", () => {
    const evaluation = { unmatchedRuleCount: 2, missingDataRuleCount: 1 };
    expect(unmatchedVmMatchesEvaluationFilter(evaluation, "all")).toBe(true);
    expect(
      unmatchedVmMatchesEvaluationFilter(evaluation, "did_not_match"),
    ).toBe(true);
    expect(
      unmatchedVmMatchesEvaluationFilter(
        { missingDataRuleCount: 0 },
        "missing_data",
      ),
    ).toBe(false);
  });
});
