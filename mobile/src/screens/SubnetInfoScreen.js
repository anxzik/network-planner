import { useState } from 'react';
import { View } from 'react-native';
import { describeSubnetInfo, resolveSubnetInput } from '@network-planner/subnet-core';
import { Button, Card, ErrorBanner, Field, ResultRow, Segmented } from '../components/ui';
import { ADDRESS_KEYBOARD, NUMBER_KEYBOARD } from '../components/keyboards';

export function SubnetInfoScreen({ setNetwork, onSave, copy, copied }) {
  const [ip, setIP] = useState('192.168.1.0');
  const [usesCIDR, setUsesCIDR] = useState(true);
  const [cidrValue, setCIDRValue] = useState('24');
  const [mask, setMask] = useState('255.255.255.0');
  const [info, setInfo] = useState(null);
  const [error, setError] = useState(null);

  const calculate = () => {
    const outcome = resolveSubnetInput({ ip, mask, usesCIDR, cidrValue });
    setError(outcome.error ?? null);
    setInfo(outcome.result ?? null);
    // Hand the network to the Subnetting and VLSM tabs as their default.
    if (outcome.result) setNetwork(outcome.result.cidrNotation);
  };

  return (
    <>
      <Card title="Network">
        <Field label="IP address" value={ip} onChangeText={setIP} keyboardType={ADDRESS_KEYBOARD} placeholder="192.168.1.0" />
        <Segmented
          options={[{ label: 'CIDR prefix', value: true }, { label: 'Subnet mask', value: false }]}
          value={usesCIDR}
          onChange={setUsesCIDR}
        />
        {usesCIDR ? (
          <Field label="Prefix length (0–32)" value={cidrValue} onChangeText={setCIDRValue} keyboardType={NUMBER_KEYBOARD} maxLength={2} placeholder="24" />
        ) : (
          <Field label="Subnet mask" value={mask} onChangeText={setMask} keyboardType={ADDRESS_KEYBOARD} placeholder="255.255.255.0" />
        )}
        <ErrorBanner message={error} />
        <Button title="Calculate" onPress={calculate} />
      </Card>

      {info && (
        <Card
          title="Subnet information"
          right={<Button title="Save" variant="secondary" onPress={() => onSave({ type: 'subnet', input: { ip, mask, usesCIDR, cidrValue }, result: info })} />}
        >
          <View>
            {describeSubnetInfo(info).map(row => (
              <ResultRow key={row.label} label={row.label} value={row.value} onCopy={copy} copied={copied} />
            ))}
          </View>
        </Card>
      )}
    </>
  );
}
