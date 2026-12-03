import { headers } from "next/headers";
import { redirect } from "next/navigation";
import GameLayoutShell from "./layoutShell";

export default async function GameLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const requestHeaders = await headers();
  const isInternalNavigation =
    requestHeaders.get("rsc") !== null ||
    requestHeaders.get("next-router-state-tree") !== null ||
    requestHeaders.get("next-url") !== null;
  if (!isInternalNavigation) redirect("/");
  return <GameLayoutShell>{children}</GameLayoutShell>;
}
