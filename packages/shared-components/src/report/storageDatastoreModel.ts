/** Smallest datastore shape this card reads. Apps pass SDK datastores structurally. */
export type DatastoreInventoryLike = {
  diskId?: string;
  type?: string;
  filesystemType?: string;
  storageProtocol?: string;
  protocolType?: string;
  totalCapacityGB?: number;
  freeCapacityGB?: number;
  vendor?: string;
  model?: string;
  hostId?: string | null;
  hardwareAcceleratedMove?: boolean;
  backingDeviceIds?: string[];
  filesystemMajorVersion?: number;
  storageIoConfiguration?: {
    enabled?: boolean;
  };
};

export type StorageDatastoreRow = {
  id: string;
  datastore: string;
  type: string;
  filesystem: string;
  storageProtocol: string;
  storageCategory: string;
  capacityGiB: string;
  usedGiB: string;
  freeGiB: string;
  usedPercent: number;
  totalCapacityGB: number;
  rawType: string;
  rawProtocol: string;
  diskIdKey: string;
  vendor: string;
  model: string;
  attachedHosts: string;
  storageIoControl: string;
  deviceIds: string[];
  datastoreId: string;
};

export type StorageCapacitySummary = {
  datastoreCount: number;
  totalCapacityGB: number;
  usedCapacityGB: number;
  freeCapacityGB: number;
  usedPercent: number;
  freePercent: number;
};

export type StorageDatastoreFilters = {
  search?: string;
  typeFilter?: string;
  protocolFilter?: string;
};

export const STORAGE_DATASTORE_FILTER_ALL = "all";

const EM_DASH = "—";
const NOT_APPLICABLE = "Not applicable";

export const formatCapacityGiB = (
  capacityGB: number | null | undefined,
): string => {
  if (typeof capacityGB !== "number" || !Number.isFinite(capacityGB)) {
    return EM_DASH;
  }
  return `${Math.round(capacityGB).toLocaleString()} GiB`;
};

const formatOptionalText = (value: string | undefined): string => {
  const trimmed = value?.trim();
  if (!trimmed || trimmed.toUpperCase() === "N/A") {
    return NOT_APPLICABLE;
  }
  return trimmed;
};

export const formatDatastoreDisplayName = (
  diskId: string | undefined,
): string => {
  const trimmed = diskId?.trim();
  if (!trimmed || trimmed.toUpperCase() === "N/A") {
    return "Not available";
  }
  return trimmed;
};

const clampPercent = (value: number): number =>
  Math.min(100, Math.max(0, value));

const usedCapacityGB = (datastore: DatastoreInventoryLike): number => {
  const total = datastore.totalCapacityGB;
  const free = datastore.freeCapacityGB;
  if (typeof total !== "number" || !Number.isFinite(total)) {
    return 0;
  }
  if (typeof free !== "number" || !Number.isFinite(free)) {
    return total;
  }
  return Math.max(0, total - free);
};

const inferStorageCategory = (datastore: DatastoreInventoryLike): string => {
  const category = formatOptionalText(datastore.storageProtocol);
  if (category !== NOT_APPLICABLE) {
    return category;
  }

  const type = datastore.type?.trim().toUpperCase() ?? "";
  if (type.includes("NFS")) {
    return "File";
  }
  if (type === "VMFS") {
    return "Block";
  }
  if (type === "VVOL") {
    return NOT_APPLICABLE;
  }

  return NOT_APPLICABLE;
};

const formatBackingDeviceField = (value: string | undefined): string => {
  const trimmed = value?.trim();
  if (!trimmed || trimmed.toUpperCase() === "N/A") {
    return "Not available";
  }
  return trimmed;
};

const resolveFilesystem = (datastore: DatastoreInventoryLike): string => {
  const rawType = datastore.type?.trim().toUpperCase() ?? "";
  if (rawType === "VVOL") {
    return NOT_APPLICABLE;
  }

  const filesystemType = datastore.filesystemType?.trim();
  const majorVersion = datastore.filesystemMajorVersion;
  if (filesystemType?.toUpperCase() === "VMFS" || datastore.type === "VMFS") {
    if (typeof majorVersion === "number" && Number.isFinite(majorVersion)) {
      return `VMFS ${majorVersion}`;
    }
    return "VMFS";
  }

  const filesystem = formatOptionalText(datastore.filesystemType);
  if (filesystem !== NOT_APPLICABLE) {
    return filesystem;
  }

  const type = formatOptionalText(datastore.type);
  if (type === "VMFS" || type === "NFS") {
    return type;
  }

  return type;
};

const resolveStorageIoControl = (datastore: DatastoreInventoryLike): string => {
  const enabled = datastore.storageIoConfiguration?.enabled;
  if (typeof enabled !== "boolean") {
    return "Not available";
  }
  return enabled ? "Enabled" : "Disabled";
};

const resolveAttachedHosts = (hostId: string | null | undefined): string => {
  const value = hostId?.trim();
  if (!value || value.toUpperCase() === "N/A") {
    return "Not available";
  }
  return value;
};

const resolveDeviceIds = (datastore: DatastoreInventoryLike): string[] => {
  const explicitIds = Array.isArray(datastore.backingDeviceIds)
    ? datastore.backingDeviceIds
        .map((id) => id?.trim())
        .filter((id): id is string => Boolean(id) && id.toUpperCase() !== "N/A")
    : [];

  if (explicitIds.length > 0) {
    return explicitIds;
  }

  const diskId = datastore.diskId?.trim();
  if (!diskId || diskId.toUpperCase() === "N/A") {
    return [];
  }
  return [diskId];
};

const dedupeRowsForSummary = (
  rows: StorageDatastoreRow[],
): StorageDatastoreRow[] => {
  const seen = new Set<string>();
  const deduped: StorageDatastoreRow[] = [];

  for (const row of rows) {
    if (seen.has(row.diskIdKey)) {
      continue;
    }
    seen.add(row.diskIdKey);
    deduped.push(row);
  }

  return deduped;
};

export const buildStorageDatastoreRows = (
  datastores: DatastoreInventoryLike[] | undefined,
): StorageDatastoreRow[] => {
  const list = Array.isArray(datastores) ? datastores : [];

  return list
    .map((datastore, index) => {
      const total = datastore.totalCapacityGB ?? 0;
      const free = datastore.freeCapacityGB ?? 0;
      const used = usedCapacityGB(datastore);
      const usedPercent = total > 0 ? clampPercent((used / total) * 100) : 0;
      const rawType = datastore.type?.trim() ?? "";
      const rawProtocol = datastore.protocolType?.trim() ?? "";
      const diskIdKey = datastore.diskId?.trim() || `datastore-${index}`;

      return {
        id: `${diskIdKey}-${index}`,
        diskIdKey,
        datastore: formatDatastoreDisplayName(datastore.diskId),
        type: formatOptionalText(datastore.type),
        filesystem: resolveFilesystem(datastore),
        storageProtocol: formatOptionalText(datastore.protocolType),
        storageCategory: inferStorageCategory(datastore),
        capacityGiB: formatCapacityGiB(total),
        usedGiB: formatCapacityGiB(used),
        freeGiB: formatCapacityGiB(free),
        usedPercent,
        totalCapacityGB: total,
        rawType,
        rawProtocol,
        vendor: formatBackingDeviceField(datastore.vendor),
        model: formatBackingDeviceField(datastore.model),
        attachedHosts: resolveAttachedHosts(datastore.hostId),
        storageIoControl: resolveStorageIoControl(datastore),
        deviceIds: resolveDeviceIds(datastore),
        datastoreId:
          datastore.diskId?.trim() && datastore.diskId.trim() !== "N/A"
            ? datastore.diskId.trim()
            : "Not available",
      };
    })
    .sort((a, b) => a.datastore.localeCompare(b.datastore));
};

export const buildStorageCapacitySummary = (
  rows: StorageDatastoreRow[],
): StorageCapacitySummary => {
  const uniqueRows = dedupeRowsForSummary(rows);
  const totalCapacityGB = uniqueRows.reduce(
    (sum, row) => sum + row.totalCapacityGB,
    0,
  );
  const usedCapacityGB = uniqueRows.reduce((sum, row) => {
    const used = row.totalCapacityGB * (row.usedPercent / 100);
    return sum + used;
  }, 0);
  const freeCapacityGB = Math.max(0, totalCapacityGB - usedCapacityGB);
  const usedPercent =
    totalCapacityGB > 0
      ? clampPercent((usedCapacityGB / totalCapacityGB) * 100)
      : 0;
  const freePercent = clampPercent(100 - usedPercent);

  return {
    datastoreCount: rows.length,
    totalCapacityGB,
    usedCapacityGB,
    freeCapacityGB,
    usedPercent,
    freePercent,
  };
};

export const getDatastoreFilterOptions = (
  rows: StorageDatastoreRow[],
): { types: string[]; protocols: string[] } => {
  const types = new Set<string>();
  const protocols = new Set<string>();

  for (const row of rows) {
    if (row.rawType) {
      types.add(row.rawType);
    }
    if (row.rawProtocol && row.rawProtocol.toUpperCase() !== "N/A") {
      protocols.add(row.rawProtocol);
    }
  }

  return {
    types: [...types].sort((a, b) => a.localeCompare(b)),
    protocols: [...protocols].sort((a, b) => a.localeCompare(b)),
  };
};

export const filterStorageDatastoreRows = (
  rows: StorageDatastoreRow[],
  filters: StorageDatastoreFilters,
): StorageDatastoreRow[] => {
  const search = filters.search?.trim().toLowerCase() ?? "";
  const typeFilter = filters.typeFilter ?? STORAGE_DATASTORE_FILTER_ALL;
  const protocolFilter = filters.protocolFilter ?? STORAGE_DATASTORE_FILTER_ALL;

  return rows.filter((row) => {
    if (search && !row.datastore.toLowerCase().includes(search)) {
      return false;
    }
    if (
      typeFilter !== STORAGE_DATASTORE_FILTER_ALL &&
      row.rawType !== typeFilter
    ) {
      return false;
    }
    if (
      protocolFilter !== STORAGE_DATASTORE_FILTER_ALL &&
      row.rawProtocol !== protocolFilter
    ) {
      return false;
    }
    return true;
  });
};
