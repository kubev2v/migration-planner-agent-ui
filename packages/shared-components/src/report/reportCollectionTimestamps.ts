/** Inputs used to derive “Data collected on” / “Last updated” labels in report headers. */
export type ReportTimestampSource = {
  /** Inventory `collection_time` — when source data was collected. */
  collectionTime?: Date | null;
  /** Inventory `created_at` — when the assessment document was built. */
  inventoryBuiltAt?: Date | null;
  /** Newest collection record creation time (agent collections API). */
  collectionCreatedAt?: Date | null;
  /** Group or other entity update time (e.g. membership change). */
  entityUpdatedAt?: Date | null;
};

export function formatReportTimestamp(date: Date): string {
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Report header line, e.g. "8/17/2026, 10:30:00 AM". */
export function formatReportCollectionLineTimestamp(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

export const REPORT_DATA_COLLECTED_HELP =
  "The time the vCenter data was collected and the Migration Advisor report was created.";

export const REPORT_LAST_UPDATED_HELP =
  "When changes were made to the inventory. For example, a VM was excluded from the list, leading to an updated report being generated based on these changes.";

/** @deprecated Use {@link REPORT_DATA_COLLECTED_HELP} */
export const REPORT_DATA_COLLECTED_TOOLTIP = REPORT_DATA_COLLECTED_HELP;

/** @deprecated Use {@link REPORT_LAST_UPDATED_HELP} */
export const REPORT_LAST_UPDATED_TOOLTIP = REPORT_LAST_UPDATED_HELP;

export function resolveReportTimestamps(source: ReportTimestampSource): {
  dataCollectedOn?: Date;
  lastUpdated?: Date;
} {
  const dataCollectedOn =
    source.collectionTime ?? source.collectionCreatedAt ?? undefined;

  const lastUpdated =
    source.entityUpdatedAt ??
    source.inventoryBuiltAt ??
    source.collectionCreatedAt ??
    undefined;

  return { dataCollectedOn, lastUpdated };
}
