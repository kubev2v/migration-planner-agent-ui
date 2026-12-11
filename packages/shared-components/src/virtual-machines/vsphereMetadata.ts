export type VmVSphereMetadata = Readonly<Record<string, ReadonlyArray<string>>>;

/** VM list/detail fields for vSphere tags and annotations. */
export type VmVSphereFields = {
  metadata?: VmVSphereMetadata | unknown;
  annotation?: string;
};

export function formatVSphereTag(category: string, value: string): string {
  const trimmedValue = value.trim();
  if (!trimmedValue) {
    return category;
  }
  return `${category}:${trimmedValue}`;
}

/** Coerce API metadata (string or string[] values) into category → values map. */
export function normalizeVmMetadata(
  raw: unknown,
): VmVSphereMetadata | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return undefined;
  }
  const out: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!key) {
      continue;
    }
    if (Array.isArray(value)) {
      const strings = value.filter(
        (v): v is string => typeof v === "string" && v.trim().length > 0,
      );
      if (strings.length > 0) {
        out[key] = strings;
      }
    } else if (typeof value === "string" && value.trim().length > 0) {
      out[key] = [value];
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/** Parses `Category:Value` tokens used for vSphere tag filters and display. */
export function parseVSphereTagFilterToken(
  token: string,
): { key: string; value: string } | undefined {
  const separator = token.indexOf(":");
  if (separator <= 0 || separator >= token.length - 1) {
    return undefined;
  }
  return {
    key: token.slice(0, separator),
    value: token.slice(separator + 1),
  };
}

/** Sorted `Category:Value` options from filter-options metadata. */
export function listVmMetadataFilterOptions(
  metadata: VmVSphereMetadata | Record<string, string[]> | undefined,
): string[] {
  if (!metadata || Object.keys(metadata).length === 0) {
    return [];
  }
  return Object.entries(metadata)
    .flatMap(([key, values]) =>
      values.map((value) => formatVSphereTag(key, value)),
    )
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

/** vCenter/RVTools metadata (tag categories, custom attributes, etc.). */
export function getVmVSphereMetadata(
  vm: VmVSphereFields | undefined,
): VmVSphereMetadata | undefined {
  const metadata = normalizeVmMetadata(vm?.metadata);
  if (!metadata) {
    return undefined;
  }
  return metadata;
}

/** Flattened vSphere tags for table and detail display (`Category:Value`). */
export function getVmVSphereTags(vm: VmVSphereFields | undefined): string[] {
  const metadata = getVmVSphereMetadata(vm);
  if (!metadata) {
    return [];
  }

  return Object.entries(metadata)
    .flatMap(([category, values]) =>
      values.map((value) => formatVSphereTag(category, value)),
    )
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

export function getVmVSphereAnnotation(
  vm: VmVSphereFields | undefined,
): string | undefined {
  const annotation = vm?.annotation?.trim();
  return annotation || undefined;
}
