import {
  CardColor,
  IntensityMessages,
  ShotResultMap,
  ShotType,
} from "../types/match";

export interface EventMessageDefinition {
  icon: string;
  messages: IntensityMessages | string[];
}

export interface ShotOutcomeMessages {
  icon: string;
  messages: IntensityMessages;
}

export type ShotMessageCatalog = {
  [K in ShotType]: Record<ShotResultMap[K], ShotOutcomeMessages>;
};

const openPlayShotMessages = {
  goal: {
    icon: "⚽",
    messages: {
      low: [
        "{shooter} empurra a bola para dentro do gol.",
        "{shooter} faz um gol mais feio do que bater em mãe.",
        "{shooter} marca por causa de frango do {goalkeeper}",
      ],
      medium: [
        "{shooter} acerta um gol no canto esquerdo do {goalkeeper}!",
        "{shooter} finaliza colocado e faz o gol!",
        "Boa jogada e {shooter} balança as redes!",
      ],
      high: [
        "{shooter}! {shooter}! QUE GOLAÇO!",
        "{shooter} de bicicleta, minha nossa! GOOOOOOOOOOOOOOL!",
        "QUE GOLAAAAAAÇO DE {shooter}!",
      ],
    },
  },
  defended: {
    icon: "🧤",
    messages: {
      low: [
        "Chute fraco de {shooter}. {goalkeeper} encaixa a bola sem dificuldade.",
      ],
      medium: [
        "{shooter} bate pro gol, mas {goalkeeper} segura firme no centro.",
        "Boa tentativa de {shooter}, mas {goalkeeper} faz a defesa sem dar rebote.",
      ],
      high: [
        "Bomba de {shooter} e {goalkeeper} demonstra extrema segurança ao encaixar!",
      ],
    },
  },
  corner: {
    icon: "🧤",
    messages: {
      low: ["{shooter} chuta cruzado e {goalkeeper} manda para escanteio."],
      medium: [
        "{goalkeeper} espalma chute de {shooter} para a linha de fundo.",
        "Defesa de {goalkeeper} após chute de {shooter}. É escanteio!",
      ],
      high: [
        "DEFESAÇA! {goalkeeper} salva chute de {shooter} com a ponta dos dedos! Escanteio!",
        "{shooter} obriga {goalkeeper} a voar na bola! Escanteio!",
      ],
    },
  },
  missed: {
    icon: "❌",
    messages: {
      low: [
        "{shooter} pega mal na bola e manda longe.",
        "{shooter} isola a finalização.",
      ],
      medium: [
        "{shooter} tenta o chute, mas a bola vai para fora.",
        "Finalização perigosa de {shooter}, passou raspando a trave!",
      ],
      high: [
        "INACREDITÁVEL! {shooter} perde um gol de frente pro {goalkeeper}!",
      ],
    },
  },
} satisfies Record<ShotResultMap["open_play"], ShotOutcomeMessages>;

const cornerShotMessages = {
  goal: {
    icon: "⚽",
    messages: {
      low: ["{assistant} na cobrança... {shooter} cabeceia a bola pro gol!"],
      medium: [
        "{assistant} na cobrança... {shooter}, de cabeça!",
        "{assistant} na cobrança... {shooter} enterra a bola no fundo da rede! Golaço!",
      ],
      high: [
        "{assistant} na cobrança... {shooter} de voleio! Que puta chute!",
        "{assistant} na cobrança... {shooter} de bicicleta, minha nossa! GOOOOOOOOOOOOOOOOOL!",
      ],
    },
  },
  defended: {
    icon: "🧤",
    messages: {
      low: [
        "{assistant} na cobrança... Cabeceio fraco de {shooter}. {goalkeeper} segura.",
      ],
      medium: [
        "{assistant} na cobrança... A bola vai na cabeça de {shooter}, mas {goalkeeper} defende!",
        "{assistant} na cobrança... {shooter} cabeceia, mas {goalkeeper} salva!",
      ],
      high: [
        "{assistant} na cobrança... QUE DEFESA! {shooter} cabeceia mas {goalkeeper} encaixa!",
      ],
    },
  },
  missed: {
    icon: "❌",
    messages: {
      low: [
        "{assistant} faz uma cobrança horrorosa e manda nas mãos do {goalkeeper}.",
      ],
      medium: [
        "{assistant} na cobrança... {shooter} erra o cabeceio e manda pra fora!",
      ],
      high: [
        "{assistant} na cobrança... {shooter} desperdiça e cabeceia pra fora!",
      ],
    },
  },
} satisfies Record<ShotResultMap["corner"], ShotOutcomeMessages>;

const freeKickShotMessages = {
  goal: openPlayShotMessages.goal,
  defended: openPlayShotMessages.defended,
  missed: openPlayShotMessages.missed,
  blocked: {
    icon: "🧱",
    messages: {
      low: ["A barreira bloqueia o chute de {shooter}."],
      medium: ["{shooter} bate a falta, mas a bola para na barreira."],
      high: ["A barreira se joga na frente do chute forte de {shooter}!"],
    },
  },
} satisfies Record<ShotResultMap["free_kick"], ShotOutcomeMessages>;

const shotEventMessages: ShotMessageCatalog = {
  open_play: openPlayShotMessages,
  corner: cornerShotMessages,
  free_kick: freeKickShotMessages,
};

const foulEventMessages = {
  awarded: {
    penalty: "{playerCommitted} faz falta em {playerSuffered}. Pênalti!",
    free_kick: "{playerCommitted} faz falta em {playerSuffered}. Tiro livre!",
  },
  outcome: {
    penalty: {
      missed: "{playerSuffered} erra o pênalti.",
      saved: "{goalkeeper} defende o pênalti de {playerSuffered}.",
      goal: "{playerSuffered} converte o pênalti em gol!",
    },
    free_kick: {
      missed: "{playerSuffered} erra totalmente o tiro livre.",
      blocked: "O tiro livre de {playerSuffered} bate na barreira.",
      saved: "{goalkeeper} defende o tiro livre de {playerSuffered}.",
      goal: "{playerSuffered} marca de tiro livre!",
    },
  },
};

const cardEventMessages: Record<CardColor, EventMessageDefinition> = {
  yellow: {
    icon: "🟨",
    messages: {
      low: [
        "Juíz ladrão! {player} recebe amarelo por nada.",
        "{player} protesta demais e leva o amarelo.",
      ],
      medium: ["O juiz não gosta da atitude e dá amarelo para {player}."],
      high: ["Que entrada violenta de {player}! Sorte que foi só amarelo."],
    },
  },
  red: {
    icon: "🟥",
    messages: {
      low: ["{player} está fora da partida.", "Vermelho direto para {player}."],
      medium: [
        "{player} xinga o juíz e é expulso!",
        "{player} faz entrada dura e toma vermelho!",
      ],
      high: [
        "{player} perdeu a cabeça completamente. Expulso!",
        "Que absurdo de {player}! Quase quebrou a perna do adversário!",
      ],
    },
  },
};

const substitutionEventMessages: EventMessageDefinition = {
  icon: "🔄",
  messages: [
    "Substituição: {playerOut} sai e {playerIn} entra.",
    "O treinador tira {playerOut} e coloca {playerIn} em campo.",
    "{playerOut} deixa o jogo; {playerIn} entra para mudar a partida.",
  ],
};

export const eventMessages = {
  shot: shotEventMessages,
  foul: foulEventMessages,
  card: cardEventMessages,
  substitution: substitutionEventMessages,
};
