import { useContext } from 'react';
import { GameContext } from '../context/GameContext';

// Custom hook to access WebSocket functionality
export const useWebSocket = () => {
  const context = useContext(GameContext);
  
  if (!context) {
    throw new Error('useWebSocket must be used within a GameProvider');
  }

  const { wsState, connectToGame, disconnectFromGame } = context;

  return {
    // WebSocket state
    isConnected: wsState.isConnected,
    isConnecting: wsState.isConnecting,
    lastError: wsState.lastError,
    reconnectAttempts: wsState.reconnectAttempts,
    
    // WebSocket actions
    connectToGame,
    disconnectFromGame,
    
    // Full state object
    wsState
  };
}; 