import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useWebSocket } from '../../src/hooks/useWebSocket';
import { Colors } from '../../src/constants/Colors';
import { useColorScheme } from '../../src/hooks/useColorScheme';

interface WebSocketStatusProps {
  showDetails?: boolean;
}

export const WebSocketStatus: React.FC<WebSocketStatusProps> = ({ showDetails = false }) => {
  const { isConnected, isConnecting, lastError, reconnectAttempts } = useWebSocket();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const getStatusColor = () => {
    if (isConnected) return colors.success;
    if (isConnecting) return colors.warning;
    if (lastError) return colors.error;
    return colors.text;
  };

  const getStatusText = () => {
    if (isConnected) return 'Connected (STOMP)';
    if (isConnecting) return 'Connecting to STOMP...';
    if (lastError) return 'STOMP Error';
    return 'Disconnected';
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.statusIndicator, { backgroundColor: getStatusColor() }]} />
      <Text style={[styles.statusText, { color: colors.text }]}>{getStatusText()}</Text>
      
      {showDetails && (
        <View style={styles.details}>
          {lastError && (
            <Text style={[styles.errorText, { color: colors.error }]}>
              Error: {lastError}
            </Text>
          )}
          {reconnectAttempts > 0 && (
            <Text style={[styles.reconnectText, { color: colors.text }]}>
              Reconnect attempts: {reconnectAttempts}
            </Text>
          )}
          <Text style={[styles.debugText, { color: colors.text }]}>
            Protocol: STOMP/SockJS
          </Text>
          <Text style={[styles.debugText, { color: colors.text }]}>
            Endpoint: /ws
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    margin: 4,
    alignSelf: 'flex-start', // Prevent expanding to fill width
    maxWidth: 300, // Increased to accommodate more details
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  details: {
    marginLeft: 'auto',
    alignItems: 'flex-end',
  },
  errorText: {
    fontSize: 10,
    maxWidth: 150,
  },
  reconnectText: {
    fontSize: 10,
  },
  debugText: {
    fontSize: 9,
    opacity: 0.7,
  },
}); 