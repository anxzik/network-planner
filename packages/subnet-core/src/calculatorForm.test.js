import { describe, expect, it } from 'vitest';
import {
  describeSubnetInfo,
  parseWholeNumber,
  resolveNetworkInput,
  resolveSubnetInput,
  runSubnetting,
  runSupernetting,
  runVLSM,
  summariseCalculation,
} from './calculatorForm.js';

const info = (cidrNotation) => {
  const [ip, cidr] = cidrNotation.split('/');
  return resolveSubnetInput({ ip, usesCIDR: true, cidrValue: cidr }).result;
};

describe('parseWholeNumber', () => {
  it('accepts digits with surrounding space and integer numbers', () => {
    expect(parseWholeNumber('24')).toBe(24);
    expect(parseWholeNumber(' 7 ')).toBe(7);
    expect(parseWholeNumber(0)).toBe(0);
  });

  it('rejects blanks, signs, decimals, and trailing text', () => {
    for (const bad of ['', ' ', '-1', '2.5', '24abc', null, undefined, 2.5, NaN]) {
      expect(parseWholeNumber(bad)).toBeNull();
    }
  });
});

describe('resolveSubnetInput', () => {
  it('calculates from a prefix length', () => {
    const { result } = resolveSubnetInput({ ip: '192.168.1.77', usesCIDR: true, cidrValue: '26' });
    expect(result.cidrNotation).toBe('192.168.1.64/26');
    expect(result.usableHosts).toBe(62);
  });

  it('calculates from a dotted mask and trims whitespace', () => {
    const { result } = resolveSubnetInput({ ip: ' 10.1.2.3 ', usesCIDR: false, mask: '255.255.0.0 ' });
    expect(result.cidrNotation).toBe('10.1.0.0/16');
  });

  it('names the field that is wrong', () => {
    expect(resolveSubnetInput({ ip: '300.1.1.1', usesCIDR: true, cidrValue: '24' }).error).toBe('Invalid IP address');
    expect(resolveSubnetInput({ ip: '10.0.0.1', usesCIDR: false, mask: '255.0.255.0' }).error).toBe('Invalid subnet mask');
    expect(resolveSubnetInput({ ip: '10.0.0.1', usesCIDR: true, cidrValue: '33' }).error).toMatch(/CIDR/);
    expect(resolveSubnetInput({ ip: '10.0.0.1', usesCIDR: true, cidrValue: '' }).error).toMatch(/CIDR/);
  });
});

describe('runSubnetting', () => {
  it('requires subnet info first', () => {
    expect(runSubnetting(null, '26').error).toBe('Calculate subnet info first');
  });

  it('splits a /24 into four /26s', () => {
    const { result } = runSubnetting(info('192.168.1.0/24'), '26');
    expect(result.subnets.map(s => s.cidrNotation)).toEqual([
      '192.168.1.0/26', '192.168.1.64/26', '192.168.1.128/26', '192.168.1.192/26',
    ]);
    expect(result.truncated).toBe(false);
  });

  it('flags when the list was capped', () => {
    const { result } = runSubnetting(info('10.0.0.0/8'), '20');
    expect(result.numberOfSubnets).toBe(4096);
    expect(result.subnets).toHaveLength(256);
    expect(result.truncated).toBe(true);
  });

  it('rejects a prefix that is not larger, or not a number', () => {
    expect(runSubnetting(info('192.168.1.0/24'), '24').error).toMatch(/greater/);
    expect(runSubnetting(info('192.168.1.0/24'), 'x').error).toMatch(/whole number/);
  });
});

describe('runSupernetting', () => {
  it('ignores blank rows', () => {
    const { result } = runSupernetting(['192.168.0.0/24', '', '  ', '192.168.1.0/24']);
    expect(result.result).toBe('192.168.0.0/23');
  });

  it('reports needing two subnets', () => {
    expect(runSupernetting(['192.168.0.0/24', '']).error).toMatch(/at least 2/);
    expect(runSupernetting([]).error).toBeDefined();
  });
});

describe('runVLSM', () => {
  it('allocates largest first', () => {
    const { result } = runVLSM(info('192.168.1.0/24'), [
      { name: 'Small', hosts: '10' },
      { name: 'Big', hosts: '100' },
    ]);
    expect(result.allocations.map(a => [a.name, a.cidrNotation])).toEqual([
      ['Big', '192.168.1.0/25'],
      ['Small', '192.168.1.128/28'],
    ]);
  });

  it('skips blank and zero rows but rejects junk', () => {
    expect(runVLSM(info('192.168.1.0/24'), [{ name: 'A', hosts: '' }, { name: 'B', hosts: '0' }, { name: 'C', hosts: '5' }])
      .result.allocations).toHaveLength(1);
    expect(runVLSM(info('192.168.1.0/24'), [{ name: 'A', hosts: '5x' }]).error).toMatch(/"A"/);
    expect(runVLSM(info('192.168.1.0/24'), [{ name: 'A', hosts: '' }]).error).toMatch(/at least one/);
  });

  it('reports when the network is too small', () => {
    expect(runVLSM(info('192.168.1.0/24'), [{ name: 'A', hosts: 200 }, { name: 'B', hosts: 100 }]).error)
      .toMatch(/exceeds/);
  });
});

describe('describeSubnetInfo and summariseCalculation', () => {
  it('lists twelve rows with string values', () => {
    const rows = describeSubnetInfo(info('172.16.5.4/12'));
    expect(rows).toHaveLength(12);
    expect(rows.every(r => typeof r.value === 'string')).toBe(true);
    expect(rows.find(r => r.label === 'IP Type').value).toBe('Private (RFC 1918)');
  });

  it('summarises each calculation type', () => {
    const subnet = info('192.168.1.0/24');
    expect(summariseCalculation({ type: 'subnet', input: {}, result: subnet })).toBe('192.168.1.0/24 — 254 usable hosts');
    expect(summariseCalculation({
      type: 'subnetting', input: { network: '192.168.1.0/24', newCidr: 26 }, result: { numberOfSubnets: 4 },
    })).toBe('192.168.1.0/24 → 4 × /26');
    expect(summariseCalculation({ type: 'conversion', input: {}, result: { decimal: '255.255.255.0', hex: 'FF.FF.FF.00' } }))
      .toBe('255.255.255.0 = FF.FF.FF.00');
    expect(summariseCalculation({ type: 'other', input: {}, result: {} })).toBe('Calculation');
  });
});

describe('resolveNetworkInput', () => {
  it('normalises a host address to its network', () => {
    expect(resolveNetworkInput('10.20.30.40/16').result.cidrNotation).toBe('10.20.0.0/16');
  });

  it('explains the expected shape when the text is wrong', () => {
    for (const bad of ['', '10.0.0.0', '10.0.0.0/', '10.0.0.0/40', null]) {
      expect(resolveNetworkInput(bad).error).toMatch(/address\/prefix/);
    }
  });
});
