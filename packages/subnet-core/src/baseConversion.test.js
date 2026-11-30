import { describe, expect, it } from 'vitest';
import {
  BASES,
  convertAll,
  describeIPv4Value,
  formatInBase,
  maxForWidth,
  parseInBase,
  toBits,
  toggleBit,
  toOctets,
} from './baseConversion.js';

const IPV4 = { mode: 'ipv4' };
const num = width => ({ mode: 'number', width });

describe('IPv4 mode', () => {
  it('converts a dotted decimal address to binary and hex', () => {
    expect(convertAll('192.168.1.1', 'decimal', IPV4)).toEqual({
      value: 3232235777,
      binary: '11000000.10101000.00000001.00000001',
      hex: 'C0.A8.01.01',
      decimal: '192.168.1.1',
    });
  });

  it('accepts dotted hex with short octets, any case, and a 0x prefix', () => {
    expect(convertAll('c0.a8.1.1', 'hex', IPV4).decimal).toBe('192.168.1.1');
    expect(convertAll('0xC0A80101', 'hex', IPV4).decimal).toBe('192.168.1.1');
  });

  it('accepts dotted or undotted binary', () => {
    expect(convertAll('11111111.11111111.11111111.0', 'binary', IPV4).decimal).toBe('255.255.255.0');
    expect(convertAll('1010 0000 0000 0000 0000 0000 0000 0001', 'binary', IPV4).decimal).toBe('160.0.0.1');
  });

  it('round-trips every base for the extremes', () => {
    for (const address of ['0.0.0.0', '255.255.255.255', '10.0.0.1', '172.31.255.254']) {
      const all = convertAll(address, 'decimal', IPV4);
      for (const base of BASES) {
        expect(convertAll(all[base], base, IPV4).value).toBe(all.value);
      }
    }
  });

  it('rejects malformed addresses with a reason', () => {
    expect(parseInBase('192.168.1', 'decimal', IPV4).error).toMatch(/4 octets/);
    expect(parseInBase('192.168.1.256', 'decimal', IPV4).error).toMatch(/0–255/);
    expect(parseInBase('3232235777', 'decimal', IPV4).error).toMatch(/dotted/);
    expect(parseInBase('C0.A8.100.1', 'hex', IPV4).error).toMatch(/0–255/);
    expect(parseInBase('G0.A8.01.01', 'hex', IPV4).error).toMatch(/0–255/);
    expect(parseInBase('C0A801', 'hex', IPV4).error).toMatch(/exactly 8/);
    expect(parseInBase('110000001', 'binary', IPV4).error).toMatch(/exactly 32/);
    expect(parseInBase('', 'binary', IPV4).error).toMatch(/Enter/);
  });
});

describe('number mode', () => {
  it('converts within each width', () => {
    expect(convertAll('255', 'decimal', num(8))).toEqual({ value: 255, binary: '1111 1111', hex: '0xFF', decimal: '255' });
    expect(convertAll('0x0FA0', 'hex', num(16))).toMatchObject({ value: 4000, binary: '0000 1111 1010 0000' });
    expect(convertAll('0b101', 'binary', num(32)).hex).toBe('0x00000005');
  });

  it('handles the full 32-bit range as unsigned', () => {
    expect(convertAll('FFFFFFFF', 'hex', num(32)).decimal).toBe('4294967295');
    expect(convertAll('4294967295', 'decimal', num(32)).hex).toBe('0xFFFFFFFF');
  });

  it('rejects values that do not fit the width, or bad digits', () => {
    expect(parseInBase('256', 'decimal', num(8)).error).toMatch(/max 255/);
    expect(parseInBase('1'.repeat(17), 'binary', num(16)).error).toMatch(/16 bits/);
    expect(parseInBase('4294967296', 'decimal', num(32)).error).toMatch(/32 bits/);
    expect(parseInBase('12', 'binary', num(8)).error).toMatch(/Not a valid binary/);
    expect(parseInBase('-1', 'decimal', num(8)).error).toMatch(/Not a valid decimal/);
    expect(parseInBase('1.5', 'decimal', num(8)).error).toMatch(/Not a valid decimal/);
    expect(parseInBase('9'.repeat(40), 'decimal', num(32)).error).toMatch(/Too large/);
  });

  it('knows each width ceiling', () => {
    expect([8, 16, 32].map(maxForWidth)).toEqual([255, 65535, 4294967295]);
  });
});

describe('bits', () => {
  it('lists bits most significant first with per-octet place values', () => {
    const bits = toBits(0xc0a80101);
    expect(bits).toHaveLength(32);
    expect(bits.slice(0, 8).map(b => b.bit)).toEqual([1, 1, 0, 0, 0, 0, 0, 0]);
    expect(bits.slice(0, 8).map(b => b.placeValue)).toEqual([128, 64, 32, 16, 8, 4, 2, 1]);
    expect(bits[31]).toEqual({ index: 31, bit: 1, placeValue: 1 });
  });

  it('toggles bits, including the sign bit, without going negative', () => {
    expect(toggleBit(0, 0)).toBe(0x80000000);
    expect(toggleBit(0x80000000, 0)).toBe(0);
    expect(toggleBit(0, 7, 8)).toBe(1);
    expect(toggleBit(0xffffffff, 31)).toBe(0xfffffffe);
  });

  it('ignores out-of-range indexes', () => {
    expect(toggleBit(5, 8, 8)).toBe(5);
    expect(toggleBit(5, -1)).toBe(5);
  });

  it('builds a /20 mask bit by bit', () => {
    let v = 0;
    for (let i = 0; i < 20; i++) v = toggleBit(v, i);
    expect(formatInBase(v, 'decimal', IPV4)).toBe('255.255.240.0');
    expect(toOctets(v)).toEqual([255, 255, 240, 0]);
  });
});

describe('describeIPv4Value', () => {
  it('recognises subnet masks and their prefix', () => {
    expect(describeIPv4Value(0xffffff00).maskPrefix).toBe(24);
    expect(describeIPv4Value(0).maskPrefix).toBe(0);
    expect(describeIPv4Value(0xff00ff00).maskPrefix).toBeNull();
  });

  it('reports class and private range', () => {
    expect(describeIPv4Value(0xc0a80101)).toEqual({ address: '192.168.1.1', ipClass: 'C', isPrivate: true, maskPrefix: null });
    expect(describeIPv4Value(0x08080808)).toMatchObject({ ipClass: 'A', isPrivate: false });
  });
});
