"use client";
import { useTranslations } from "next-intl";
import useFiltersStore from "../../../stores/useFilterStore";
import COMPETITIONS from "../../../data/competitions";
import Standings from "./_components/Standings";
import KnockoutBracket from "./_components/KnockoutBracket";
import GroupStandings from "./_components/GroupStandings";
export default function CompetitionOverview() {
  const t = useTranslations("competitions");
  const competitionId = useFiltersStore(
    (state) => state.globalFilters.generalCompetitionId,
  );
  const competition = COMPETITIONS.find((c) => c.id === competitionId);
  if (!competitionId || !competition) {
    return <p>{t("selectFromMenu")}</p>;
  }
  if (competition.rules.format === "league") {
    return <Standings />;
  }
  if (competition.rules.format === "cup") {
    return <KnockoutBracket />;
  }
  if (competition.rules.format === "mixed") {
    return (
      <>
        <GroupStandings competitionId={competition.id} />
        <KnockoutBracket />
      </>
    );
  }
  return <p>{t("formatUnavailable")}</p>;
}
