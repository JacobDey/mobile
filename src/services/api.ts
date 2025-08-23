import axios from 'axios';
import { MatchType } from '../types/game';
import { deleteItem, getItem } from '../utils/secureStore';

const BASE_URL = "https://www.mobilecardgame.win/";
if (!BASE_URL) {
  // Avoid throwing at startup; warn instead. Requests will fail (and be caught) until set.
  console.warn('EXPO_PUBLIC_API_BASE_URL is not set. API requests will fail.');
}

export const apiClient = axios.create({
  // Let it be undefined if not set; callers should handle failures gracefully.
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor for authentication
apiClient.interceptors.request.use(
  async (config) => {
    const token = await getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Handle token expiration
      await deleteItem('auth_token');
      // Navigate to login
    }
    return Promise.reject(error);
  }
);

// Authentication functions that AuthContext expects
export const login = async (username: string, password: string) => {
  const response = await apiClient.post('/users/login', { username, password });
  return response;
};

export const register = async (username: string, password: string, email?: string) => {
  const response = await apiClient.post('/users/register', { username, password, email });
  return response;
};

// System utility endpoints (not game-specific)
export const systemAPI = {
  // Health check - public endpoint for monitoring service status
  healthCheck: () => apiClient.get('/health'),
  
  // Admin test - requires admin authentication  
  adminTest: () => apiClient.get('/admin/test'),
};

// Game-specific API methods
export const gameAPI = {
  // Card-related methods
  getCards: () => apiClient.get('/card/allCards'),
  getDeck: (deckId: string) => apiClient.get(`/decks/${deckId}`),
  
  // Match-related methods
  getMatches: () => apiClient.get('/matches'),
  getWaitingMatches: () => apiClient.get('/matches/waiting'),
  getOngoingMatches: () => apiClient.get('/matches/ongoing'),
  getMyMatches: () => apiClient.get('/matches/my-matches'),
  createMatch: (matchType?: MatchType, password?: string) => 
    apiClient.post('/matches/create', null, {
      params: { matchType, password }
    }),
  joinMatch: (matchId: string, password?: string) => 
    apiClient.post(`/matches/${matchId}/join`, null, {
      params: { password }
    }),
  joinOngoingMatch: (matchId: string) => 
    apiClient.post(`/matches/${matchId}/joinOngoing`),
  getMatchState: (matchId: string) => apiClient.get(`/matches/${matchId}`),
  
  // Game action methods - Fixed to match server endpoints
  startTurn: (matchId: string) => apiClient.put(`/matches/${matchId}/startTurn`),
  
  playCard: (matchId: string, cardId: string, towerId: number, slotIndex: number = -1) => 
    apiClient.put(
      `/matches/${matchId}/play`,
      null, // no request body
      { params: { cardId, towerId, slotId: slotIndex } }
    ),
    
  endTurn: (matchId: string) => apiClient.put(`/matches/${matchId}/end`),
  
  /**
   * Creates an AI match for the authenticated user
   * @param difficulty - The AI difficulty level ('easy', 'medium', 'hard')
   * @returns Promise<Match> - The created match object with AI as player2
   */
  createAIMatch: (difficulty: string = 'hard') => {
    return apiClient.post('/ai/playWithAI', null, {
      params: { difficulty }
    });
  },
  
  /**
   * Ask the backend AI to perform its move
   * @param matchId - The match ID
   * @param difficulty - The AI difficulty level ('easy', 'medium', 'hard')
   * @returns Promise<any> - The AI move result
   */
  aiMove: (matchId: string, difficulty: string = 'hard') =>
    apiClient.put(`/ai/${matchId}/aiMove`, null, { params: { difficulty } }),

  // Browser-specific endpoints
  getBrowserMatches: () => apiClient.get('/matches/browser/waiting'),
  getMyBrowserMatches: () => apiClient.get('/matches/browser/my-matches'),
};

// User-related API methods
export const userAPI = {
  /**
   * Fetch the authenticated user's profile (includes credits)
   */
  getProfile: () => apiClient.get('/users/profile'),

  /**
   * Open a booster pack: costs 300 credits on the server and returns 3 CardDTOs
   */
  openBoosterPack: () => apiClient.put('/users/booster'),

  /**
   * Add multiple cards to the user's collection by card IDs
   */
  addCards: (cardIds: string[]) => apiClient.put('/users/addCards', cardIds),
};

export default apiClient;
