import { generateEvents } from "../../gameEngine/match/events/generator";
import { presentMatchEvent } from "../../gameEngine/match/events/manager";
import { applyMatchEventEffects } from "../../gameEngine/match/events/effects";
import MatchEngine from "../../gameEngine/match/MatchEngine";
import { getMatchResult } from "../../gameEngine/match/progression";
import { createMatchState } from "../../gameEngine/match/state";

jest.mock("../../gameEngine/match/events/generator", () => ({
  generateEvents: jest.fn(),
}));

jest.mock("../../gameEngine/match/events/manager", () => ({
  presentMatchEvent: jest.fn(),
}));

jest.mock("../../gameEngine/match/events/effects", () => ({
  applyMatchEventEffects: jest.fn(),
}));

jest.mock("../../gameEngine/match/state", () => ({
  createMatchState: jest.fn(),
}));

jest.mock("../../gameEngine/match/progression", () => ({
  getMatchResult: jest.fn(),
}));

describe("MatchEngine", () => {
  let mockHomeTeam: any;
  let mockAwayTeam: any;
  let mockCallbacks: any;
  let mockState: any;
  let playersMap: Record<string, any>;
  let mathRandomSpy: jest.SpyInstance;
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    mathRandomSpy = jest.spyOn(Math, "random").mockReturnValue(0.5);
    mockHomeTeam = { id: "home", name: "Home FC", shield: "shield-home" };
    mockAwayTeam = { id: "away", name: "Away FC", shield: "shield-away" };
    mockCallbacks = {
      onTick: jest.fn(),
      onLog: jest.fn(),
      onHalfTime: jest.fn(),
      onFinish: jest.fn(),
    };
    mockState = {
      statistics: {
        currentMinute: 0,
        possession: { home: 0.5, away: 0.5 },
        goals: { home: 0, away: 0 },
      },
    };
    playersMap = { player1: { id: "player1" } };

    (createMatchState as jest.Mock).mockReturnValue(mockState);
    (generateEvents as jest.Mock).mockReturnValue([]);
  });

  describe("half-time pause", () => {
    it("does not pause at minute 45 when half-time is skipped", () => {
      const engine = createEngine();
      engine.setSkipHalfTime(true);
      engine.start();
      jest.advanceTimersByTime(45 * 150);

      expect(mockState.statistics.currentMinute).toBe(45);
      expect(mockCallbacks.onHalfTime).not.toHaveBeenCalled();
      engine.stop();
    });

    it("pauses at minute 45 and resumes at minute 46", () => {
      (generateEvents as jest.Mock).mockReturnValue([
        {
          minute: 45,
          type: "shot",
          shot: { type: "open_play", result: "goal" },
        },
      ]);
      (presentMatchEvent as jest.Mock).mockReturnValue([]);
      const engine = createEngine();

      engine.start();
      jest.advanceTimersByTime(45 * 150);

      expect(mockState.statistics.currentMinute).toBe(45);
      expect(mockCallbacks.onHalfTime).toHaveBeenCalledTimes(1);
      expect(applyMatchEventEffects).toHaveBeenCalledTimes(1);

      jest.advanceTimersByTime(10 * 150);
      expect(mockState.statistics.currentMinute).toBe(45);

      engine.resumeHalfTime();
      jest.advanceTimersByTime(150);
      expect(mockState.statistics.currentMinute).toBe(46);
      expect(mockCallbacks.onHalfTime).toHaveBeenCalledTimes(1);
      engine.stop();
    });

    it("does not overshoot halftime when the match is accelerated", () => {
      const engine = createEngine();
      engine.accelerate();
      engine.start();
      jest.advanceTimersByTime(9 * 150);

      expect(mockState.statistics.currentMinute).toBe(45);
      expect(mockCallbacks.onHalfTime).toHaveBeenCalledTimes(1);
      engine.stop();
    });

    it("rebuilds second-half events from the updated team tactics", () => {
      (presentMatchEvent as jest.Mock).mockReturnValue([]);
      const firstHalfEvent = { minute: 30, type: "shot" };
      const previousSecondHalfEvent = { minute: 75, type: "shot" };
      const regeneratedFirstHalfEvent = { minute: 10, type: "shot" };
      const updatedSecondHalfEvent = { minute: 60, type: "shot" };
      (generateEvents as jest.Mock)
        .mockReturnValueOnce([firstHalfEvent, previousSecondHalfEvent])
        .mockReturnValueOnce([
          regeneratedFirstHalfEvent,
          updatedSecondHalfEvent,
        ]);
      const engine = createEngine();
      engine.start();
      jest.advanceTimersByTime(45 * 150);

      const updatedHomeTeam = {
        ...mockHomeTeam,
        tactics: { formation: "4-3-3", style: "offensive" },
      };
      engine.updateSecondHalfTactics({
        homeTeam: updatedHomeTeam,
        awayTeam: mockAwayTeam,
        playersMap,
      });

      expect(generateEvents).toHaveBeenLastCalledWith({
        homeTeam: updatedHomeTeam,
        awayTeam: mockAwayTeam,
        possession: mockState.statistics.possession,
        playersMap,
      });

      engine.resumeHalfTime();
      jest.advanceTimersByTime(45 * 150);

      expect(mockCallbacks.onFinish).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(String),
        [firstHalfEvent, updatedSecondHalfEvent],
      );
    });
  });

  const createEngine = () =>
    new MatchEngine(mockHomeTeam, mockAwayTeam, playersMap, mockCallbacks);

  afterEach(() => {
    mathRandomSpy.mockRestore();
    jest.useRealTimers();
  });

  describe("Inicialização", () => {
    it("deve inicializar o estado e gerar eventos com o mapa de jogadores recebido", () => {
      createEngine();
      expect(createMatchState).toHaveBeenCalledWith({
        homeTeam: mockHomeTeam,
        awayTeam: mockAwayTeam,
      });
      expect(generateEvents).toHaveBeenCalledWith({
        homeTeam: mockHomeTeam,
        awayTeam: mockAwayTeam,
        possession: mockState.statistics.possession,
        playersMap,
      });
    });
  });

  describe("start(), stop() e tick() em tempo real", () => {
    it("deve avançar 1 minuto a cada tick (150ms) e chamar onTick", () => {
      const engine = createEngine();
      engine.start();
      jest.advanceTimersByTime(150);
      expect(mockState.statistics.currentMinute).toBe(1);
      expect(mockCallbacks.onTick).toHaveBeenCalledWith(
        expect.objectContaining(mockState),
      );
      engine.stop();
    });

    it("não deve acumular múltiplos intervalos se start() for chamado várias vezes", () => {
      const engine = createEngine();
      engine.start();
      engine.start();
      jest.advanceTimersByTime(150);
      expect(mockState.statistics.currentMinute).toBe(1);
    });

    it("deve processar eventos e chamar onLog se houver eventos no minuto atual", () => {
      const mockEvent = {
        minute: 1,
        type: "shot",
        shot: { type: "open_play", result: "goal" },
      };
      (generateEvents as jest.Mock).mockReturnValue([mockEvent]);
      (presentMatchEvent as jest.Mock).mockReturnValue([
        { message: [{ text: "Gooool!" }] },
      ]);
      const engine = createEngine();
      engine.start();
      jest.advanceTimersByTime(150);
      expect(applyMatchEventEffects).toHaveBeenCalledWith(mockEvent, mockState);
      expect(presentMatchEvent).toHaveBeenCalledWith(mockEvent, {
        homeShield: mockHomeTeam.shield,
        awayShield: mockAwayTeam.shield,
        random: expect.any(Function),
        locale: "pt-BR",
      });
      expect(mockCallbacks.onLog).toHaveBeenCalledWith({
        message: [{ text: "Gooool!" }],
      });
    });
  });

  describe("accelerate()", () => {
    it("deve avançar 5 minutos por tick quando acelerado", () => {
      const engine = createEngine();
      engine.accelerate();
      engine.start();
      jest.advanceTimersByTime(150);
      expect(mockState.statistics.currentMinute).toBe(5);
    });
  });

  describe("finish() (Fim de jogo no minuto 90)", () => {
    it("deve parar o motor e emitir onFinish de VITÓRIA em casa corretamente aos 90 min", () => {
      (getMatchResult as jest.Mock).mockReturnValue("win");
      mockState.statistics.goals = { home: 2, away: 0 };
      const engine = createEngine();
      mockState.statistics.currentMinute = 89;
      engine.start();
      jest.advanceTimersByTime(150);
      expect(mockState.statistics.currentMinute).toBe(90);
      expect(mockCallbacks.onFinish).toHaveBeenCalledWith(
        expect.any(Object),
        "Home FC vence de 2 a 0!",
        [],
      );
    });

    it("deve parar o motor e emitir onFinish de EMPATE corretamente", () => {
      (getMatchResult as jest.Mock).mockReturnValue("draw");
      mockState.statistics.goals = { home: 1, away: 1 };
      const engine = createEngine();
      mockState.statistics.currentMinute = 89;
      engine.start();
      jest.advanceTimersByTime(150);
      expect(mockCallbacks.onFinish).toHaveBeenCalledWith(
        expect.any(Object),
        "Empate, de 1 a 1!",
        [],
      );
    });

    it("deve parar o motor e emitir onFinish de DERROTA corretamente", () => {
      (getMatchResult as jest.Mock).mockReturnValue("defeat");
      const engine = createEngine();
      mockState.statistics.currentMinute = 89;
      engine.start();
      jest.advanceTimersByTime(150);
      expect(mockCallbacks.onFinish).toHaveBeenCalledWith(
        expect.any(Object),
        "Away FC vence fora de casa!",
        [],
      );
    });

    it("emits the final result in English for an English match", () => {
      (getMatchResult as jest.Mock).mockReturnValue("win");
      mockState.statistics.goals = { home: 2, away: 0 };
      const engine = new MatchEngine(
        mockHomeTeam,
        mockAwayTeam,
        playersMap,
        mockCallbacks,
        "match-seed",
        "en",
      );
      mockState.statistics.currentMinute = 89;

      engine.start();
      jest.advanceTimersByTime(150);

      expect(mockCallbacks.onFinish).toHaveBeenCalledWith(
        expect.any(Object),
        "Home FC wins 2–0!",
        [],
      );
    });
  });

  describe("simulateBackground()", () => {
    it("deve simular todos os 90 minutos de forma síncrona sem precisar do intervalo", () => {
      const mockEvent = { minute: 45, type: "free_kick" };
      (generateEvents as jest.Mock).mockReturnValue([mockEvent]);
      mockState.statistics.goals = { home: 3, away: 1 };
      const engine = createEngine();
      const result = engine.simulateBackground();
      expect(mockState.statistics.currentMinute).toBe(90);
      expect(applyMatchEventEffects).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        homeGoals: 3,
        awayGoals: 1,
        events: [mockEvent],
      });
    });
  });
});
