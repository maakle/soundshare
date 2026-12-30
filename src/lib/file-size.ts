const MB = 1024 * 1024;

const format = (value: number, maximumFractionDigits: number) =>
  value.toLocaleString("en", { maximumFractionDigits });

/** Counts in steps of 1024, like the upload limit. Never rounds a file to nothing. */
export function formatBytes(bytes: number) {
  const megabytes = bytes / MB;
  if (Math.round(megabytes) >= 1024) return `${format(megabytes / 1024, 2)} GB`;
  if (megabytes >= 10) return `${format(megabytes, 0)} MB`;
  return `${format(bytes > 0 ? Math.max(megabytes, 0.1) : 0, 1)} MB`;
}
