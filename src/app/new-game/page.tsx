"use client";
import { useMemo, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import useUIStore from "../../stores/useUIStore";
import NATIONALITIES_DATA, { Nationality } from "../../data/nationalities";
import useGameStore from "../../stores/useGameStore";
import { initializeCareer } from "../../gameEngine/initializeCareer";
import { Team } from "../../types/team";
import TeamCard from "../components";
import styles from "./selector.module.css";
import TEAMS from "../../data/teams";
import {
  FiltersContainer,
  FormButton,
  FormInput,
  FormSelect,
} from "../../filters/components";
import {
  getNationalityOptions,
  regionOptions,
} from "../../filters/selectOptions";
import { Region } from "../../types/competition";
import useFiltersStore from "../../stores/useFilterStore";
import { grantGameSession } from "../../gameSession";
import { generateTeam } from "../../gameEngine/team";
import {
  getNationalRosterPreference,
  NationalRosterPreference,
  setNationalRosterPreference,
} from "../../stores/nationalRosterPreference";
import { populateNationalTeams } from "../../gameEngine/nationalTeams";
import { toast } from "../../stores/useToastStore";
export default function NewGame() {
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingNationalTeam, setPendingNationalTeam] = useState<Team | null>(
    null,
  );
  const rosterChoiceDialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("newGame");
  const openModal = useUIStore((state) => state.openCardModal);
  const modality = useGameStore((state) => state.modality);
  const loadState = useGameStore((state) => state.loadState);
  const setModality = useGameStore((state) => state.setModality);
  const handleToggleModality = useCallback(() => {
    setModality({
      modality: modality === "masculine" ? "feminine" : "masculine",
    });
  }, [modality, setModality]);

  const teams = useMemo(() => {
    return Object.values(TEAMS).reduce(
      (acc, rawTeam) => {
        const team = generateTeam({ baseData: rawTeam, modality });
        acc[team.id] = team;
        return acc;
      },
      {} as Record<string, Team>,
    );
  }, [modality]);
  const { teamType, region, nationality, division } = useFiltersStore(
    (state) => state.startGamePage,
  );
  const setFilter = useFiltersStore((state) => state.setFilter);
  useEffect(() => {
    const dialog = rosterChoiceDialogRef.current;
    if (!dialog) return;
    if (pendingNationalTeam && !dialog.open) dialog.showModal();
    if (!pendingNationalTeam && dialog.open) dialog.close();
  }, [pendingNationalTeam]);
  const handleChangeTeamType = () => {
    const nextType = teamType === "club" ? "national" : "club";
    setFilter("startGamePage", "teamType", nextType);
    setFilter("startGamePage", "nationality", "all");
    if (nextType === "national") setFilter("startGamePage", "division", "A");
  };

  const handleChangeDivision = () => {
    const nextDivision = division === "A" ? "B" : "A";
    setFilter("startGamePage", "division", nextDivision);
  };

  const handleChangeRegion = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const newRegion = event.target.value as "all" | Region;
    setFilter("startGamePage", "region", newRegion);
    setFilter("startGamePage", "nationality", "all");
  };

  const filteredTeams = useMemo(() => {
    return Object.values(teams)
      .sort((a, b) => b.overall - a.overall)
      .filter((team) => {
        if (team.type !== teamType) return false;
        if (teamType === "club" && team.division !== division) return false;
        if (
          !team.name
            .toLocaleLowerCase()
            .includes(searchQuery.toLocaleLowerCase())
        ) {
          return false;
        }
        if (nationality !== "all") {
          if (team.nationality !== nationality) return false;
        } else if (region !== "all") {
          const teamRegion =
            NATIONALITIES_DATA[team.nationality as Nationality]?.region;
          if (teamRegion !== region) return false;
        }

        return true;
      });
  }, [teams, teamType, division, region, nationality, searchQuery]);
  const startGame = useCallback(
    async (chosenTeam: Team, rosterPreference: NationalRosterPreference) => {
      if (!modality) return;
      const state = await initializeCareer({
        teams,
        userTeamId: chosenTeam.id,
        modality,
        nationalRosterPreference: rosterPreference,
      });
      loadState({ state });
    },
    [modality, teams, loadState],
  );

  const startCareer = useCallback(
    async (chosenTeam: Team, preference: NationalRosterPreference) => {
      try {
        await startGame(chosenTeam, preference);
        if (chosenTeam.type === "national") {
          setNationalRosterPreference(preference);
        }
        grantGameSession();
        router.push(
          chosenTeam.type === "national" && preference === "manual"
            ? "/convocation"
            : "/dashboard",
        );
      } catch (error) {
        console.error("Failed to initialize career", error);
        toast({ messageKey: "careerStartError", type: "error" });
      }
    },
    [router, startGame],
  );

  const handleTeamClick = useCallback(
    (chosenTeam: Team) => {
      openModal([
        {
          name: chosenTeam.name,
          shield: chosenTeam.shield,
          description: chosenTeam.description,
          trophies: chosenTeam.trophies,
          onConfirm: () => {
            const preference = getNationalRosterPreference();
            if (chosenTeam.type === "national" && !preference) {
              setPendingNationalTeam(chosenTeam);
              return;
            }
            void startCareer(chosenTeam, preference ?? "automatic");
          },
          canCancel: true,
        },
      ]);
    },
    [openModal, startCareer],
  );

  if (!modality) return null;

  return (
    <section className={`${styles.selectContainer} ${styles.teamSelector}`}>
      <header>
        <h1>
          BRASFOOT <strong>MANAGER</strong>
        </h1>
        <p>{t("description")}</p>
        <button
          className={styles.modalitySwitcher}
          onClick={handleToggleModality}
        >
          {t(modality)}
        </button>
      </header>

      <FiltersContainer ariaLabel={t("filtersLabel")}>
        <FormInput
          aria-label={t("searchTeamLabel")}
          placeholder={t("searchTeam")}
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
        />

        <FormButton isActive={true} onClick={handleChangeTeamType}>
          {teamType === "club" ? t("clubs") : t("nationalTeams")}
        </FormButton>

        <FormSelect
          value={region}
          options={regionOptions}
          onChange={handleChangeRegion}
        />

        {teamType === "club" && (
          <>
            <FormSelect
              value={nationality}
              options={getNationalityOptions({ region, locale })}
              onChange={(event) => {
                const newNationality = event.target.value as
                  "all" | Nationality;
                setFilter("startGamePage", "nationality", newNationality);
              }}
            />
            <FormButton isActive={true} onClick={handleChangeDivision}>
              {t("division", { division })}
            </FormButton>
          </>
        )}
      </FiltersContainer>
      {pendingNationalTeam && (
        <dialog
          ref={rosterChoiceDialogRef}
          className={styles.rosterChoice}
          aria-modal="true"
          onCancel={(event) => {
            event.preventDefault();
            setPendingNationalTeam(null);
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setPendingNationalTeam(null);
            }
          }}
        >
          <h2>{t("rosterChoiceTitle")}</h2>
          <p>
            {t("rosterChoiceDescription", { team: pendingNationalTeam.name })}
          </p>
          <div className={styles.rosterChoiceActions}>
            <button
              type="button"
              className="outline-button"
              onClick={() => setPendingNationalTeam(null)}
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              className="outline-button"
              onClick={() => {
                const team = pendingNationalTeam;
                setPendingNationalTeam(null);
                void startCareer(team, "manual");
              }}
            >
              {t("rosterChoiceManual")}
            </button>
            <button
              type="button"
              className="green-button"
              onClick={() => {
                const team = pendingNationalTeam;
                setPendingNationalTeam(null);
                void startCareer(team, "automatic");
              }}
            >
              {t("rosterChoiceAutomatic")}
            </button>
          </div>
        </dialog>
      )}
      <div className={styles.grid}>
        {filteredTeams.map((team) => (
          <TeamCard key={team.id} team={team} onClick={handleTeamClick} />
        ))}
        {filteredTeams.length === 0 && (
          <div className={styles.messageContainer}>
            <p>{t("noTeams")}</p>
          </div>
        )}
      </div>
    </section>
  );
}
