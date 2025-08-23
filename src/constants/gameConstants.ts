// Game-specific constants

export const GAME_CONSTANTS = {
  // Match constants
  MATCH_DURATION: 300, // 5 minutes in seconds
  TURN_DURATION: 30, // 30 seconds per turn
  OPPONENT_TIMEOUT: 145, // 145 seconds before showing "opponent taking too long" message

  // Card constants
  MAX_HAND_SIZE: 7,
  MAX_DECK_SIZE: 21,
  // Tower constants
  TOWER_COUNT: 3,


  // Colors
  COLORS: {
    RED: 'red',
    BLUE: 'blue',
    YELLOW: 'yellow',
    GREEN: 'green',
    PURPLE: 'purple',
    ORANGE: 'orange',
    WHITE: 'white',
    BLACK: 'black'
  },
} as const;

export type Color = typeof GAME_CONSTANTS.COLORS[keyof typeof GAME_CONSTANTS.COLORS]; 