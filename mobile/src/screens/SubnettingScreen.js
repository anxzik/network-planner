import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { resolveNetworkInput, runSubnetting } from '@network-planner/subnet-core';
import { Button, Card, ErrorBanner, Field, Hint, ResultRow } from '../components/ui';
import { ADDRESS_KEYBOARD, NUMBER_KEYBOARD } from '../components/keyboards';
import { MONO, useTheme } from '../theme';

export function SubnettingScreen({ network, setNetwork, onSave, copy, copied }) {
  const t = useTheme();
  const [newCidr, setNewCidr] = useState('26');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const calculate = () => {
    const parent = resolveNetworkInput(network);
    const outcome = parent.error ? parent : runSubnetting(parent.result, newCidr);
    setError(outcome.error ?? null);
    setResult(outcome.error ? null : { ...outcome.result, network: parent.result.cidrNotation, newCidr: Number(newCidr) });
  };

  return (
    <>
      <Card title="Split a network">
        <Field label="Network (address/prefix)" value={network} onChangeText={setNetwork} keyboardType={ADDRESS_KEYBOARD} placeholder="192.168.1.0/24" />
        <Field label="New prefix length" value={newCidr} onChangeText={setNewCidr} keyboardType={NUMBER_KEYBOARD} maxLength={2} placeholder="26" />
        <ErrorBanner message={error} />
        <Button title="Split network" onPress={calculate} />
      </Card>

      {result && (
        <Card
          title={`${result.numberOfSubnets} subnets`}
          right={<Button title="Save" variant="secondary" onPress={() => onSave({ type: 'subnetting', input: { network: result.network, newCidr: result.newCidr }, result })} />}
        >
          <ResultRow label="Usable hosts each" value={result.hostsPerSubnet} onCopy={copy} copied={copied} />
          {result.truncated && <Hint>{`Showing the first ${result.subnets.length} of ${result.numberOfSubnets}.`}</Hint>}
          {result.subnets.map(s => (
            <View key={s.cidrNotation} style={[styles.item, { borderColor: t.border }]}>
              <ResultRow label={`#${s.index + 1}`} value={s.cidrNotation} onCopy={copy} copied={copied} />
              <Text style={[styles.detail, MONO, { color: t.textMuted }]}>{`broadcast ${s.broadcast} · ${s.hosts} hosts`}</Text>
            </View>
          ))}
        </Card>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  item: { paddingBottom: 6 },
  detail: { fontSize: 12, marginTop: 2 },
});
