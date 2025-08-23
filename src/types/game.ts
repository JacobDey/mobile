// mobile/src/types/game.ts
// Enums
export enum MatchStatus {
  WAITING = 'WAITING',
  PLAYING = 'PLAYING', 
  PLAYER1_WIN = 'PLAYER1_WIN',
  PLAYER2_WIN = 'PLAYER2_WIN',
  DRAW = 'DRAW'
}

export enum GamePhase {
  BEGIN = 'BEGIN',
  MAIN = 'MAIN',
  END = 'END',
  FINISH = 'FINISH'
}

// Match type union
export type MatchType = 'HUMAN_VS_HUMAN' | 'HUMAN_VS_AI';

// Core interfaces
export interface CardDTO {
  id: string;          // Original card ID (from database)
  uid: string;         // Unique instance ID for this card copy
  name: string;
  abilityText: string;
  colour: Colour;
  power: number;
  tier: number;
  abilities: CardAbility[];
  
  // Original card details for tracking original stats
  originalPower?: number;
  originalColor?: string;
  originalAbilityText?: string;
  originalName?: string;
}

export interface CardAbility {
  abilityType: string;
  params: Record<string, any>;
}

export interface Colour {
  name: string;
  isBaseColour: boolean;
  baseColours: string[];
}

export interface Tower {
  id: number;
  player1Slots: (CardDTO | null)[];
  player2Slots: (CardDTO | null)[];
}

export interface GameEvent {
  eventType: string;
  sourceCard?: CardDTO;
  towerId?: number;
  player?: string;
  match?: MatchDTO;
  context?: Record<string, any>;
}

export interface MatchDTO {
  id: string;
  turn: number;
  currentTurnPlayer: string;
  status: MatchStatus;
  currentPhase: GamePhase;
  cardPlayedThisTurn: number;
  towers: Tower[];
  player1: string;
  player2: string;
  matchType: MatchType;
  playerScore: number;
  playerHand: CardDTO[];
  playerDeckSize: number;
  playerDiscard: CardDTO[];
  opponentScore: number;
  opponentHandNumber: number;
  opponentDeckNumber: number;
  opponentDiscard: CardDTO[];
}
