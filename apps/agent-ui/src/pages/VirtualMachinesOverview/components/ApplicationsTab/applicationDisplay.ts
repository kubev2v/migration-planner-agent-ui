import type { ApplicationOverview } from "./applicationsApi";
import { getApplicationVendor } from "./applicationVendor";

export function getApplicationVendorDisplay(
  application: Pick<ApplicationOverview, "name" | "vendor">,
): string {
  const vendor = application.vendor?.trim();
  if (vendor) {
    return vendor;
  }
  return getApplicationVendor(application.name);
}

export function getApplicationConfidenceDisplay(
  application: Pick<ApplicationOverview, "confidence">,
): string {
  if (application.confidence === undefined || application.confidence === null) {
    return "—";
  }
  return `${application.confidence}%`;
}

/** Appliance detection results: e.g. `High (75%)`. */
export function getApplianceConfidenceDisplay(
  appliance: Pick<ApplicationOverview, "confidence">,
): string {
  const percent = appliance.confidence;
  if (percent === undefined || percent === null || percent <= 0) {
    return "—";
  }
  let label = "Low";
  if (percent >= 75) {
    label = "High";
  } else if (percent >= 50) {
    label = "Medium";
  } else if (percent >= 25) {
    label = "Low";
  }
  return `${label} (${percent}%)`;
}

export function getApplianceVersionDisplay(
  version: string | undefined,
): string {
  const trimmed = version?.trim();
  return trimmed ? trimmed : "—";
}
