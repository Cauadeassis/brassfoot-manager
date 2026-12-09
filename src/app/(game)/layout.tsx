import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import GameLayoutShell from "./layoutShell";
import { GAME_SESSION_COOKIE } from "../../gameSession";

export default async function GameLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const gameSession = (await cookies()).get(GAME_SESSION_COOKIE);
  if (gameSession?.value !== "active") redirect("/");
  return <GameLayoutShell>{children}</GameLayoutShell>;
}
