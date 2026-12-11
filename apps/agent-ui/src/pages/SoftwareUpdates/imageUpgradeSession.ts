const IMAGE_UPGRADE_PENDING_KEY = "oma-image-upgrade-pending";

export interface ImageUpgradePendingSession {
  /** Version we expect after upgrade, when known (e.g. parsed from the image file name). */
  targetVersion: string | null;
  /** Installed version recorded when the upgrade started. */
  previousVersion: string;
  startedAt: number;
  /** Route to open after a successful upgrade. */
  successPath?: string;
}

let cachedRaw: string | null | undefined;
let cachedPending: ImageUpgradePendingSession | null | undefined;

function parseImageUpgradePending(
  raw: string | null,
): ImageUpgradePendingSession | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as ImageUpgradePendingSession;
    if (
      typeof parsed.previousVersion !== "string" ||
      typeof parsed.startedAt !== "number"
    ) {
      return null;
    }
    return {
      targetVersion:
        typeof parsed.targetVersion === "string" ? parsed.targetVersion : null,
      previousVersion: parsed.previousVersion,
      startedAt: parsed.startedAt,
      successPath:
        typeof parsed.successPath === "string" ? parsed.successPath : undefined,
    };
  } catch {
    return null;
  }
}

export function readImageUpgradePending(): ImageUpgradePendingSession | null {
  const raw = sessionStorage.getItem(IMAGE_UPGRADE_PENDING_KEY);
  if (raw === cachedRaw && cachedPending !== undefined) {
    return cachedPending;
  }
  cachedRaw = raw;
  cachedPending = parseImageUpgradePending(raw);
  return cachedPending;
}

export function writeImageUpgradePending(
  session: ImageUpgradePendingSession,
): void {
  const raw = JSON.stringify(session);
  sessionStorage.setItem(IMAGE_UPGRADE_PENDING_KEY, raw);
  cachedRaw = raw;
  cachedPending = session;
}

/**
 * After POST /image-upgrades returns 202. Production persists the restart gate;
 * local Vite dev skips it because the host updater does not run on a laptop.
 */
export function handleImageUpgradeUploadAccepted(
  session: ImageUpgradePendingSession,
): "dev-skipped" | "pending" {
  if (import.meta.env.DEV) {
    clearImageUpgradePending();
    notifyImageUpgradePendingChanged();
    return "dev-skipped";
  }
  writeImageUpgradePending(session);
  notifyImageUpgradePendingChanged();
  return "pending";
}

export function clearImageUpgradePending(): void {
  sessionStorage.removeItem(IMAGE_UPGRADE_PENDING_KEY);
  cachedRaw = null;
  cachedPending = null;
}

const listeners = new Set<() => void>();

export function subscribeImageUpgradePending(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyImageUpgradePendingChanged(): void {
  for (const listener of listeners) {
    listener();
  }
}
