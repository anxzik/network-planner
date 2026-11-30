/**
 * Form-level calculator logic shared by the desktop and mobile apps.
 *
 * The functions in subnetCalculator.js take already-typed values. A person
 * types text, so something has to turn form fields into those values and say
 * what is wrong when it cannot. That used to live inside the desktop React
 * component; it lives here so both apps behave the same and it is tested.
 *
 * Every function returns either `{ result }` or `{ error }`, never throws.
 */

import { isValidIPv4, isValidSubnetMask } from './ipValidation.js';
import {
  calculateSubnetInfo,
  calculateSubnetting,
  calculateSupernetting,
  calculateVLSM,
  parseCIDR,
} from './subnetCalculator.js';

/** Most subnets calculateSubnetting will list, whatever the split asks for. */
export const MAX_LISTED_SUBNETS = 256;

/**
 * Parse a whole-number field such as a prefix length or a host count.
 * @param {string|number} text
 * @returns {number|null} the integer, or null if the text is not one
 */
export function parseWholeNumber(text) {
  if (typeof text === 'number') return Number.isInteger(text) ? text : null;
  if (typeof text !== 'string' || !/^\s*\d+\s*$/.test(text)) return null;
  return parseInt(text, 10);
}

/**
 * Resolve the main subnet form into subnet information.
 * @param {object} form
 * @param {string} form.ip - IPv4 address text
 * @param {boolean} form.usesCIDR - true to read `cidrValue`, false to read `mask`
 * @param {string} [form.mask] - dotted subnet mask text
 * @param {string|number} [form.cidrValue] - prefix length text
 * @returns {{result: object}|{error: string}}
 */
export function resolveSubnetInput({ ip, mask, usesCIDR, cidrValue }) {
  const trimmedIP = typeof ip === 'string' ? ip.trim() : ip;
  if (!isValidIPv4(trimmedIP)) return { error: 'Invalid IP address' };

  let maskOrCidr;
  if (usesCIDR) {
    const cidr = parseWholeNumber(cidrValue);
    if (cidr === null || cidr > 32) return { error: 'CIDR must be a whole number between 0 and 32' };
    maskOrCidr = cidr;
  } else {
    const trimmedMask = typeof mask === 'string' ? mask.trim() : mask;
    if (!isValidSubnetMask(trimmedMask)) return { error: 'Invalid subnet mask' };
    maskOrCidr = trimmedMask;
  }

  const result = calculateSubnetInfo(trimmedIP, maskOrCidr);
  return result ? { result } : { error: 'Failed to calculate subnet information' };
}

/**
 * Resolve a single "address/prefix" field, e.g. "192.168.1.0/24".
 * Used where a screen asks for a network in one box rather than two.
 * @param {string} cidrText
 * @returns {{result: object}|{error: string}}
 */
export function resolveNetworkInput(cidrText) {
  const parsed = parseCIDR(typeof cidrText === 'string' ? cidrText : '');
  if (!parsed) return { error: 'Enter a network as address/prefix, e.g. 192.168.1.0/24' };
  return resolveSubnetInput({ ip: parsed.ip, usesCIDR: true, cidrValue: parsed.cidr });
}

/**
 * Split an already-calculated network into equal subnets.
 * @param {object|null} subnetInfo - result of resolveSubnetInput
 * @param {string|number} newCidrText - the new prefix length
 * @returns {{result: object}|{error: string}} result also carries `truncated`
 */
export function runSubnetting(subnetInfo, newCidrText) {
  if (!subnetInfo) return { error: 'Calculate subnet info first' };
  const newCidr = parseWholeNumber(newCidrText);
  if (newCidr === null) return { error: 'New prefix must be a whole number' };

  const result = calculateSubnetting(subnetInfo.cidrNotation, newCidr);
  if (result.error) return { error: result.error };
  return { result: { ...result, truncated: result.numberOfSubnets > result.subnets.length } };
}

/**
 * Summarise a list of CIDR strings into one supernet.
 * Blank rows are ignored, so a form can keep an empty row ready for input.
 * @param {string[]} inputs
 * @returns {{result: object}|{error: string}}
 */
export function runSupernetting(inputs) {
  const filled = (inputs || []).map(s => (typeof s === 'string' ? s.trim() : '')).filter(Boolean);
  const result = calculateSupernetting(filled);
  // calculateSupernetting sets `error` alongside `result` when given only one
  // subnet; treat any error as the outcome.
  if (result.error) return { error: result.error };
  return { result };
}

/**
 * Allocate subnets of varying size inside an already-calculated network.
 * Rows whose host count is blank or zero are ignored.
 * @param {object|null} subnetInfo - result of resolveSubnetInput
 * @param {{name: string, hosts: string|number}[]} requirements
 * @returns {{result: object}|{error: string}}
 */
export function runVLSM(subnetInfo, requirements) {
  if (!subnetInfo) return { error: 'Calculate subnet info first' };

  const usable = [];
  for (const req of requirements || []) {
    const hosts = parseWholeNumber(req.hosts);
    if (hosts === null) {
      if (String(req.hosts ?? '').trim() === '') continue;
      return { error: `Host count for "${req.name || 'unnamed'}" must be a whole number` };
    }
    if (hosts > 0) usable.push({ name: req.name, hosts });
  }
  if (usable.length === 0) return { error: 'Add at least one requirement with hosts above 0' };

  const result = calculateVLSM(subnetInfo.cidrNotation, usable);
  if (result.error) return { error: result.error };
  return { result };
}

/**
 * The rows the subnet-info panel shows, in display order.
 * @param {object} info - result of resolveSubnetInput
 * @returns {{label: string, value: string}[]}
 */
export function describeSubnetInfo(info) {
  return [
    { label: 'CIDR Notation', value: info.cidrNotation },
    { label: 'Subnet Mask', value: info.mask },
    { label: 'Wildcard Mask', value: info.wildcardMask },
    { label: 'Network Address', value: info.networkAddress },
    { label: 'Broadcast Address', value: info.broadcastAddress },
    { label: 'First Usable IP', value: info.firstUsable },
    { label: 'Last Usable IP', value: info.lastUsable },
    { label: 'Usable Hosts', value: String(info.usableHosts) },
    { label: 'Total Hosts', value: String(info.totalHosts) },
    { label: 'IP Class', value: info.ipClass },
    { label: 'IP Type', value: info.isPrivate ? 'Private (RFC 1918)' : 'Public' },
    { label: 'IP Range', value: info.ipRange },
  ];
}

/**
 * One-line summary of a saved calculation, for history lists.
 * @param {{type: string, input: object, result: object}} calc
 * @returns {string}
 */
export function summariseCalculation({ type, input, result }) {
  switch (type) {
    case 'subnet':
      return `${result.cidrNotation} — ${result.usableHosts} usable hosts`;
    case 'subnetting':
      return `${input.network} → ${result.numberOfSubnets} × /${input.newCidr}`;
    case 'supernetting':
      return `${result.count} subnets → ${result.result}`;
    case 'vlsm':
      return `${input.network} → ${result.allocations.length} allocations`;
    case 'conversion':
      return `${result.decimal} = ${result.hex}`;
    default:
      return 'Calculation';
  }
}
