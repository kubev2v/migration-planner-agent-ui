/** Shared props for recommendation tools scoped to a cluster, group, or fleet. */
export interface RecommendationScopedToolProps {
  onBack: () => void;
  scopeLabel: string;
  filterExpression: string | undefined;
}
