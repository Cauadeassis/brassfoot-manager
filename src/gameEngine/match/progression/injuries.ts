import { Player } from "../../../types/player";
import { recoverPlayerFromInjury } from "../../player";

export const progressPlayerInjuries = (
  players: Record<string, Player>,
): void => {
  const dailyRecovery = 1 / 7;

  Object.values(players).forEach((player) => {
    if (!player.injury) return;

    const remainingWeeks = Math.max(
      0,
      player.injury.remainingWeeks - dailyRecovery,
    );
    players[player.id] =
      remainingWeeks < 1e-8
        ? recoverPlayerFromInjury({ player })
        : { ...player, injury: { ...player.injury, remainingWeeks } };
  });
};
