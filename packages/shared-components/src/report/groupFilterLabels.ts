const LABEL_CONTAINS_RE = /labels\s+contains\s+'((?:\\'|[^'])*)'/gi;

/** VM label names referenced in a group's filter DSL (`labels contains '…'`). */
export function parseVmLabelsFromGroupFilter(filter: string): string[] {
  if (!filter.trim()) {
    return [];
  }
  const names: string[] = [];
  for (const match of filter.matchAll(LABEL_CONTAINS_RE)) {
    const raw = match[1]?.replace(/\\'/g, "'");
    if (raw && !names.includes(raw)) {
      names.push(raw);
    }
  }
  return names;
}

export function formatGroupLabelsCell(labels: string[]): string {
  if (labels.length === 0) {
    return "—";
  }
  return labels.join(", ");
}
