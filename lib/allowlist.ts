export function parseAllowlist(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

// The only place the allowlist is read from the environment. Keep it here so
// a test can pin that an unset ALLOWED_EMAILS yields no addresses; auth.ts
// itself cannot be imported under vitest.
export function allowlistFromEnv(): string[] {
  return parseAllowlist(process.env.ALLOWED_EMAILS)
}

export function isAllowedEmail(
  email: string | null | undefined,
  allowlist: string[],
): boolean {
  if (!email || allowlist.length === 0) return false
  return allowlist.includes(email.toLowerCase())
}
