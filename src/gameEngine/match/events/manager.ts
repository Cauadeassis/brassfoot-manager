import {
  EventLog,
  EventTextSegment,
  Foul,
  Intensity,
  IntensityMessages,
  MatchEvent,
  MatchSide,
  Shot,
  ShotMatchEvent,
} from "../../../types/match";
import {
  eventMessages,
  EventMessageDefinition,
  ShotOutcomeMessages,
} from "../../../data/eventMessages";
import { englishEventMessages } from "../../../data/eventMessages.en";
import { AppLocale, defaultLocale } from "../../../i18n/locale";

type MessageContext = Record<string, string>;
type RandomSource = () => number;

interface PresentMatchEventOptions {
  homeShield?: string;
  awayShield?: string;
  random?: RandomSource;
  locale?: AppLocale;
}

function getRandomIntensity(random: RandomSource): Intensity {
  const roll = random();
  if (roll < 0.4) return "low";
  if (roll < 0.75) return "medium";
  return "high";
}

function getRandomTemplate(
  messages: IntensityMessages | string[],
  random: RandomSource,
): string {
  const messagePool = Array.isArray(messages)
    ? messages
    : messages[getRandomIntensity(random)];

  if (messagePool.length === 0) {
    throw new Error("Cannot select a message from an empty message pool.");
  }

  return messagePool[Math.floor(random() * messagePool.length)];
}

function formatMessage(
  template: string,
  context: MessageContext,
): EventTextSegment[] {
  const segments: EventTextSegment[] = [];
  const tokenPattern = /\{([^}]+)\}/g;
  let lastIndex = 0;
  let token: RegExpExecArray | null;

  while ((token = tokenPattern.exec(template)) !== null) {
    if (token.index > lastIndex) {
      segments.push({ text: template.slice(lastIndex, token.index) });
    }

    const replacement = context[token[1]];
    segments.push(
      replacement
        ? { text: replacement, emphasized: true }
        : { text: token[0] },
    );
    lastIndex = tokenPattern.lastIndex;
  }

  if (lastIndex < template.length) {
    segments.push({ text: template.slice(lastIndex) });
  }

  return segments;
}

function createEventLog(
  event: Pick<MatchEvent, "minute" | "shield">,
  definition: EventMessageDefinition,
  context: MessageContext,
  random: RandomSource,
): EventLog {
  return {
    id: crypto.randomUUID(),
    minute: event.minute,
    shield: event.shield || null,
    icon: definition.icon,
    text: formatMessage(
      getRandomTemplate(definition.messages, random),
      context,
    ),
  };
}

function getShotMessageDefinition(
  shot: Shot,
  messages: typeof eventMessages,
): ShotOutcomeMessages {
  switch (shot.type) {
    case "open_play":
      return messages.shot.open_play[shot.result];
    case "corner":
      return messages.shot.corner[shot.result];
    case "free_kick":
      return messages.shot.free_kick[shot.result];
  }
}

function presentShot(
  event: ShotMatchEvent,
  random: RandomSource,
  messages: typeof eventMessages,
): EventLog {
  return createEventLog(
    event,
    getShotMessageDefinition(event.shot, messages),
    {
      shooter: event.shooter.name,
      ...(event.assistant && { assistant: event.assistant.name }),
      ...(event.goalkeeper && { goalkeeper: event.goalkeeper.name }),
    },
    random,
  );
}

function presentFoul(
  event: Extract<MatchEvent, { type: "foul" }>,
  {
    homeShield,
    awayShield,
    random,
    locale,
    messages,
  }: Required<PresentMatchEventOptions> & { messages: typeof eventMessages },
): EventLog[] {
  const { foul } = event;
  const logs = [
    createEventLog(
      event,
      { icon: "⚠️", messages: [messages.foul.awarded[foul.setPiece]] },
      {
        playerCommitted: foul.playerCommitted.name,
        playerSuffered: foul.playerSuffered.name,
      },
      random,
    ),
  ];

  if (foul.card) {
    const side: MatchSide = event.side === "home" ? "away" : "home";
    logs.push(
      createEventLog(
        {
          minute: event.minute,
          shield: (side === "home" ? homeShield : awayShield) ?? event.shield,
        },
        messages.card[foul.card],
        { player: foul.playerCommitted.name },
        random,
      ),
    );
  }

  logs.push(
    createEventLog(
      event,
      {
        icon: getFoulOutcomeIcon(foul),
        messages: [getFoulOutcomeMessage(foul, messages)],
      },
      {
        playerSuffered: foul.playerSuffered.name,
        goalkeeper:
          foul.goalkeeper?.name ?? (locale === "en" ? "goalkeeper" : "goleiro"),
      },
      random,
    ),
  );

  return logs;
}

function getFoulOutcomeMessage(
  foul: Foul,
  messages: typeof eventMessages,
): string {
  return foul.setPiece === "penalty"
    ? messages.foul.outcome.penalty[foul.outcome]
    : messages.foul.outcome.free_kick[foul.outcome];
}

function getFoulOutcomeIcon(foul: Foul): string {
  switch (foul.outcome) {
    case "missed":
      return "❌";
    case "blocked":
      return "🧱";
    case "saved":
      return "🧤";
    case "goal":
      return "⚽";
  }
}

function assertNever(value: never): never {
  throw new Error(`Unsupported match event: ${JSON.stringify(value)}`);
}

export function presentMatchEvent(
  event: MatchEvent,
  options: PresentMatchEventOptions = {},
): EventLog[] {
  const {
    homeShield,
    awayShield,
    random = Math.random,
    locale = defaultLocale,
  } = options;
  const messages = locale === "en" ? englishEventMessages : eventMessages;
  const resolvedOptions = {
    homeShield: homeShield ?? event.shield,
    awayShield: awayShield ?? event.shield,
    random,
    locale,
    messages,
  };

  switch (event.type) {
    case "shot":
      return [presentShot(event, random, messages)];
    case "foul":
      return presentFoul(event, resolvedOptions);
    case "card":
      return [
        createEventLog(
          event,
          messages.card[event.card],
          { player: event.player.name },
          random,
        ),
      ];
    case "substitution":
      return [
        createEventLog(
          event,
          messages.substitution,
          {
            playerOut: event.playerOut.name,
            playerIn: event.playerIn.name,
          },
          random,
        ),
      ];
    default:
      return assertNever(event);
  }
}
