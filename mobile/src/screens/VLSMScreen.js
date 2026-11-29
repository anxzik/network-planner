import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { resolveNetworkInput, runVLSM } from '@network-planner/subnet-core';
import { Button, Card, ErrorBanner, Field, ResultRow } from '../components/ui';
import { ADDRESS_KEYBOARD, NUMBER_KEYBOARD } from '../components/keyboards';
import { MONO, useTheme } from '../theme';

export function VLSMScreen({ network, setNetwork, onSave, copy, copied }) {
  const t = useTheme();
  const nextId = useRef(3);
  const [rows, setRows] = useState([
    { id: 1, name: 'Sales', hosts: '50' },
    { id: 2, name: 'Engineering', hosts: '20' },
  ]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const update = (id, field, value) => setRows(prev => prev.map(r => (r.id === id ? { ...r, [field]: value } : r)));
  const add = () => {
    const id = nextId.current++;
    setRows(prev => [...prev, { id, name: `Subnet ${prev.length + 1}`, hosts: '' }]);
  };

  const calculate = () => {
    const parent = resolveNetworkInput(network);
    const outcome = parent.error ? parent : runVLSM(parent.result, rows);
    setError(outcome.error ?? null);
    setResult(outcome.error ? null : { ...outcome.result, network: parent.result.cidrNotation });
  };

  return (
    <>
      <Card title="Allocate by host count">
        <Field label="Network (address/prefix)" value={network} onChangeText={setNetwork} keyboardType={ADDRESS_KEYBOARD} placeholder="192.168.1.0/24" />
        {rows.map(row => (
          <View key={row.id} style={styles.line}>
            <Field style={styles.name} label="Name" value={row.name} onChangeText={v => update(row.id, 'name', v)} autoCapitalize="words" />
            <Field style={styles.hosts} label="Hosts" value={row.hosts} onChangeText={v => update(row.id, 'hosts', v)} keyboardType={NUMBER_KEYBOARD} placeholder="10" />
            <Button title="✕" variant="danger" accessibilityLabel={`Remove ${row.name}`} disabled={rows.length <= 1} onPress={() => setRows(prev => prev.filter(r => r.id !== row.id))} style={styles.remove} />
          </View>
        ))}
        <Button title="Add requirement" variant="secondary" onPress={add} style={styles.spaced} />
        <ErrorBanner message={error} />
        <Button title="Allocate" onPress={calculate} />
      </Card>

      {result && (
        <Card
          title={`${result.allocations.length} allocations`}
          right={<Button title="Save" variant="secondary" onPress={() => onSave({ type: 'vlsm', input: { network: result.network, requirements: rows }, result })} />}
        >
          {result.allocations.map(a => (
            <View key={a.cidrNotation} style={styles.item}>
              <ResultRow label={a.name} value={a.cidrNotation} onCopy={copy} copied={copied} />
              <Text style={[styles.detail, MONO, { color: t.textMuted }]}>
                {`${a.requestedHosts} needed · ${a.usableHosts} usable · mask ${a.mask}`}
              </Text>
            </View>
          ))}
        </Card>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  name: { flex: 2 },
  hosts: { flex: 1 },
  remove: { marginBottom: 12, paddingHorizontal: 12 },
  spaced: { marginBottom: 12 },
  item: { paddingBottom: 6 },
  detail: { fontSize: 12, marginTop: 2 },
});
