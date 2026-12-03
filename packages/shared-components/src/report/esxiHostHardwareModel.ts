/** Smallest host shape this card reads. Apps pass SDK hosts structurally. */
export type EsxiHostHardwareLike = {
  id?: string;
  vendor?: string;
  model?: string;
  cpuSockets?: number | null;
  cpuCores?: number | null;
  memoryMB?: number | null;
};

export type EsxiHostHardwareRow = {
  id: string;
  hostId: string;
  vendor: string;
  model: string;
  cpuSockets: string;
  cpuCores: string;
  memory: string;
};

const EM_DASH = "—";

const formatOptionalCount = (value: number | null | undefined): string =>
  typeof value === "number" && Number.isFinite(value) ? String(value) : EM_DASH;

const formatOptionalText = (value: string | undefined): string => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : EM_DASH;
};

/** Host memory from inventory is reported in mebibytes. */
export const formatHostMemoryGiB = (
  memoryMB: number | null | undefined,
): string => {
  if (typeof memoryMB !== "number" || !Number.isFinite(memoryMB)) {
    return EM_DASH;
  }
  const gib = memoryMB / 1024;
  return `${gib.toFixed(1)} GiB`;
};

export const buildEsxiHostHardwareRows = (
  hosts: EsxiHostHardwareLike[] | undefined,
): EsxiHostHardwareRow[] => {
  const list = Array.isArray(hosts) ? hosts : [];
  return list
    .map((host, index) => {
      const hostId = formatOptionalText(host.id);
      return {
        id: host.id?.trim() || `host-row-${index}`,
        hostId,
        vendor: formatOptionalText(host.vendor),
        model: formatOptionalText(host.model),
        cpuSockets: formatOptionalCount(host.cpuSockets),
        cpuCores: formatOptionalCount(host.cpuCores),
        memory: formatHostMemoryGiB(host.memoryMB),
      };
    })
    .sort((a, b) => a.hostId.localeCompare(b.hostId));
};
