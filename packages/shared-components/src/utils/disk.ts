const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB", "PB", "EB"] as const;
const BYTES_PER_UNIT = 1000;

/** Formats a byte count using decimal units (1 KB = 1,000 bytes). */
export const formatBytes = (bytes: number | null | undefined): string => {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes < 0) {
    return "—";
  }

  if (bytes < BYTES_PER_UNIT) {
    return `${bytes} B`;
  }

  let unitIndex = 0;
  let value = bytes;
  while (value >= BYTES_PER_UNIT && unitIndex < BYTE_UNITS.length - 1) {
    value /= BYTES_PER_UNIT;
    unitIndex += 1;
  }

  let roundedValue = Number(value.toFixed(2));
  // Avoid showing a rounded value such as 1000 KB when it is effectively 1 MB.
  if (roundedValue >= BYTES_PER_UNIT && unitIndex < BYTE_UNITS.length - 1) {
    value /= BYTES_PER_UNIT;
    unitIndex += 1;
    roundedValue = Number(value.toFixed(2));
  }

  const formattedValue = roundedValue.toString();
  return `${formattedValue} ${BYTE_UNITS[unitIndex]}`;
};
