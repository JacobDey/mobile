// WebSocket service using STOMP/SockJS for real-time game communication
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { MatchDTO, GameEvent } from '../types/game';
import { getItem } from '../utils/secureStore';
import { getWebSocketUrl, WEBSOCKET_CONFIG, STOMP_DESTINATIONS } from '../config/websocket';

export interface WebSocketMessage {
  type: string;
  data: any;
  timestamp: number;
}

export interface WebSocketState {
  isConnected: boolean;
  isConnecting: boolean;
  lastError: string | null;
  reconnectAttempts: number;
}

type MessageHandler = (message: any) => void;

class WebSocketService {
  private stompClient: Client | null = null;
  private matchId: string | null = null;
  private reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
  private messageHandlers: Map<string, MessageHandler[]> = new Map();
  private state: WebSocketState = {
    isConnected: false,
    isConnecting: false,
    lastError: null,
    reconnectAttempts: 0
  };
  private stateChangeCallbacks: ((state: WebSocketState) => void)[] = [];
  // Flag to indicate that the disconnect was triggered manually and therefore
  // should NOT attempt automatic reconnection. This flag is reset after the
  // disconnect event is processed.
  private manualDisconnect: boolean = false;

  // Connect to WebSocket server using STOMP/SockJS
  async connect(matchId: string): Promise<void> {
    if (this.stompClient?.connected) {
      return;
    }

    // Read auth token for authenticated STOMP connection
    // Note: we do not block connection if token is missing; server will simply not send user-queue data
    // but in practice, gameplay should require authentication
    const token = await getItem('auth_token');

    return new Promise((resolve, reject) => {
      this.matchId = matchId;
      this.state.isConnecting = true;
      this.state.lastError = null;
      this.updateState();

      try {
        // Create SockJS connection like the web client
        const socket = new SockJS(getWebSocketUrl());

        // Create STOMP client with same configuration as web client
        this.stompClient = new Client({
          webSocketFactory: () => socket,
          connectHeaders: token ? { 'Authorization': `Bearer ${token}` } : {},
          debug: (str) => {
            console.log('STOMP:', str);
          },
          reconnectDelay: WEBSOCKET_CONFIG.reconnectDelay,
          heartbeatIncoming: WEBSOCKET_CONFIG.heartbeatInterval,
          heartbeatOutgoing: WEBSOCKET_CONFIG.heartbeatOutgoing,
        });

        // Connection success handler
        this.stompClient.onConnect = (frame) => {
          console.log('Connected to WebSocket via STOMP');
          this.state.isConnected = true;
          this.state.isConnecting = false;
          this.state.reconnectAttempts = 0;
          this.updateState();

          // Subscribe to match updates (same as web client)
          this.subscribeToMatchUpdates();
          this.subscribeToMatchMessages();

          // Request initial match data
          this.requestInitialMatchData();

          resolve();
        };

        // Connection error handler
        this.stompClient.onStompError = (frame) => {
          console.error('STOMP error:', frame);
          this.state.lastError = frame.headers['message'] || 'Connection failed';
          this.state.isConnecting = false;
          this.updateState();
          reject(new Error('WebSocket connection failed'));
        };

        // Disconnect handler
        this.stompClient.onDisconnect = (frame) => {
          console.log('WebSocket disconnected');
          this.state.isConnected = false;
          this.state.isConnecting = false;
          this.updateState();
          
          // Attempt to reconnect unless this was a manual disconnect where
          // the caller explicitly disabled reconnection.
          if (!this.manualDisconnect &&
              this.state.reconnectAttempts < WEBSOCKET_CONFIG.reconnectAttempts) {
            this.scheduleReconnect();
          }

          // Reset manualDisconnect so future disconnects can reconnect again
          this.manualDisconnect = false;
        };

        // Web socket error handler
        this.stompClient.onWebSocketError = (error) => {
          console.error('WebSocket error:', error);
          this.state.lastError = 'Connection failed';
          this.state.isConnecting = false;
          this.updateState();
          reject(new Error('WebSocket connection failed'));
        };

        // Activate the connection
        this.stompClient.activate();

      } catch (error) {
        this.state.isConnecting = false;
        this.state.lastError = 'Failed to create WebSocket connection';
        this.updateState();
        reject(error);
      }
    });
  }

  // Subscribe to match updates (same topic as web client)
  private subscribeToMatchUpdates(): void {
    if (!this.stompClient?.connected || !this.matchId) return;

    this.stompClient.subscribe(STOMP_DESTINATIONS.MATCH_UPDATES(this.matchId), (message) => {
      try {
        const matchData = JSON.parse(message.body);
        console.log('Received match update:', matchData);
        this.handleMessage({ type: 'match_update', data: matchData });
      } catch (error) {
        console.error('Failed to parse match update:', error);
      }
    });
  }

  // Subscribe to match messages (same topic as web client)
  private subscribeToMatchMessages(): void {
    if (!this.stompClient?.connected || !this.matchId) return;

    this.stompClient.subscribe(STOMP_DESTINATIONS.MATCH_MESSAGES(this.matchId), (message) => {
      try {
        const messageData = message.body;
        console.log('Received match message:', messageData);
        this.handleMessage({ type: 'match_messages', data: messageData });
      } catch (error) {
        console.error('Failed to parse match message:', error);
      }
    });
  }

  // Request initial match data (same as web client)
  private requestInitialMatchData(): void {
    if (!this.stompClient?.connected || !this.matchId) return;

    this.stompClient.publish({
      destination: STOMP_DESTINATIONS.FETCH_MATCH(this.matchId)
    });
  }

  // Send message to server using STOMP
  send(destination: string, data: any): void {
    if (!this.stompClient?.connected) {
      throw new Error('WebSocket is not connected');
    }

    this.stompClient.publish({
      destination,
      body: JSON.stringify(data)
    });
  }

  // Disconnect from WebSocket
  // If preventReconnect is true, the service will skip its automatic
  // reconnection logic for this disconnect cycle.
  disconnect(preventReconnect: boolean = false): void {
    this.manualDisconnect = preventReconnect;
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    if (this.stompClient?.connected) {
      this.stompClient.deactivate();
      console.log('WebSocket disconnected manually');
    }

    this.state.isConnected = false;
    this.state.isConnecting = false;
    this.updateState();
  }

  // Subscribe to specific message types
  subscribe(messageType: string, handler: MessageHandler): () => void {
    if (!this.messageHandlers.has(messageType)) {
      this.messageHandlers.set(messageType, []);
    }
    this.messageHandlers.get(messageType)!.push(handler);

    // Return unsubscribe function
    return () => {
      const handlers = this.messageHandlers.get(messageType);
      if (handlers) {
        const index = handlers.indexOf(handler);
        if (index > -1) {
          handlers.splice(index, 1);
        }
      }
    };
  }

  // Get current state
  getState(): WebSocketState {
    return { ...this.state };
  }

  // Subscribe to state changes
  onStateChange(callback: (state: WebSocketState) => void): () => void {
    this.stateChangeCallbacks.push(callback);
    return () => {
      const index = this.stateChangeCallbacks.indexOf(callback);
      if (index > -1) {
        this.stateChangeCallbacks.splice(index, 1);
      }
    };
  }

  // Handle incoming messages
  private handleMessage(message: { type: string; data: any }): void {
    const handlers = this.messageHandlers.get(message.type);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(message);
        } catch (error) {
          console.error('Error handling message:', error);
        }
      });
    }
  }

  // Update state and notify callbacks
  private updateState(): void {
    this.stateChangeCallbacks.forEach(callback => {
      try {
        callback(this.state);
      } catch (error) {
        console.error('Error in state change callback:', error);
      }
    });
  }

  // Schedule reconnection attempt
  private scheduleReconnect(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }

    this.state.reconnectAttempts++;
    this.updateState();

    this.reconnectTimeout = setTimeout(() => {
      if (this.matchId) {
        console.log(`Attempting to reconnect (${this.state.reconnectAttempts}/${WEBSOCKET_CONFIG.reconnectAttempts})`);
        this.connect(this.matchId).catch(error => {
          console.error('Reconnection failed:', error);
        });
      }
    }, WEBSOCKET_CONFIG.reconnectDelay);
  }
}

// Export singleton instance
export const websocketService = new WebSocketService();

// Export message types for easier use
export const GAME_MESSAGE_TYPES = {
  MATCH_UPDATE: 'match_update',
  MATCH_MESSAGES: 'match_messages',
  CARD_PLAYED: 'card_played',
  TURN_ENDED: 'turn_ended',
  OPPONENT_DISCONNECTED: 'opponent_disconnected',
  OPPONENT_RECONNECTED: 'opponent_reconnected',
  ERROR: 'error',
} as const; 