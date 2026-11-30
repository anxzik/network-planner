/**
 * Binary ⇄ hexadecimal ⇄ decimal conversion for network values.
 *
 * Two modes:
 *   - 'ipv4'   — a dotted address; each base is shown octet by octet
 *                (192.168.1.1 ⇄ C0.A8.01.01 ⇄ 11000000.10101000.00000001.00000001)
 *   - 'number' — a plain unsigned value of `width` bits (8, 16 or 32),
 *                for masks, VLAN IDs, ports, flags
 *
 * Values are held as unsigned 32-bit integers. JavaScript bitwise operators
 * work on signed 32-bit ints, so every bitwise result is passed through
 * `>>> 0` to bring it back to the 0 … 4294967295 range.
 *
 * Parsers return `{ value }` or `{ error }` and never throw.
 */

import { getIPClass, isPrivateIP } from './subnetCalculator.js';
import { isValidSubnetMask, maskToCIDR } from './ipValidation.js';

export const BASES = ['binary', 'hex', 'decimal'];
export const NUMBER_WIDTHS = [8, 16, 32];

const BASE_INFO = {
  binary: { radix: 2, octetDigits: 8, digits: /^[01]+$/, name: 'binary', prefix: /^0b/i },
  hex: { radix: 16, octetDigits: 2, digits: /^[0-9a-f]+$/i, name: 'hex', prefix: /^0x/i },
  decimal: { radix: 10, octetDigits: 3, digits: /^\d+$/, name: 'decimal', prefix: null },
};

/** Largest value that fits in `width` bits. */
export function maxForWidth(width) {
  return width === 32 ? 0xffffffff : 2 ** width - 1;
}

/** Strip a 0x / 0b prefix and the spaces or underscores people use to group digits. */
function clean(text, base) {
  let s = String(text ?? '').trim().replace(/[\s_]/g, '');
  const { prefix } = BASE_INFO[base];
  if (prefix) s = s.replace(prefix, '');
  return s;
}

/** Parse one octet's digits in a base; null if not a valid 0-255 octet. */
function parseOctet(digits, base) {
  const info = BASE_INFO[base];
  if (digits === '' || digits.length > info.octetDigits || !info.digits.test(digits)) return null;
  const n = parseInt(digits, info.radix);
  return n <= 255 ? n : null;
}

function parseIPv4(text, base) {
  const s = clean(text, base);
  const info = BASE_INFO[base];
  if (s === '') return { error: `Enter an address in ${info.name}` };

  let octets;
  if (s.includes('.')) {
    const parts = s.split('.');
    if (parts.length !== 4) return { error: 'An IPv4 address has 4 octets separated by dots' };
    octets = parts.map(p => parseOctet(p, base));
    if (octets.some(o => o === null)) {
      return { error: `Each octet must be 0–255 in ${info.name}` };
    }
  } else if (base === 'decimal') {
    return { error: 'Enter a dotted address, e.g. 192.168.1.1' };
  } else {
    // Undotted binary or hex: must be exactly 32 bits' worth of digits.
    const need = info.octetDigits * 4;
    if (!info.digits.test(s) || s.length !== need) {
      return { error: `Undotted ${info.name} needs exactly ${need} digits` };
    }
    octets = [0, 1, 2, 3].map(i => parseInt(s.slice(i * info.octetDigits, (i + 1) * info.octetDigits), info.radix));
  }
  return { value: ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0 };
}

function parseNumber(text, base, width) {
  const s = clean(text, base);
  const info = BASE_INFO[base];
  if (s === '') return { error: `Enter a value in ${info.name}` };
  if (!info.digits.test(s)) return { error: `Not a valid ${info.name} number` };
  // parseInt is exact up to 2^53, far beyond the 32-bit ceiling checked next;
  // the length guard stops absurdly long input before it gets there.
  if (s.replace(/^0+/, '').length > 32) return { error: `Too large for ${width} bits` };
  const value = parseInt(s, info.radix);
  if (value > maxForWidth(width)) return { error: `Too large for ${width} bits (max ${maxForWidth(width)})` };
  return { value };
}

/**
 * Parse text typed in one base.
 * @param {string} text
 * @param {'binary'|'hex'|'decimal'} base
 * @param {{mode: 'ipv4'|'number', width?: number}} options
 * @returns {{value: number}|{error: string}}
 */
export function parseInBase(text, base, { mode, width = 32 }) {
  if (!BASE_INFO[base]) return { error: `Unknown base "${base}"` };
  return mode === 'ipv4' ? parseIPv4(text, base) : parseNumber(text, base, width);
}

/** The four octets of a 32-bit value, most significant first. */
export function toOctets(value) {
  return [value >>> 24, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
}

/**
 * Format a value in one base.
 * IPv4 mode is dotted with fixed-width octets in binary and hex.
 * Number mode pads binary to `width` bits grouped in 4s, and hex to width/4 digits.
 */
export function formatInBase(value, base, { mode, width = 32 }) {
  if (mode === 'ipv4') {
    const octets = toOctets(value);
    if (base === 'decimal') return octets.join('.');
    if (base === 'hex') return octets.map(o => o.toString(16).toUpperCase().padStart(2, '0')).join('.');
    return octets.map(o => o.toString(2).padStart(8, '0')).join('.');
  }
  if (base === 'decimal') return String(value);
  if (base === 'hex') return '0x' + value.toString(16).toUpperCase().padStart(width / 4, '0');
  return value.toString(2).padStart(width, '0').replace(/(.{4})(?=.)/g, '$1 ');
}

/**
 * Convert text typed in `base` into all three bases.
 * @returns {{value: number, binary: string, hex: string, decimal: string}|{error: string}}
 */
export function convertAll(text, base, options) {
  const parsed = parseInBase(text, base, options);
  if (parsed.error) return parsed;
  return {
    value: parsed.value,
    binary: formatInBase(parsed.value, 'binary', options),
    hex: formatInBase(parsed.value, 'hex', options),
    decimal: formatInBase(parsed.value, 'decimal', options),
  };
}

/**
 * Bits of a value, most significant first, for drawing a bit grid.
 * @returns {{index: number, bit: 0|1, placeValue: number}[]} `width` entries;
 *   `index` counts from the left (0 = most significant)
 */
export function toBits(value, width = 32) {
  return Array.from({ length: width }, (_, index) => {
    const position = width - 1 - index;
    return { index, bit: (value >>> position) & 1, placeValue: 2 ** (position % 8) };
  });
}

/** Flip one bit, counted from the left of a `width`-bit value. */
export function toggleBit(value, index, width = 32) {
  if (!Number.isInteger(index) || index < 0 || index >= width) return value;
  return (value ^ (1 << (width - 1 - index))) >>> 0;
}

/**
 * Network facts about a 32-bit value read as an IPv4 address.
 * @returns {{address: string, ipClass: string, isPrivate: boolean, maskPrefix: number|null}}
 */
export function describeIPv4Value(value) {
  const address = toOctets(value).join('.');
  return {
    address,
    ipClass: getIPClass(address),
    isPrivate: isPrivateIP(address),
    // A contiguous run of 1s from the left is also a valid subnet mask.
    maskPrefix: isValidSubnetMask(address) ? maskToCIDR(address) : null,
  };
}
