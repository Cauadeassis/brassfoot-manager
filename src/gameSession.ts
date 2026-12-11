export const GAME_SESSION_COOKIE = "brassfoot-game-session";

export function grantGameSession(): void {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${GAME_SESSION_COOKIE}=active; Path=/; SameSite=Lax${secure}`;
}

export function revokeGameSession(): void {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${GAME_SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
}

export function isGameSessionActive(): boolean {
  return document.cookie
    .split("; ")
    .some((cookie) => cookie === `${GAME_SESSION_COOKIE}=active`);
}
