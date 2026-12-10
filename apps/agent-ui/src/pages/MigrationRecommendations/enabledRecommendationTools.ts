import type { RecommendationToolId } from "@openshift-migration-advisor/shared-components";

/** Tools backed by the agent v2 recommendations API. */
export const ENABLED_RECOMMENDATION_TOOL_IDS: RecommendationToolId[] = [
  "architecture",
  "time-estimation",
  "complexity",
];
