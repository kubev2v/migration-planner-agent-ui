const OVERVIEW_UPDATE_ALERT_DISMISSED_VERSION_KEY =
  "oma-overview-update-alert-dismissed-version";

/** Version string for which the overview update alert was dismissed this session. */
export function readOverviewUpdateAlertDismissedVersion(): string | null {
  return sessionStorage.getItem(OVERVIEW_UPDATE_ALERT_DISMISSED_VERSION_KEY);
}

export function dismissOverviewUpdateAlertForVersion(version: string): void {
  sessionStorage.setItem(OVERVIEW_UPDATE_ALERT_DISMISSED_VERSION_KEY, version);
}
