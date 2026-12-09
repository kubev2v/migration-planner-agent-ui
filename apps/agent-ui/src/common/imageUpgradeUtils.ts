import type {
  AgentStatus,
  ImageUpgradeStatus,
} from "@openshift-migration-advisor/agent-sdk";
import { ImageUploadStatusStateEnum } from "@openshift-migration-advisor/agent-sdk";

export function getInstalledApplianceVersion(
  imageUpgradeStatus: ImageUpgradeStatus | undefined,
): string {
  return imageUpgradeStatus?.currentVersion?.trim() || "—";
}

export function getLatestAvailableVersion(
  imageUpgradeStatus: ImageUpgradeStatus | undefined,
): string | null {
  const latest = imageUpgradeStatus?.latest;
  if (!latest?.updateAvailable) {
    return null;
  }
  const version = latest.latestVersion?.trim();
  if (!version || version === imageUpgradeStatus?.currentVersion) {
    return null;
  }
  return version;
}

export function isUpdateAvailableForConnectedAppliance(
  agentStatus: AgentStatus | null | undefined,
): boolean {
  if (agentStatus?.mode !== "connected") {
    return false;
  }
  return getLatestAvailableVersion(agentStatus.imageUpgradeStatus) !== null;
}

const APPLIANCE_IMAGE_EXTENSIONS = [".ova", ".tar", ".tar.gz", ".tgz"] as const;

export function isValidApplianceImageFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  return APPLIANCE_IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function guessVersionFromImageFilename(filename: string): string | null {
  const match = filename.match(/\b(\d+\.\d+\.\d+(?:[-+][\w.]+)?)\b/);
  return match?.[1] ?? null;
}

export function isAgentUploadInProgress(
  imageUpgradeStatus: ImageUpgradeStatus | undefined,
): boolean {
  const state = imageUpgradeStatus?.upload.state;
  return (
    state === ImageUploadStatusStateEnum.Uploading ||
    state === ImageUploadStatusStateEnum.Validating
  );
}

export function getUpdatingApplianceVersionLabel(
  targetVersion: string | null,
  imageUpgradeStatus: ImageUpgradeStatus | undefined,
): string {
  if (targetVersion) {
    return targetVersion;
  }
  const running = imageUpgradeStatus?.upgrade?.runningImage?.version;
  if (running) {
    return running;
  }
  return "the update";
}

export function didImageUpgradeApply(
  previousVersion: string,
  imageUpgradeStatus: ImageUpgradeStatus,
): boolean {
  if (imageUpgradeStatus.currentVersion !== previousVersion) {
    return true;
  }
  const outcome = imageUpgradeStatus.upgrade?.outcome;
  return outcome === "applied";
}

export function didImageUpgradeFail(
  imageUpgradeStatus: ImageUpgradeStatus,
): boolean {
  return imageUpgradeStatus.upgrade?.outcome === "failed";
}
