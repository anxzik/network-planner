/**
 * Saved-calculation history: the mobile counterpart of the desktop Scratchpad.
 *
 * Pure functions only (no React Native imports) so they are tested by the
 * repository's Vitest run like everything else under ADR 0001.
 */

/** Oldest entries fall off beyond this, so storage cannot grow without bound. */
export const HISTORY_LIMIT = 100;

/** AsyncStorage key. Bump the suffix if the entry shape ever changes. */
export const HISTORY_STORAGE_KEY = 'network-planner.history.v1';

/**
 * Subnets kept per saved subnetting result. A /8 split into /24s lists 256
 * rows (~38 KB); 100 of those in one AsyncStorage key would pass Android's
 * ~2 MB per-item limit. 64 rows keeps the whole history well under it.
 */
export const STORED_SUBNET_LIMIT = 64;

const KNOWN_TYPES = new Set(['subnet', 'subnetting', 'supernetting', 'vlsm', 'conversion']);

/**
 * Build a history entry.
 * @param {{type: string, input: object, result: object}} calc
 * @param {number} [now] - injectable clock for tests
 * @param {() => number} [random] - injectable randomness for tests
 */
export function createEntry({ type, input, result }, now = Date.now(), random = Math.random) {
  return {
    id: `calc-${now}-${random().toString(36).slice(2, 11)}`,
    timestamp: now,
    type,
    input,
    result: type === 'subnetting' && Array.isArray(result.subnets)
      ? { ...result, subnets: result.subnets.slice(0, STORED_SUBNET_LIMIT) }
      : result,
  };
}

/** Newest first, capped at HISTORY_LIMIT. */
export function addEntry(history, entry) {
  return [entry, ...history].slice(0, HISTORY_LIMIT);
}

export function removeEntry(history, id) {
  return history.filter(entry => entry.id !== id);
}

function isEntry(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof value.id === 'string' &&
    typeof value.timestamp === 'number' &&
    KNOWN_TYPES.has(value.type) &&
    value.result !== null &&
    typeof value.result === 'object'
  );
}

/**
 * Read history back from storage text. Anything unreadable becomes an empty
 * list and malformed entries are dropped, so a corrupt store never crashes
 * the app on launch.
 * @param {string|null} text
 * @returns {object[]}
 */
export function parseStoredHistory(text) {
  if (typeof text !== 'string' || text === '') return [];
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return [];
  }
  return Array.isArray(data) ? data.filter(isEntry).slice(0, HISTORY_LIMIT) : [];
}

export function serialiseHistory(history) {
  return JSON.stringify(history);
}

/**
 * Plain-text rendering of an entry, for the share/copy action.
 * @param {object} entry
 * @returns {string}
 */
export function entryToText({ type, input, result }) {
  switch (type) {
    case 'subnet':
      return [
        `Subnet ${result.cidrNotation}`,
        `Mask ${result.mask} (wildcard ${result.wildcardMask})`,
        `Network ${result.networkAddress}, broadcast ${result.broadcastAddress}`,
        `Usable ${result.firstUsable} - ${result.lastUsable} (${result.usableHosts} hosts)`,
      ].join('\n');
    case 'subnetting':
    {
      const lines = [`${input.network} split into /${input.newCidr}:`, ...result.subnets.map(s => s.cidrNotation)];
      const omitted = result.numberOfSubnets - result.subnets.length;
      if (omitted > 0) lines.push(`… and ${omitted} more`);
      return lines.join('\n');
    }
    case 'supernetting':
      return `${input.subnets.join(', ')} summarise to ${result.result}`;
    case 'vlsm':
      return [
        `VLSM in ${input.network}:`,
        ...result.allocations.map(a => `${a.name}: ${a.cidrNotation} (${a.usableHosts} usable, ${a.requestedHosts} needed)`),
      ].join('\n');
    case 'conversion':
      return [
        `${input.mode === 'ipv4' ? 'IPv4 address' : `${input.width}-bit number`} (entered as ${input.base})`,
        `Decimal ${result.decimal}`,
        `Hex     ${result.hex}`,
        `Binary  ${result.binary}`,
      ].join('\n');
    default:
      return '';
  }
}
