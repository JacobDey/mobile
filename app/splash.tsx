import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { systemAPI } from '../src/services/api';

export default function SplashScreen() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [healthData, setHealthData] = useState(null);
  const [healthError, setHealthError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showLog, setShowLog] = useState(true);

  useEffect(() => {
    // Perform health check on component mount
    performHealthCheck();
    
    // Auto-hide loading after 3 seconds
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  // Redirect based on authentication status
  useEffect(() => {
    if (!authLoading && !isLoading) {
      if (isAuthenticated) {
        router.replace('/(tabs)');
      } else {
        // Don't auto-redirect to login, let user choose
      }
    }
  }, [isAuthenticated, authLoading, isLoading]);

  const performHealthCheck = async () => {
    try {
      const response = await systemAPI.healthCheck();
      setHealthData(response.data);
      setHealthError(null);
    } catch (error: any) {
      setHealthError(error.message || 'Health check failed');
      setHealthData(null);
    }
  };

  const handlePress = () => {
    if (!isLoading && !authLoading) {
      if (isAuthenticated) {
        router.replace('/(tabs)');
      } else {
        router.push('/login');
      }
    }
  };

  const formatHealthData = (data: any) => {
    if (!data) return 'No data';
    
    const lines = [];
    lines.push(`Status: ${data.status}`);
    lines.push(`Service: ${data.service}`);
    lines.push(`Timestamp: ${new Date(data.timestamp).toLocaleTimeString()}`);
    
    if (data.details) {
      if (data.details.environment) {
        lines.push(`Environment: ${data.details.environment}`);
      }
      
      if (data.details.database) {
        const db = data.details.database;
        lines.push(`DB: ${db.status} (${db.type})`);
        if (db.error) lines.push(`DB Error: ${db.error}`);
      }
      
      if (data.details.websocket) {
        const ws = data.details.websocket;
        lines.push(`WS: ${ws.status} (${ws.type})`);
        if (ws.error) lines.push(`WS Error: ${ws.error}`);
      }
    }
    
    return lines.join('\n');
  };

  return (
    <View style={styles.container}>
      {/* Health Check Log */}
      {showLog && (
        <View style={styles.logContainer}>
          <TouchableOpacity 
            style={styles.logHeader}
            onPress={() => setShowLog(!showLog)}
          >
            <Text style={styles.logTitle}>Health Check</Text>
            <Text style={styles.logToggle}>{showLog ? '▼' : '▶'}</Text>
          </TouchableOpacity>
          {showLog && (
            <ScrollView style={styles.logContent} nestedScrollEnabled>
              <Text style={styles.logText}>
                {healthError ? `Error: ${healthError}` : formatHealthData(healthData)}
              </Text>
            </ScrollView>
          )}
        </View>
      )}

      {/* Main Content */}
      <View style={styles.mainContent}>
        <Text style={styles.title}>Triple Siege Pre-Alpha</Text>
        
        {isLoading || authLoading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading...</Text>
          </View>
        ) : (
          <TouchableOpacity style={styles.playButton} onPress={handlePress}>
            <Text style={styles.playText}>
              {isAuthenticated ? 'Press to play!' : 'Press to login!'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    position: 'relative',
  },
  logContainer: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    zIndex: 1000,
    maxHeight: 200,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  logTitle: {
    color: '#00ff00',
    fontSize: 12,
    fontWeight: 'bold',
  },
  logToggle: {
    color: '#00ff00',
    fontSize: 12,
  },
  logContent: {
    padding: 8,
    maxHeight: 150,
  },
  logText: {
    color: '#00ff00',
    fontSize: 10,
    fontFamily: 'monospace',
    lineHeight: 14,
  },
  mainContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 40,
  },
  loadingContainer: {
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: '#cccccc',
    marginTop: 20,
  },
  playButton: {
    padding: 20,
    backgroundColor: '#4a90e2',
    borderRadius: 10,
    marginTop: 20,
  },
  playText: {
    fontSize: 18,
    color: '#ffffff',
    fontWeight: 'bold',
  },
}); 