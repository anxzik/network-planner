import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { runSupernetting } from '@network-planner/subnet-core';
import { Button, Card, ErrorBanner, Field, ResultRow } from '../components/ui';
import { ADDRESS_KEYBOARD } from '../components/keyboards';

export function SupernettingScreen({ onSave, copy, copied }) {
  const [inputs, setInputs] = useState(['192.168.0.0/24', '192.168.1.0/24']);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const update = (index, value) => setInputs(prev => prev.map((v, i) => (i === index ? value : v)));
  const remove = index => setInputs(prev => prev.filter((_, i) => i !== index));

  const calculate = () => {
    const outcome = runSupernetting(inputs);
    setError(outcome.error ?? null);
    setResult(outcome.result ?? null);
  };

  return (
    <>
      <Card title="Summarise subnets">
        {inputs.map((value, index) => (
          // Rows have no identity beyond position; the index key is acceptable
          // because removal re-renders every row from the array.
          <View key={index} style={styles.line}>
            <Field style={styles.grow} label={`Subnet ${index + 1}`} value={value} onChangeText={v => update(index, v)} keyboardType={ADDRESS_KEYBOARD} placeholder="10.0.0.0/24" />
            <Button title="✕" variant="danger" accessibilityLabel={`Remove subnet ${index + 1}`} disabled={inputs.length <= 2} onPress={() => remove(index)} style={styles.remove} />
          </View>
        ))}
        <Button title="Add subnet" variant="secondary" onPress={() => setInputs(prev => [...prev, ''])} style={styles.spaced} />
        <ErrorBanner message={error} />
        <Button title="Summarise subnets" onPress={calculate} />
      </Card>

      {result && (
        <Card
          title="Supernet"
          right={<Button title="Save" variant="secondary" onPress={() => onSave({ type: 'supernetting', input: { subnets: result.subnets }, result })} />}
        >
          <ResultRow label="Summary route" value={result.result} onCopy={copy} copied={copied} />
          <ResultRow label="Subnet mask" value={result.mask} onCopy={copy} copied={copied} />
          <ResultRow label="Subnets covered" value={result.count} onCopy={copy} copied={copied} />
        </Card>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  grow: { flex: 1 },
  remove: { marginBottom: 12, paddingHorizontal: 12 },
  spaced: { marginBottom: 12 },
});
