const PLACEHOLDER_PREFIXES = [
  "your_",
  "s_your_",
  "replace_with_",
  "changeme",
  "<your",
];

/**
 * Returns a trimmed environment value only when it is non-empty and not an
 * unreplaced template placeholder (e.g. `your_cavos_app_id`).
 */
export function normalizeConfiguredEnv(
  value: string | undefined | null
): string | null {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (PLACEHOLDER_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    return null;
  }
  return trimmed;
}
