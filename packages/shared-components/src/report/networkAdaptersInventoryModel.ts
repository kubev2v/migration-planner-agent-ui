export const NETWORK_ADAPTER_NOT_REPORTED = "Not reported";
export const NETWORK_ADAPTER_VLAN_UNKNOWN = "Unknown";

/** NIC row from VM detail (SDK-agnostic). */
export type InventoryNetworkAdapterLike = {
  adapter?: string;
  vlanId?: string;
  ipv4Addresses?: string[];
  ipv6Addresses?: string[];
  mac?: string;
  network?: string;
  index?: number;
  vmId?: string;
  vmName?: string;
};

export type NetworkAdaptersInventoryTableRow = {
  id: string;
  networkLabel: string;
  modelLabel: string;
  vlanLabel: string;
  macLabel: string;
  ipv4Label: string;
  ipv6Label: string;
};

export const formatAdapterText = (value?: string): string => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : NETWORK_ADAPTER_NOT_REPORTED;
};

export const formatAdapterVlan = (vlanId?: string): string => {
  const trimmed = vlanId?.trim();
  return trimmed ? trimmed : NETWORK_ADAPTER_VLAN_UNKNOWN;
};

export const formatAddressList = (addresses?: string[]): string => {
  if (!Array.isArray(addresses) || addresses.length === 0) {
    return NETWORK_ADAPTER_NOT_REPORTED;
  }
  const parts = addresses
    .map((value) => value?.trim())
    .filter((value): value is string => Boolean(value));
  return parts.length > 0 ? parts.join(", ") : NETWORK_ADAPTER_NOT_REPORTED;
};

export function buildNetworkAdaptersInventoryTableRows(
  adapters: InventoryNetworkAdapterLike[] | undefined,
): NetworkAdaptersInventoryTableRow[] {
  const items = Array.isArray(adapters) ? adapters : [];

  return items.map((adapter, index) => {
    const vmId = adapter.vmId?.trim() || "vm";
    const nicKey =
      adapter.mac?.trim() ||
      (adapter.index !== undefined ? String(adapter.index) : String(index));
    return {
      id: `${vmId}-${nicKey}-${index}`,
      networkLabel: formatAdapterText(adapter.network),
      modelLabel: formatAdapterText(adapter.adapter),
      vlanLabel: formatAdapterVlan(adapter.vlanId),
      macLabel: formatAdapterText(adapter.mac),
      ipv4Label: formatAddressList(adapter.ipv4Addresses),
      ipv6Label: formatAddressList(adapter.ipv6Addresses),
    };
  });
}

export function filterNetworkAdapterRowsBySearch(
  rows: NetworkAdaptersInventoryTableRow[],
  search: string,
): NetworkAdaptersInventoryTableRow[] {
  const query = search.trim().toLowerCase();
  if (!query) {
    return rows;
  }
  return rows.filter((row) =>
    [
      row.networkLabel,
      row.modelLabel,
      row.vlanLabel,
      row.macLabel,
      row.ipv4Label,
      row.ipv6Label,
    ].some((value) => value.toLowerCase().includes(query)),
  );
}
