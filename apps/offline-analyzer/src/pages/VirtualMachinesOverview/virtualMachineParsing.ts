import type {
  VirtualMachine,
  VirtualMachineDetail,
  VirtualMachineListResponse,
} from "@openshift-migration-advisor/offline-analyzer-sdk";
import {
  VirtualMachineDetailFromJSON,
  VirtualMachineFromJSON,
} from "@openshift-migration-advisor/offline-analyzer-sdk";
import {
  formatVSphereTag,
  getVmVSphereAnnotation as getVmVSphereAnnotationCore,
  getVmVSphereMetadata,
  getVmVSphereTags as getVmVSphereTagsCore,
  listVmMetadataFilterOptions,
  normalizeVmMetadata,
  parseVSphereTagFilterToken,
  type VmVSphereFields,
  type VmVSphereMetadata,
} from "@openshift-migration-advisor/shared-components";
import type { DefaultApiInterface } from "../../api/agentApi";

export type {
  VmVSphereFields,
  VmVSphereMetadata,
} from "@openshift-migration-advisor/shared-components";
export {
  formatVSphereTag,
  getVmVSphereMetadata,
  listVmMetadataFilterOptions,
  normalizeVmMetadata,
  parseVSphereTagFilterToken,
};

/** List SDK model may omit vSphere fields; runtime payloads still include them. */
export function getVmVSphereTags(
  vm: VirtualMachine | VmVSphereFields | undefined,
): string[] {
  return getVmVSphereTagsCore(vm as VmVSphereFields | undefined);
}

export function getVmVSphereAnnotation(
  vm: VirtualMachine | VmVSphereFields | undefined,
): string | undefined {
  return getVmVSphereAnnotationCore(vm as VmVSphereFields | undefined);
}

export type VirtualMachineWithExclusion = VirtualMachine & {
  migrationExcluded?: boolean;
  /** vSphere annotation when the list payload includes it (not on list SDK model). */
  annotation?: string;
};

/** Agent ≥0.32 fields not yet in the pinned SDK list/detail models. */
export type VirtualMachineDetailWithVSphere = VirtualMachineDetail & {
  annotation?: string;
  metadata?: VmVSphereMetadata;
};

type VirtualMachineJson = VirtualMachineWithExclusion & {
  migration_excluded?: boolean;
  tags?: string[];
  metadata?: VmVSphereMetadata;
  guestName?: string;
  guestNameFromVmwareTools?: string;
  os_config?: string;
  os_tools?: string;
  osConfig?: string;
  osTools?: string;
};

export function getMigrationExcluded(
  vm: VirtualMachine | undefined,
): boolean | undefined {
  return (vm as VirtualMachineWithExclusion | undefined)?.migrationExcluded;
}

/** Guest OS from VM configuration (API guestName / filter os_config). */
export function getVmOsConfig(vm: VirtualMachine): string | undefined {
  const raw = vm as VirtualMachineJson;
  const value = raw.guestName ?? raw.osConfig ?? raw.os_config;
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/** Guest OS reported by VMware Tools (API guestNameFromVmwareTools / filter os_tools). */
export function getVmOsTools(vm: VirtualMachine): string | undefined {
  const raw = vm as VirtualMachineJson;
  const value = raw.guestNameFromVmwareTools ?? raw.osTools ?? raw.os_tools;
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/** Effective guest OS for display (inventory: VMware Tools, else configuration). */
export function getVmGuestOs(vm: VirtualMachine): string | undefined {
  return getVmOsTools(vm) ?? getVmOsConfig(vm);
}

/** VM labels for display/filtering (`labels` on v2 list model). */
export function getVmTags(vm: VirtualMachine): string[] {
  if (vm.labels?.length) {
    return vm.labels;
  }
  // Legacy/local mocks may still use `tags`
  return (vm as VirtualMachineJson).tags ?? [];
}

/** Normalize VM JSON (handles snake_case migration_excluded). */
export function normalizeVirtualMachine(vm: VirtualMachine): VirtualMachine {
  const raw = vm as VirtualMachineJson;
  const migrationExcluded =
    raw.migrationExcluded ?? raw.migration_excluded ?? undefined;
  const labels = raw.labels ?? raw.tags;

  if (migrationExcluded === undefined && labels === undefined) {
    return vm;
  }

  return {
    ...vm,
    ...(migrationExcluded !== undefined ? { migrationExcluded } : {}),
    ...(labels !== undefined ? { labels } : {}),
  };
}

export function normalizeVirtualMachines(
  vms: VirtualMachine[] | undefined,
): VirtualMachine[] {
  return (vms ?? []).map(normalizeVirtualMachine);
}

/** Parses list VM JSON and normalizes vSphere metadata values for display/filters. */
export function virtualMachineFromListJson(
  json: unknown,
): VirtualMachineWithExclusion {
  if (!json || typeof json !== "object") {
    return VirtualMachineFromJSON(json) as VirtualMachineWithExclusion;
  }
  const record = json as Record<string, unknown>;
  const metadata = normalizeVmMetadata(record.metadata);
  const annotation =
    typeof record.annotation === "string" ? record.annotation.trim() : "";
  const vm = normalizeVirtualMachine(
    VirtualMachineFromJSON(record) as VirtualMachineWithExclusion,
  );
  if (!metadata && !annotation) {
    return vm;
  }
  return {
    ...vm,
    ...(metadata ? { metadata: metadataForSdkModel(metadata) } : {}),
    ...(annotation ? { annotation } : {}),
  };
}

/** SDK list/detail `metadata` uses mutable `string[]` values. */
function metadataForSdkModel(metadata: VmVSphereMetadata): {
  [key: string]: string[];
} {
  return Object.fromEntries(
    Object.entries(metadata).map(([key, values]) => [key, [...values]]),
  );
}

/** Detail items may include `metadata`/`annotation` before the SDK detail model adds them. */
export function virtualMachineDetailFromJson(
  json: unknown,
): VirtualMachineDetailWithVSphere {
  if (!json || typeof json !== "object") {
    return VirtualMachineDetailFromJSON(
      json,
    ) as VirtualMachineDetailWithVSphere;
  }
  const record = json as Record<string, unknown>;
  const metadata = normalizeVmMetadata(record.metadata);
  const annotation =
    typeof record.annotation === "string" ? record.annotation : undefined;
  const vm = VirtualMachineDetailFromJSON(
    record,
  ) as VirtualMachineDetailWithVSphere;
  return {
    ...vm,
    ...(annotation !== undefined ? { annotation } : {}),
    ...(metadata ? { metadata: metadataForSdkModel(metadata) } : {}),
  };
}

export async function getLatestVirtualMachineWithVSphere(
  sdk: DefaultApiInterface,
  params: Parameters<DefaultApiInterface["getLatestVirtualMachine"]>[0],
): Promise<VirtualMachineDetailWithVSphere> {
  const response = await sdk.getLatestVirtualMachineRaw(params);
  const json = await response.raw.json();
  return virtualMachineDetailFromJson(json);
}

export function parseVirtualMachineListResponse(
  json: unknown,
): VirtualMachineListResponse {
  if (!json || typeof json !== "object") {
    throw new Error("Invalid virtual machine list response");
  }
  const record = json as Record<string, unknown>;
  const virtualMachines = Array.isArray(record.virtualMachines)
    ? record.virtualMachines.map(virtualMachineFromListJson)
    : [];
  return {
    virtualMachines,
    total: Number(record.total ?? 0),
    page: Number(record.page ?? 1),
    pageCount: Number(record.pageCount ?? 1),
  };
}

/** Lists VMs from raw JSON so vSphere metadata values can be normalized for the table. */
export async function listLatestVirtualMachinesWithMetadata(
  sdk: DefaultApiInterface,
  params: Parameters<DefaultApiInterface["listLatestVirtualMachines"]>[0],
): Promise<VirtualMachineListResponse> {
  const response = await sdk.listLatestVirtualMachinesRaw(params);
  const json = await response.raw.json();
  return parseVirtualMachineListResponse(json);
}
