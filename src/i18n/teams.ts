import { AppLocale } from "./locale";
import { Team } from "../types/team";

const NATIONAL_TEAM_NAMES: Record<string, Record<AppLocale, string>> = {
  colombia: { "pt-BR": "Colômbia", en: "Colombia" },
  equador: { "pt-BR": "Equador", en: "Ecuador" },
  paraguai: { "pt-BR": "Paraguai", en: "Paraguay" },
  peru: { "pt-BR": "Peru", en: "Peru" },
  uruguai: { "pt-BR": "Uruguai", en: "Uruguay" },
  venezuela: { "pt-BR": "Venezuela", en: "Venezuela" },
  inglaterra: { "pt-BR": "Inglaterra", en: "England" },
  franca: { "pt-BR": "França", en: "France" },
  alemanha: { "pt-BR": "Alemanha", en: "Germany" },
  italia: { "pt-BR": "Itália", en: "Italy" },
  noruega: { "pt-BR": "Noruega", en: "Norway" },
  portugal: { "pt-BR": "Portugal", en: "Portugal" },
  espanha: { "pt-BR": "Espanha", en: "Spain" },
  suecia: { "pt-BR": "Suécia", en: "Sweden" },
  suica: { "pt-BR": "Suíça", en: "Switzerland" },
  belgica: { "pt-BR": "Bélgica", en: "Belgium" },
  holanda: { "pt-BR": "Holanda", en: "Netherlands" },
  marrocos: { "pt-BR": "Marrocos", en: "Morocco" },
  cabo_verde: { "pt-BR": "Cabo Verde", en: "Cape Verde" },
  costa_do_marfim: { "pt-BR": "Costa do Marfim", en: "Ivory Coast" },
  senegal: { "pt-BR": "Senegal", en: "Senegal" },
  japao: { "pt-BR": "Japão", en: "Japan" },
  estados_unidos: { "pt-BR": "Estados Unidos", en: "United States" },
  canada: { "pt-BR": "Canadá", en: "Canada" },
  mexico: { "pt-BR": "México", en: "Mexico" },
  argentina: { "pt-BR": "Argentina", en: "Argentina" },
  bolivia: { "pt-BR": "Bolívia", en: "Bolivia" },
  brasil: { "pt-BR": "Brasil", en: "Brazil" },
  chile: { "pt-BR": "Chile", en: "Chile" },
};

const CLUB_NAMES: Record<string, Record<AppLocale, string>> = {
  arsenal: { "pt-BR": "Arsenal", en: "Arsenal" },
  "fc_bayern_munchen": {
    "pt-BR": "Bayern de Munique",
    en: "Bayern Munich",
  },
  "bayern_munchen": { "pt-BR": "Bayern de Munique", en: "Bayern Munich" },
  "borussia_dortmund": { "pt-BR": "Borussia Dortmund", en: "Borussia Dortmund" },
  "real_madrid": { "pt-BR": "Real Madrid", en: "Real Madrid" },
  barcelona: { "pt-BR": "Barcelona", en: "Barcelona" },
  juventus: { "pt-BR": "Juventus", en: "Juventus" },
};

const NATIONAL_DESCRIPTIONS: Record<string, Record<AppLocale, string>> = {
  inglaterra: {
    "pt-BR": "Quebre a seca de 1966 e traga o segundo título mundial para os ingleses!",
    en: "End the wait since 1966 and bring England its second world title!",
  },
  franca: {
    "pt-BR": "Bicampeã mundial, com um craque pra cada posição... você quer jogar no modo fácil, né?",
    en: "Two-time world champions, with a star in every position. Easy mode, isn't it?",
  },
  alemanha: {
    "pt-BR": "Tetracampeã mundial, em busca do penta",
    en: "Four-time world champions, chasing a fifth title",
  },
  brasil: {
    "pt-BR": "Penta campeão mundial, em busca de mais uma estrela",
    en: "Five-time world champions, chasing another star",
  },
};

const CLUB_DESCRIPTIONS: Record<string, Record<AppLocale, string>> = {
  arsenal: {
    "pt-BR": "Com um futebol vistoso e jovem, o Arsenal busca finalmente conquistar a Europa e colocar seu nome na história do torneio",
    en: "With a stylish, young brand of football, Arsenal is chasing European glory and a place in the history books",
  },
  "real_madrid": {
    "pt-BR": "Você quer jogar no modo fácil, é?",
    en: "Are you looking for easy mode?",
  },
};

function normalizeKey(key: string): string {
  return key
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

export function getTeamTranslationKey(team: Team): string {
  return normalizeKey(team.translationKey || team.name);
}

export function getTeamName(team: Team, locale: AppLocale): string {
  const key = getTeamTranslationKey(team);
  const catalog = team.type === "national" ? NATIONAL_TEAM_NAMES : CLUB_NAMES;
  return catalog[key]?.[locale] ?? team.name;
}

export function getTeamNameByKey(
  teamKey: string,
  fallbackName: string,
  teamType: Team["type"],
  locale: AppLocale,
): string {
  const key = normalizeKey(teamKey);
  const catalog = teamType === "national" ? NATIONAL_TEAM_NAMES : CLUB_NAMES;
  return catalog[key]?.[locale] ?? fallbackName;
}

export function getTeamDescription(team: Team, locale: AppLocale): string {
  const key = getTeamTranslationKey(team);
  const catalog =
    team.type === "national" ? NATIONAL_DESCRIPTIONS : CLUB_DESCRIPTIONS;

  if (catalog[key]?.[locale]) return catalog[key][locale];
  if (locale === "pt-BR") return team.description;

  if (team.type === "national") {
    if (key.includes("sul-americano")) {
      return "Lead a South American nation toward global glory!";
    }
    return "Lead this national team toward glory!";
  }

  if (team.description.includes("Sul-americano") || team.description.includes("sul-americano")) {
    return "Take charge of this powerful South American club!";
  }
  if (team.description.includes("europeu") || team.description.includes("europeia") || team.description.includes("Europe")) {
    return "Take charge of this powerful European club!";
  }
  return "Take charge of this club!";
}
