import { describe, expect, it } from 'vitest';
import {
  addEntry,
  createEntry,
  entryToText,
  HISTORY_LIMIT,
  parseStoredHistory,
  removeEntry,
  serialiseHistory,
  STORED_SUBNET_LIMIT,
} from './history.js';
import { resolveNetworkInput, runSubnetting, runVLSM } from '../../../packages/subnet-core/src/index.js';

const subnet = resolveNetworkInput('192.168.1.0/24').result;
const entry = (n) => createEntry({ type: 'subnet', input: {}, result: subnet }, 1000 + n, () => n / 10);

describe('history list operations', () => {
  it('creates an entry with a timestamp and id', () => {
    const e = entry(1);
    expect(e.timestamp).toBe(1001);
    expect(e.id).toMatch(/^calc-1001-/);
    expect(e.type).toBe('subnet');
  });

  it('adds newest first and caps the length', () => {
    let history = [];
    for (let i = 0; i < HISTORY_LIMIT + 5; i++) history = addEntry(history, entry(i));
    expect(history).toHaveLength(HISTORY_LIMIT);
    expect(history[0].timestamp).toBe(1000 + HISTORY_LIMIT + 4);
  });

  it('removes by id', () => {
    const a = entry(1);
    const b = entry(2);
    expect(removeEntry([a, b], a.id)).toEqual([b]);
  });
});

describe('stored history', () => {
  it('round-trips', () => {
    const history = [entry(1), entry(2)];
    expect(parseStoredHistory(serialiseHistory(history))).toEqual(history);
  });

  it('survives missing, corrupt, or wrong-shaped storage', () => {
    expect(parseStoredHistory(null)).toEqual([]);
    expect(parseStoredHistory('')).toEqual([]);
    expect(parseStoredHistory('{not json')).toEqual([]);
    expect(parseStoredHistory('{"a":1}')).toEqual([]);
  });

  it('drops malformed entries and keeps good ones', () => {
    const good = entry(1);
    const text = JSON.stringify([good, null, { id: 'x' }, { ...good, id: 'y', type: 'hack' }]);
    expect(parseStoredHistory(text)).toEqual([good]);
  });
});

describe('entryToText', () => {
  it('describes a subnet', () => {
    expect(entryToText(entry(1))).toContain('Usable 192.168.1.1 - 192.168.1.254 (254 hosts)');
  });

  it('lists subnets and VLSM allocations', () => {
    const split = runSubnetting(subnet, '26').result;
    expect(entryToText({ type: 'subnetting', input: { network: '192.168.1.0/24', newCidr: 26 }, result: split }))
      .toBe('192.168.1.0/24 split into /26:\n192.168.1.0/26\n192.168.1.64/26\n192.168.1.128/26\n192.168.1.192/26');
    const vlsm = runVLSM(subnet, [{ name: 'Office', hosts: 50 }]).result;
    expect(entryToText({ type: 'vlsm', input: { network: '192.168.1.0/24' }, result: vlsm }))
      .toContain('Office: 192.168.1.0/26 (62 usable, 50 needed)');
  });

  it('summarises supernetting', () => {
    expect(entryToText({
      type: 'supernetting', input: { subnets: ['10.0.0.0/24', '10.0.1.0/24'] }, result: { result: '10.0.0.0/23' },
    })).toBe('10.0.0.0/24, 10.0.1.0/24 summarise to 10.0.0.0/23');
  });
});

describe('storage size', () => {
  it('keeps only the first subnets of a large split, and says so when copied', () => {
    const big = runSubnetting(resolveNetworkInput('10.0.0.0/8').result, '24').result;
    const saved = createEntry({ type: 'subnetting', input: { network: '10.0.0.0/8', newCidr: 24 }, result: big });
    expect(saved.result.subnets).toHaveLength(STORED_SUBNET_LIMIT);
    expect(saved.result.numberOfSubnets).toBe(65536);
    expect(entryToText(saved)).toMatch(/… and 65472 more$/);
  });

  it('stays under 2 MB with a full history of the largest entries', () => {
    const big = runSubnetting(resolveNetworkInput('10.0.0.0/8').result, '24').result;
    let history = [];
    for (let i = 0; i < 200; i++) {
      history = addEntry(history, createEntry({ type: 'subnetting', input: { network: '10.0.0.0/8', newCidr: 24 }, result: big }));
    }
    expect(serialiseHistory(history).length).toBeLessThan(2 * 1024 * 1024);
  });
});

describe('conversion entries', () => {
  it('survive storage and copy as text', () => {
    const e = createEntry({
      type: 'conversion',
      input: { mode: 'ipv4', base: 'decimal', text: '10.0.0.1' },
      result: { value: 167772161, decimal: '10.0.0.1', hex: '0A.00.00.01', binary: '00001010.00000000.00000000.00000001' },
    });
    expect(parseStoredHistory(serialiseHistory([e]))).toEqual([e]);
    expect(entryToText(e)).toBe(
      'IPv4 address (entered as decimal)\nDecimal 10.0.0.1\nHex     0A.00.00.01\nBinary  00001010.00000000.00000000.00000001',
    );
  });
});
