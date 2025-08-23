// Game-specific API service methods
import { ApiResponse } from '../types/api';
import { gameAPI } from './api';
import { MatchType } from '../types/game';

// Game service that wraps API calls with proper error handling
export const gameService = {
  // Match-related methods
  async getMatches(): Promise<ApiResponse<any[]>> {
    try {
      const response = await gameAPI.getMatches();
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  },

  async createMatch(matchType?: MatchType, password?: string): Promise<ApiResponse<any>> {
    try {
      const response = await gameAPI.createMatch(matchType, password);
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  },

  async createAIMatch(difficulty: string = 'hard'): Promise<ApiResponse<any>> {
    try {
      const response = await gameAPI.createAIMatch(difficulty);
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  },

  async joinMatch(matchId: string, password?: string): Promise<ApiResponse<any>> {
    try {
      const response = await gameAPI.joinMatch(matchId, password);
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  },

  async joinOngoingMatch(matchId: string): Promise<ApiResponse<any>> {
    
    try {
      const response = await gameAPI.joinOngoingMatch(matchId);
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  },

  // Card-related methods
  async getCards(): Promise<ApiResponse<any[]>> {
    try {
      const response = await gameAPI.getCards();
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  },

  async getDeck(deckId: string): Promise<ApiResponse<any>> {
    try {
      const response = await gameAPI.getDeck(deckId);
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  },

  // Match state methods
  async getMatchState(matchId: string): Promise<ApiResponse<any>> {
    try {
      const response = await gameAPI.getMatchState(matchId);
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  },

  async playCard(matchId: string, cardId: string, towerId: number, slotIndex: number): Promise<ApiResponse<any>> {
    try {
      const response = await gameAPI.playCard(matchId, cardId, towerId, slotIndex);
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  },

  async startTurn(matchId: string): Promise<ApiResponse<any>> {
    try {
      const response = await gameAPI.startTurn(matchId);
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  },

  async endTurn(matchId: string): Promise<ApiResponse<any>> {
    try {
      const response = await gameAPI.endTurn(matchId);
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  },

  async aiMove(matchId: string, difficulty = 'hard'): Promise<ApiResponse<any>> {
    try {
      const response = await gameAPI.aiMove(matchId, difficulty);
      return { success: true, data: response.data };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  },
}; 