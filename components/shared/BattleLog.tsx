import React, { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useGame } from '../../src/hooks/useGame';

export default function BattleLog() {
  const { battleLog } = useGame();
  const scrollViewRef = useRef<ScrollView | null>(null);

  useEffect(() => {
    // Auto-scroll to bottom on new content
    if (scrollViewRef.current) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 0);
    }
  }, [battleLog.length]);

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Battle Log</Text>
      <ScrollView ref={scrollViewRef} style={styles.scroll} contentContainerStyle={styles.content}>
        {battleLog.map((msg, idx) => (
          <Text key={`${idx}-${msg.slice(0, 8)}`} style={styles.item}>
            {msg}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    color: '#cbd5e1',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 2,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 10,
    paddingBottom: 10,
  },
  item: {
    color: '#e5e7eb',
    fontSize: 12,
    marginVertical: 2,
  },
});


