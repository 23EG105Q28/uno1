import { randomUUID } from "crypto";
import type {
  UnoCard,
  CardColor,
  CardType,
  Player,
  GameState,
  GameSettings,
  ServerMessage,
} from "@shared/schema";

interface InternalPlayer {
  id: string;
  name: string;
  hand: UnoCard[];
  isHost: boolean;
  isConnected: boolean;
  isEliminated: boolean;
  calledUno: boolean;
}

interface GameRoom {
  gameId: string;
  phase: "lobby" | "playing" | "finished";
  players: InternalPlayer[];
  currentTurnIndex: number;
  direction: 1 | -1;
  discardPile: UnoCard[];
  drawPile: UnoCard[];
  drawStackTotal: number;
  pendingColor: CardColor | null;
  winner: string | null;
  loser: string | null;
  settings: GameSettings;
  turnTimer: ReturnType<typeof setTimeout> | null;
  turnTimeRemaining: number;
  turnInterval: ReturnType<typeof setInterval> | null;
  lastAction: string | null;
  pendingWildCardId: string | null;
  pendingWildPlayerId: string | null;
}

type BroadcastFn = (gameId: string, msg: ServerMessage, excludeId?: string) => void;
type SendToFn = (playerId: string, msg: ServerMessage) => void;

const games = new Map<string, GameRoom>();
const playerGameMap = new Map<string, string>();

let broadcastFn: BroadcastFn;
let sendToFn: SendToFn;

export function initEngine(broadcast: BroadcastFn, sendTo: SendToFn) {
  broadcastFn = broadcast;
  sendToFn = sendTo;
}

function generateGameId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < 6; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

function createDeck(settings: GameSettings): UnoCard[] {
  const deck: UnoCard[] = [];
  const colors: CardColor[] = ["red", "blue", "green", "yellow"];

  for (const color of colors) {
    deck.push({ id: randomUUID(), color, type: "number", value: 0 });
    for (let n = 1; n <= 9; n++) {
      deck.push({ id: randomUUID(), color, type: "number", value: n });
      deck.push({ id: randomUUID(), color, type: "number", value: n });
    }
    for (let i = 0; i < 2; i++) {
      deck.push({ id: randomUUID(), color, type: "skip" });
      deck.push({ id: randomUUID(), color, type: "reverse" });
      deck.push({ id: randomUUID(), color, type: "+2" });
    }
  }

  for (let i = 0; i < 4; i++) {
    deck.push({ id: randomUUID(), color: "wild", type: "wild" });
    deck.push({ id: randomUUID(), color: "wild", type: "+4" });
  }

  if (settings.enablePlus6) {
    for (let i = 0; i < 4; i++) {
      deck.push({ id: randomUUID(), color: "wild", type: "+6" });
    }
  }
  if (settings.enablePlus10) {
    for (let i = 0; i < 2; i++) {
      deck.push({ id: randomUUID(), color: "wild", type: "+10" });
    }
  }
  if (settings.enableSkipAll) {
    for (const color of colors) {
      deck.push({ id: randomUUID(), color, type: "skip_all" });
    }
  }
  for (let i = 0; i < 4; i++) {
    deck.push({ id: randomUUID(), color: "wild", type: "wild_swap" });
  }
  if (settings.enableTargetedDraw) {
    for (let i = 0; i < 4; i++) {
      deck.push({ id: randomUUID(), color: "wild", type: "wild_targeted_draw" });
    }
  }

  return shuffle(deck);
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function drawCards(game: GameRoom, count: number): UnoCard[] {
  const cards: UnoCard[] = [];
  for (let i = 0; i < count; i++) {
    if (game.drawPile.length === 0) {
      if (game.discardPile.length <= 1) break;
      const top = game.discardPile.pop()!;
      game.drawPile = shuffle(game.discardPile.map(c => ({ ...c, id: randomUUID() })));
      game.discardPile = [top];
    }
    const card = game.drawPile.pop();
    if (card) cards.push(card);
  }
  return cards;
}

function getPublicState(game: GameRoom): GameState {
  const currentPlayer = game.players[game.currentTurnIndex];
  return {
    gameId: game.gameId,
    phase: game.phase,
    players: game.players.map(p => ({
      id: p.id,
      name: p.name,
      cardCount: p.hand.length,
      isHost: p.isHost,
      isConnected: p.isConnected,
      isEliminated: p.isEliminated,
      calledUno: p.calledUno,
    })),
    currentTurn: currentPlayer?.id ?? "",
    direction: game.direction,
    discardPile: [],
    drawStackTotal: game.drawStackTotal,
    topCard: game.discardPile[game.discardPile.length - 1] ?? null,
    pendingColor: game.pendingColor,
    winner: game.winner,
    loser: game.loser,
    turnTimeRemaining: game.turnTimeRemaining,
    settings: game.settings,
    lastAction: game.lastAction,
  };
}

function broadcastState(game: GameRoom) {
  const state = getPublicState(game);
  broadcastFn(game.gameId, { type: "game_state", state });
  const currentPlayer = game.players[game.currentTurnIndex];
  for (const p of game.players) {
    sendToFn(p.id, { type: "hand_update", hand: p.hand });
    if (currentPlayer && p.id === currentPlayer.id && game.phase === "playing") {
      const playable = p.hand
        .filter(card => isValidPlay(game, p, card))
        .map(card => card.id);
      sendToFn(p.id, { type: "playable_cards", cardIds: playable } as any);
    }
  }
}

function isDrawCard(type: CardType): boolean {
  return type === "+2" || type === "+4" || type === "+6" || type === "+10";
}

function getDrawValue(type: CardType): number {
  switch (type) {
    case "+2": return 2;
    case "+4": return 4;
    case "+6": return 6;
    case "+10": return 10;
    default: return 0;
  }
}

function canStackOn(stackType: CardType, cardType: CardType): boolean {
  if (!isDrawCard(stackType) || !isDrawCard(cardType)) return false;
  return true;
}

function isValidPlay(game: GameRoom, player: InternalPlayer, card: UnoCard, chosenColor?: CardColor): boolean {
  const topCard = game.discardPile[game.discardPile.length - 1];
  if (!topCard) return true;

  if (game.drawStackTotal > 0) {
    return isDrawCard(card.type);
  }

  if (card.color === "wild") return true;
  if (card.type === "+4" || card.type === "+6" || card.type === "+10") return true;

  const activeColor = game.pendingColor || topCard.color;

  if (card.color === activeColor) return true;
  if (card.type === "number" && topCard.type === "number" && card.value === topCard.value) return true;
  if (card.type !== "number" && card.type === topCard.type) return true;

  return false;
}

function nextActivePlayerIndex(game: GameRoom, fromIndex: number, skip: number = 1): number {
  const n = game.players.length;
  let idx = fromIndex;
  let skipped = 0;
  while (skipped < skip) {
    idx = (idx + game.direction + n) % n;
    if (!game.players[idx].isEliminated) {
      skipped++;
    }
    if (idx === fromIndex) break;
  }
  return idx;
}

function activePlayers(game: GameRoom): InternalPlayer[] {
  return game.players.filter(p => !p.isEliminated);
}

function clearTurnTimer(game: GameRoom) {
  if (game.turnTimer) clearTimeout(game.turnTimer);
  if (game.turnInterval) clearInterval(game.turnInterval);
  game.turnTimer = null;
  game.turnInterval = null;
}

function startTurnTimer(game: GameRoom) {
  clearTurnTimer(game);
  game.turnTimeRemaining = game.settings.turnTimer;

  game.turnInterval = setInterval(() => {
    game.turnTimeRemaining--;
    if (game.turnTimeRemaining <= 0) {
      clearTurnTimer(game);
      handleTimeout(game);
    }
    if (game.turnTimeRemaining % 3 === 0) {
      broadcastState(game);
    }
  }, 1000);
}

function handleTimeout(game: GameRoom) {
  const player = game.players[game.currentTurnIndex];
  if (!player || player.isEliminated) return;

  if (game.drawStackTotal > 0) {
    const count = game.drawStackTotal;
    const drawn = drawCards(game, count);
    player.hand.push(...drawn);
    game.drawStackTotal = 0;
    broadcastFn(game.gameId, {
      type: "action_log",
      message: `${player.name} timed out and drew ${count} cards from the stack!`,
    });
    if (player.hand.length >= 25) {
      eliminatePlayer(game, player);
      return;
    }
  } else {
    const drawn = drawCards(game, 1);
    player.hand.push(...drawn);
    broadcastFn(game.gameId, {
      type: "action_log",
      message: `${player.name} timed out and drew a card.`,
    });
    if (player.hand.length >= 25) {
      eliminatePlayer(game, player);
      return;
    }
  }

  player.calledUno = false;
  advanceTurn(game);
}

function advanceTurn(game: GameRoom) {
  if (game.phase !== "playing") return;

  const active = activePlayers(game);
  if (active.length <= 1) {
    endGame(game, active[0]?.id ?? null, null);
    return;
  }

  game.currentTurnIndex = nextActivePlayerIndex(game, game.currentTurnIndex);
  broadcastState(game);
  startTurnTimer(game);
}

function eliminatePlayer(game: GameRoom, player: InternalPlayer) {
  player.isEliminated = true;
  game.loser = player.id;
  broadcastFn(game.gameId, {
    type: "action_log",
    message: `${player.name} drew 25+ cards and is ELIMINATED!`,
  });

  const active = activePlayers(game);
  if (active.length <= 1) {
    endGame(game, active[0]?.id ?? null, player.id);
  } else {
    advanceTurn(game);
  }
}

function endGame(game: GameRoom, winnerId: string | null, loserId: string | null) {
  game.phase = "finished";
  game.winner = winnerId;
  game.loser = loserId;
  clearTurnTimer(game);

  const winner = game.players.find(p => p.id === winnerId);
  const loser = game.players.find(p => p.id === loserId);

  for (const p of game.players) {
    updateLeaderboard(p.name, p.id === winnerId, p.isEliminated);
  }

  let reason = winner ? `${winner.name} wins!` : "Game over!";
  if (loser) reason += ` ${loser.name} was eliminated.`;

  broadcastFn(game.gameId, {
    type: "game_over",
    winner: winnerId ?? "",
    loser: loserId,
    reason,
    leaderboard: getLeaderboard(),
  });
  broadcastState(game);
}

function checkWin(game: GameRoom, player: InternalPlayer): boolean {
  if (player.hand.length === 0) {
    endGame(game, player.id, null);
    return true;
  }
  return false;
}

export function createGame(playerId: string, playerName: string): string {
  let gameId = generateGameId();
  while (games.has(gameId)) gameId = generateGameId();

  const player: InternalPlayer = {
    id: playerId,
    name: playerName,
    hand: [],
    isHost: true,
    isConnected: true,
    isEliminated: false,
    calledUno: false,
  };

  const game: GameRoom = {
    gameId,
    phase: "lobby",
    players: [player],
    currentTurnIndex: 0,
    direction: 1,
    discardPile: [],
    drawPile: [],
    drawStackTotal: 0,
    pendingColor: null,
    winner: null,
    loser: null,
    settings: {
      enablePlus6: true,
      enablePlus10: true,
      enableSkipAll: true,
      enableTargetedDraw: true,
      drawCap: 50,
      turnTimer: 15,
    },
    turnTimer: null,
    turnTimeRemaining: 15,
    turnInterval: null,
    lastAction: null,
    pendingWildCardId: null,
    pendingWildPlayerId: null,
  };

  games.set(gameId, game);
  playerGameMap.set(playerId, gameId);
  return gameId;
}

export function getActiveGameCount(): number {
  return games.size;
}

export function hasGame(gameId: string): boolean {
  return games.has(gameId);
}

export function joinGame(playerId: string, gameId: string, playerName: string): string | null {
  const game = games.get(gameId);
  if (!game) {
    console.log(`[joinGame] Game ${gameId} not found. Active games: ${games.size}`);
    return "Game not found. The code may be incorrect or the game may have ended.";
  }
  if (game.phase !== "lobby") return "Game already started";
  if (game.players.length >= 20) return "Game is full";
  if (game.players.some(p => p.name === playerName)) return "Name already taken";

  const player: InternalPlayer = {
    id: playerId,
    name: playerName,
    hand: [],
    isHost: false,
    isConnected: true,
    isEliminated: false,
    calledUno: false,
  };

  game.players.push(player);
  playerGameMap.set(playerId, gameId);
  broadcastState(game);
  broadcastFn(gameId, {
    type: "action_log",
    message: `${playerName} joined the game`,
  });
  return null;
}

export function startGame(playerId: string): string | null {
  const gameId = playerGameMap.get(playerId);
  if (!gameId) return "Not in a game";
  const game = games.get(gameId);
  if (!game) return "Game not found";

  const player = game.players.find(p => p.id === playerId);
  if (!player?.isHost) return "Only host can start";
  if (game.players.length < 2) return "Need at least 2 players";
  if (game.phase !== "lobby") return "Game already started";

  game.drawPile = createDeck(game.settings);
  game.phase = "playing";

  for (const p of game.players) {
    p.hand = drawCards(game, 7);
  }

  let firstCard = game.drawPile.pop()!;
  while (firstCard.color === "wild" || isDrawCard(firstCard.type)) {
    game.drawPile.unshift(firstCard);
    game.drawPile = shuffle(game.drawPile);
    firstCard = game.drawPile.pop()!;
  }
  game.discardPile = [firstCard];
  game.pendingColor = null;

  game.currentTurnIndex = 0;

  if (firstCard.type === "skip") {
    game.currentTurnIndex = nextActivePlayerIndex(game, 0);
  } else if (firstCard.type === "reverse") {
    game.direction = -1;
  }

  broadcastFn(gameId, {
    type: "action_log",
    message: "Game started! Show no mercy!",
  });
  broadcastState(game);
  startTurnTimer(game);
  return null;
}

export function playCard(
  playerId: string,
  cardId: string,
  chosenColor?: CardColor,
  targetPlayerId?: string
): string | null {
  const gameId = playerGameMap.get(playerId);
  if (!gameId) return "Not in a game";
  const game = games.get(gameId);
  if (!game || game.phase !== "playing") return "Game not active";

  const player = game.players[game.currentTurnIndex];
  if (!player || player.id !== playerId) return "Not your turn";

  const cardIndex = player.hand.findIndex(c => c.id === cardId);
  if (cardIndex === -1) return "Card not in hand";

  const card = player.hand[cardIndex];

  if (!isValidPlay(game, player, card, chosenColor)) {
    return "Invalid play";
  }

  const needsColor = card.color === "wild";
  const needsTarget = card.type === "wild_swap" || card.type === "wild_targeted_draw";

  if (needsColor && !chosenColor) {
    sendToFn(playerId, { type: "color_prompt" });
    return null;
  }

  if (needsTarget && !targetPlayerId) {
    if (needsColor && chosenColor) {
      game.pendingWildCardId = card.id;
      game.pendingWildPlayerId = playerId;
    }
    sendToFn(playerId, {
      type: card.type === "wild_swap" ? "swap_prompt" : "target_prompt",
      ...(card.type !== "wild_swap" ? { reason: "target" } : {}),
    } as any);
    return null;
  }

  player.hand.splice(cardIndex, 1);

  if (needsColor && chosenColor) {
    game.pendingColor = chosenColor;
  } else {
    game.pendingColor = null;
  }

  game.discardPile.push(card);

  clearTurnTimer(game);

  let actionMsg = `${player.name} played ${getCardName(card)}`;
  if (game.pendingColor && card.color === "wild") {
    actionMsg += ` (chose ${game.pendingColor})`;
  }

  if (isDrawCard(card.type)) {
    game.drawStackTotal += getDrawValue(card.type);
    actionMsg += ` [Stack: ${game.drawStackTotal}]`;
    broadcastFn(gameId, { type: "draw_stack_warning", total: game.drawStackTotal });
  }

  broadcastFn(gameId, { type: "action_log", message: actionMsg });

  if (player.hand.length === 1 && !player.calledUno) {
    broadcastFn(gameId, {
      type: "uno_alert",
      playerId: player.id,
      playerName: player.name,
    });
  }

  if (checkWin(game, player)) return null;

  applyCardEffect(game, card, player, targetPlayerId);
  return null;
}

function applyCardEffect(game: GameRoom, card: UnoCard, player: InternalPlayer, targetPlayerId?: string) {
  const playerCount = activePlayers(game).length;

  switch (card.type) {
    case "number":
      advanceTurn(game);
      break;

    case "skip":
      if (playerCount === 2) {
        broadcastState(game);
        startTurnTimer(game);
      } else {
        game.currentTurnIndex = nextActivePlayerIndex(game, game.currentTurnIndex, 2);
        broadcastState(game);
        startTurnTimer(game);
      }
      break;

    case "reverse":
      game.direction = game.direction === 1 ? -1 : 1;
      if (playerCount === 2) {
        broadcastState(game);
        startTurnTimer(game);
      } else {
        advanceTurn(game);
      }
      break;

    case "+2":
    case "+4":
    case "+6":
    case "+10":
      advanceTurn(game);
      break;

    case "skip_all":
      broadcastState(game);
      startTurnTimer(game);
      break;

    case "wild":
      advanceTurn(game);
      break;

    case "wild_swap":
      if (targetPlayerId) {
        const target = game.players.find(p => p.id === targetPlayerId);
        if (target && !target.isEliminated) {
          const tempHand = player.hand;
          player.hand = target.hand;
          target.hand = tempHand;
          broadcastFn(game.gameId, {
            type: "action_log",
            message: `${player.name} swapped hands with ${target.name}!`,
          });
          if (target.hand.length >= 25) {
            eliminatePlayer(game, target);
            return;
          }
          if (player.hand.length >= 25) {
            eliminatePlayer(game, player);
            return;
          }
        }
      }
      advanceTurn(game);
      break;

    case "wild_targeted_draw":
      if (targetPlayerId) {
        const target = game.players.find(p => p.id === targetPlayerId);
        if (target && !target.isEliminated) {
          const drawn = drawCards(game, 5);
          target.hand.push(...drawn);
          broadcastFn(game.gameId, {
            type: "action_log",
            message: `${target.name} was targeted and drew 5 cards!`,
          });
          if (target.hand.length >= 25) {
            eliminatePlayer(game, target);
            return;
          }
        }
      }
      advanceTurn(game);
      break;
  }
}

export function playerDrawCard(playerId: string): string | null {
  const gameId = playerGameMap.get(playerId);
  if (!gameId) return "Not in a game";
  const game = games.get(gameId);
  if (!game || game.phase !== "playing") return "Game not active";

  const player = game.players[game.currentTurnIndex];
  if (!player || player.id !== playerId) return "Not your turn";

  clearTurnTimer(game);

  if (game.drawStackTotal > 0) {
    const count = game.drawStackTotal;
    const drawn = drawCards(game, count);
    player.hand.push(...drawn);
    game.drawStackTotal = 0;
    broadcastFn(gameId, {
      type: "action_log",
      message: `${player.name} drew ${count} cards from the stack!`,
    });

    if (player.hand.length >= 25) {
      eliminatePlayer(game, player);
      return null;
    }
  } else {
    const drawn = drawCards(game, 1);
    player.hand.push(...drawn);
    broadcastFn(gameId, {
      type: "action_log",
      message: `${player.name} drew a card.`,
    });
    if (player.hand.length >= 25) {
      eliminatePlayer(game, player);
      return null;
    }
  }

  player.calledUno = false;
  advanceTurn(game);
  return null;
}

export function callUno(playerId: string): string | null {
  const gameId = playerGameMap.get(playerId);
  if (!gameId) return "Not in a game";
  const game = games.get(gameId);
  if (!game || game.phase !== "playing") return "Game not active";

  const player = game.players.find(p => p.id === playerId);
  if (!player) return "Player not found";

  if (player.hand.length <= 2) {
    player.calledUno = true;
    broadcastFn(gameId, {
      type: "action_log",
      message: `${player.name} called UNO!`,
    });
    broadcastFn(gameId, {
      type: "uno_alert",
      playerId: player.id,
      playerName: player.name,
    });
    broadcastState(game);
  }
  return null;
}

export function catchUno(playerId: string, targetPlayerId: string): string | null {
  const gameId = playerGameMap.get(playerId);
  if (!gameId) return "Not in a game";
  const game = games.get(gameId);
  if (!game || game.phase !== "playing") return "Game not active";

  const target = game.players.find(p => p.id === targetPlayerId);
  if (!target) return "Target not found";

  if (target.hand.length === 1 && !target.calledUno) {
    const drawn = drawCards(game, 5);
    target.hand.push(...drawn);
    target.calledUno = false;
    broadcastFn(gameId, {
      type: "action_log",
      message: `${target.name} was caught without calling UNO! Drew 5 cards!`,
    });
    if (target.hand.length >= 25) {
      eliminatePlayer(game, target);
      return null;
    }
    broadcastState(game);
  }
  return null;
}

export function updateSettings(playerId: string, settings: Partial<GameSettings>): string | null {
  const gameId = playerGameMap.get(playerId);
  if (!gameId) return "Not in a game";
  const game = games.get(gameId);
  if (!game) return "Game not found";

  const player = game.players.find(p => p.id === playerId);
  if (!player?.isHost) return "Only host can change settings";
  if (game.phase !== "lobby") return "Can only change settings in lobby";

  Object.assign(game.settings, settings);
  broadcastState(game);
  return null;
}

export function leaveGame(playerId: string): { gameId: string } | null {
  const gameId = playerGameMap.get(playerId);
  if (!gameId) return null;
  const game = games.get(gameId);
  if (!game) return null;

  const player = game.players.find(p => p.id === playerId);
  if (!player) return null;

  const playerName = player.name;

  if (game.phase === "lobby") {
    game.players = game.players.filter(p => p.id !== playerId);
    if (game.players.length === 0) {
      clearTurnTimer(game);
      games.delete(gameId);
      playerGameMap.delete(playerId);
      return { gameId };
    }
    if (player.isHost && game.players.length > 0) {
      game.players[0].isHost = true;
    }
  } else if (game.phase === "playing") {
    player.isEliminated = true;
    player.isConnected = false;
    player.hand = [];

    if (game.players[game.currentTurnIndex]?.id === playerId) {
      advanceTurn(game);
    }

    const activePlayers = game.players.filter(p => !p.isEliminated);
    if (activePlayers.length === 1) {
      game.phase = "finished";
      game.winner = activePlayers[0].id;
      clearTurnTimer(game);
      for (const p of game.players) {
        updateLeaderboard(p.name, p.id === activePlayers[0].id, p.isEliminated);
      }
      broadcastFn(gameId, {
        type: "game_over",
        winner: activePlayers[0].id,
        loser: playerId,
        reason: `${activePlayers[0].name} wins! ${playerName} left the game.`,
        leaderboard: getLeaderboard(),
      });
    }

    broadcastFn(gameId, {
      type: "action_log",
      message: `${playerName} left the game`,
    });
  }

  playerGameMap.delete(playerId);
  broadcastState(game);
  return { gameId };
}

export function handleDisconnect(playerId: string) {
  const gameId = playerGameMap.get(playerId);
  if (!gameId) return;
  const game = games.get(gameId);
  if (!game) return;

  const player = game.players.find(p => p.id === playerId);
  if (!player) return;

  player.isConnected = false;

  if (game.phase === "lobby") {
    game.players = game.players.filter(p => p.id !== playerId);
    if (game.players.length === 0) {
      clearTurnTimer(game);
      games.delete(gameId);
      playerGameMap.delete(playerId);
      return;
    }
    if (player.isHost && game.players.length > 0) {
      game.players[0].isHost = true;
    }
  } else if (game.phase === "playing") {
    if (game.players[game.currentTurnIndex]?.id === playerId) {
      handleTimeout(game);
    }
  }

  playerGameMap.delete(playerId);
  broadcastState(game);
}

export function getGameForPlayer(playerId: string): GameRoom | undefined {
  const gameId = playerGameMap.get(playerId);
  if (!gameId) return undefined;
  return games.get(gameId);
}

export function getGameById(gameId: string): GameRoom | undefined {
  return games.get(gameId);
}

const leaderboard = new Map<string, { wins: number; gamesPlayed: number; eliminations: number }>();

export function updateLeaderboard(playerName: string, won: boolean, eliminated: boolean) {
  const entry = leaderboard.get(playerName) || { wins: 0, gamesPlayed: 0, eliminations: 0 };
  entry.gamesPlayed++;
  if (won) entry.wins++;
  if (eliminated) entry.eliminations++;
  leaderboard.set(playerName, entry);
}

export function getLeaderboard() {
  return Array.from(leaderboard.entries())
    .map(([playerName, stats]) => ({ playerName, ...stats }))
    .sort((a, b) => b.wins - a.wins || b.gamesPlayed - a.gamesPlayed)
    .slice(0, 20);
}

export function getPlayableCardIds(playerId: string): string[] {
  const gameId = playerGameMap.get(playerId);
  if (!gameId) return [];
  const game = games.get(gameId);
  if (!game || game.phase !== "playing") return [];
  
  const player = game.players[game.currentTurnIndex];
  if (!player || player.id !== playerId) return [];
  
  return player.hand
    .filter(card => isValidPlay(game, player, card))
    .map(card => card.id);
}

function getCardName(card: UnoCard): string {
  const colorName = card.color === "wild" ? "Wild" : card.color.charAt(0).toUpperCase() + card.color.slice(1);
  switch (card.type) {
    case "number": return `${colorName} ${card.value}`;
    case "skip": return `${colorName} Skip`;
    case "reverse": return `${colorName} Reverse`;
    case "+2": return `${colorName} +2`;
    case "+4": return "Wild +4";
    case "+6": return "Wild +6";
    case "+10": return "Wild +10";
    case "skip_all": return `${colorName} Skip All`;
    case "wild": return "Wild";
    case "wild_swap": return "Wild Swap Hands";
    case "wild_targeted_draw": return "Wild Targeted Draw";
    default: return "Unknown";
  }
}
