import { Alert, StyleSheet, Text, View } from 'react-native';
import { summariseCalculation } from '@network-planner/subnet-core';
import { entryToText } from '../logic/history';
import { Button, Card, Hint } from '../components/ui';
import { MONO, useTheme } from '../theme';

const TITLES = { subnet: 'Subnet info', subnetting: 'Subnetting', supernetting: 'Supernetting', vlsm: 'VLSM', conversion: 'Conversion' };

export function HistoryScreen({ history, remove, clear, copy, copied }) {
  const t = useTheme();

  const confirmClear = () =>
    Alert.alert('Clear all saved calculations?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clear },
    ]);

  if (history.length === 0) {
    return (
      <Card title="Saved calculations">
        <Hint>Nothing saved yet. Tap Save on any result to keep it here.</Hint>
      </Card>
    );
  }

  return (
    <>
      <View style={styles.toolbar}>
        <Button title="Clear all" variant="danger" onPress={confirmClear} />
      </View>
      {history.map(entry => {
        const text = entryToText(entry);
        return (
          <Card key={entry.id} title={TITLES[entry.type]}>
            <Text style={[MONO, styles.summary, { color: t.text }]}>{summariseCalculation(entry)}</Text>
            <Text style={[styles.when, { color: t.textMuted }]}>{new Date(entry.timestamp).toLocaleString()}</Text>
            <View style={styles.actions}>
              <Button title={copied === text ? 'Copied ✓' : 'Copy'} variant="secondary" onPress={() => copy(text)} style={styles.action} />
              <Button title="Delete" variant="danger" onPress={() => remove(entry.id)} style={styles.action} />
            </View>
          </Card>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  toolbar: { alignItems: 'flex-end', marginBottom: 12 },
  summary: { fontSize: 15, marginBottom: 4 },
  when: { fontSize: 12, marginBottom: 12 },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1 },
});
