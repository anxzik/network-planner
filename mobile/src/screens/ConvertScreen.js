import { useState } from 'react';
import { Platform } from 'react-native';
import {
  describeIPv4Value,
  formatInBase,
  maxForWidth,
  parseInBase,
  toggleBit,
} from '@network-planner/subnet-core';
import { BitGrid } from '../components/BitGrid';
import { Button, Card, ErrorBanner, Field, Hint, ResultRow, Segmented } from '../components/ui';
import { ADDRESS_KEYBOARD } from '../components/keyboards';

const BASE_LABELS = { decimal: 'Decimal', hex: 'Hex', binary: 'Binary' };
const PLACEHOLDERS = {
  ipv4: { decimal: '192.168.1.1', hex: 'C0.A8.01.01', binary: '11000000.10101000.00000001.00000001' },
  number: { decimal: '255', hex: '0xFF', binary: '1111 1111' },
};

/** Keyboard for the field being typed into: hex needs letters, the rest digits (plus dots for addresses). */
function keyboardFor(base, mode) {
  if (base === 'hex') return Platform.select({ ios: 'ascii-capable', default: 'visible-password' });
  return mode === 'ipv4' ? ADDRESS_KEYBOARD : 'number-pad';
}

export function ConvertScreen({ onSave, copy, copied }) {
  const [mode, setMode] = useState('ipv4');
  const [width, setWidth] = useState(32);
  const [base, setBase] = useState('decimal');
  const [text, setText] = useState('192.168.1.1');
  // The last valid value. Kept while the typed text is invalid so the grid
  // and outputs don't blank out mid-edit.
  const [value, setValue] = useState(0xc0a80101);
  const [error, setError] = useState(null);

  const options = { mode, width: mode === 'ipv4' ? 32 : width };
  const bitWidth = options.width;
  const outputs = {
    value,
    decimal: formatInBase(value, 'decimal', options),
    hex: formatInBase(value, 'hex', options),
    binary: formatInBase(value, 'binary', options),
  };

  const showValue = (next, nextBase = base, nextOptions = options) => {
    setValue(next);
    setText(formatInBase(next, nextBase, nextOptions));
    setError(null);
  };

  const onType = next => {
    setText(next);
    const parsed = parseInBase(next, base, options);
    if (parsed.error) {
      setError(next.trim() === '' ? null : parsed.error);
    } else {
      setValue(parsed.value);
      setError(null);
    }
  };

  // "Flip": the chosen base becomes the editable field, rewritten from the
  // last valid value (invalid half-typed text is dropped).
  const onFlip = nextBase => {
    setBase(nextBase);
    showValue(value, nextBase);
  };

  const onMode = nextMode => {
    setMode(nextMode);
    const nextOptions = { mode: nextMode, width: nextMode === 'ipv4' ? 32 : width };
    // Narrowing to a smaller number width keeps the low bits.
    showValue((value & maxForWidth(nextOptions.width)) >>> 0, base, nextOptions);
  };

  const onWidth = nextWidth => {
    setWidth(nextWidth);
    const nextOptions = { mode, width: nextWidth };
    showValue((value & maxForWidth(nextWidth)) >>> 0, base, nextOptions);
  };

  const others = ['decimal', 'hex', 'binary'].filter(b => b !== base);
  const ipInfo = mode === 'ipv4' ? describeIPv4Value(value) : null;

  return (
    <>
      <Card title="Convert">
        <Segmented
          options={[{ label: 'IPv4 address', value: 'ipv4' }, { label: 'Number', value: 'number' }]}
          value={mode}
          onChange={onMode}
        />
        {mode === 'number' && (
          <Segmented
            options={[8, 16, 32].map(w => ({ label: `${w}-bit`, value: w }))}
            value={width}
            onChange={onWidth}
          />
        )}
        <Hint>Enter as</Hint>
        <Segmented
          options={['decimal', 'hex', 'binary'].map(b => ({ label: BASE_LABELS[b], value: b }))}
          value={base}
          onChange={onFlip}
        />
        <Field
          label={`${BASE_LABELS[base]} (input)`}
          value={text}
          onChangeText={onType}
          keyboardType={keyboardFor(base, mode)}
          autoCapitalize={base === 'hex' ? 'characters' : 'none'}
          placeholder={PLACEHOLDERS[mode][base]}
        />
        <ErrorBanner message={error} />
        {others.map(b => (
          <ResultRow
            key={b}
            label={BASE_LABELS[b]}
            value={outputs[b]}
            onCopy={copy}
            copied={copied}
            stacked={outputs[b].length > 20}
          />
        ))}
      </Card>

      <Card
        title="Bits"
        right={
          <Button
            title="Save"
            variant="secondary"
            onPress={() => onSave({ type: 'conversion', input: { mode, width: bitWidth, base, text: outputs[base] }, result: outputs })}
          />
        }
      >
        <Hint>Tap a bit to flip it.</Hint>
        <BitGrid value={value} width={bitWidth} dimmed={Boolean(error)} onToggle={i => showValue(toggleBit(value, i, bitWidth))} />
        {mode === 'number' && (
          <Button title="Clear" variant="secondary" onPress={() => showValue(0)} style={{ marginTop: 6 }} />
        )}
      </Card>

      {ipInfo && (
        <Card title="As a network value">
          <ResultRow
            label="Subnet mask"
            value={ipInfo.maskPrefix === null ? 'No (bits not contiguous)' : `Yes, /${ipInfo.maskPrefix}`}
            onCopy={copy}
            copied={copied}
          />
          <ResultRow label="IP class" value={ipInfo.ipClass} onCopy={copy} copied={copied} />
          <ResultRow label="IP type" value={ipInfo.isPrivate ? 'Private (RFC 1918)' : 'Public'} onCopy={copy} copied={copied} />
        </Card>
      )}
    </>
  );
}
