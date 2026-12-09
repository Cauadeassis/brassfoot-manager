export type NationalRosterPreference = "automatic" | "manual";

const COOKIE_NAME = "NATIONAL_ROSTER";

export function getNationalRosterPreference(): NationalRosterPreference | null {
  if (typeof document === "undefined") return null;

  const cookie = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${COOKIE_NAME}=`));
  const value = cookie?.slice(COOKIE_NAME.length + 1);

  return value === "automatic" || value === "manual" ? value : null;
}

export function setNationalRosterPreference(
  preference: NationalRosterPreference,
): void {
  document.cookie = `${COOKIE_NAME}=${preference}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
