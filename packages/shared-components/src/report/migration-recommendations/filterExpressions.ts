function escapeFilterValue(value: string): string {
  return value.replace(/'/g, "\\'");
}

/** VM filter for group-scoped recommendation API calls (saved group name). */
export function groupRecommendationFilterExpression(groupName: string): string {
  return `groups contains '${escapeFilterValue(groupName)}'`;
}
