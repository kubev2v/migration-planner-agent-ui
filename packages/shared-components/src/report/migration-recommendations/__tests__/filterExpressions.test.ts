import { describe, expect, it } from "vitest";
import { groupRecommendationFilterExpression } from "../filterExpressions.js";

describe("groupRecommendationFilterExpression", () => {
  it("builds a groups contains filter for the saved name", () => {
    expect(groupRecommendationFilterExpression("Wave 1")).toBe(
      "groups contains 'Wave 1'",
    );
  });

  it("escapes apostrophes in group names", () => {
    expect(groupRecommendationFilterExpression("it's ok")).toBe(
      "groups contains 'it\\'s ok'",
    );
  });
});
