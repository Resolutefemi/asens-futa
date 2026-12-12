const DEFAULT_ADMIN_MATRICS = ["SEN/25/7497"];

/** Directorate admins are configured via the ADMIN_MATRICS env var plus the chapter admin. */
export function getAdminMatrics(): string[] {
  const fromEnv = (process.env.ADMIN_MATRICS ?? "")
    .split(",")
    .map((m) => m.trim().toUpperCase())
    .filter(Boolean);
  return Array.from(new Set([...DEFAULT_ADMIN_MATRICS, ...fromEnv]));
}

export function isAdminMatric(matric: string): boolean {
  return getAdminMatrics().includes(matric.trim().toUpperCase());
}
