// WebSocket configuration for STOMP/SockJS connection
import { getBaseURL } from '../services/api';
import { getItem } from '../utils/secureStore';

export const WEBSOCKET_CONFIG = {
  // Use the same endpoint as the web client
  endpoint: '/ws',
  reconnectAttempts: 5,
  reconnectDelay: 5000, // Match web client's 5 second delay
  heartbeatInterval: 4000, // Match web client's heartbeat settings
  heartbeatOutgoing: 4000,
};

// Get the full WebSocket URL for SockJS connection
export const getWebSocketUrl = (): string => {
  const baseUrl = getBaseURL();
  return `${baseUrl}${WEBSOCKET_CONFIG.endpoint}`;
};

// STOMP destination endpoints (matching web client)
export const STOMP_DESTINATIONS = {
  // Subscribe destinations
  MATCH_UPDATES: (matchId: string) => `/user/queue/match/${matchId}`,
  MATCH_MESSAGES: (matchId: string) => `/topic/match/${matchId}/messages`,
  
  // Publish destinations
  FETCH_MATCH: (matchId: string) => `/app/match/${matchId}/fetch`,
} as const;

// Message types for game communication
export const GAME_MESSAGE_TYPES = {
  MATCH_UPDATE: 'match_update',
  MATCH_MESSAGES: 'match_messages',
  FETCH_MATCH: 'fetch_match',
  CARD_PLAYED: 'card_played',
  TURN_ENDED: 'turn_ended',
  ERROR: 'error',
} as const; 