import { isMissing } from './reportExtractor.js';

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, ' ').replace(/\s+/g, ' ').trim();

export function duplicateKey(r) {
  const villa = isMissing(r.villaName) ? '' : norm(r.villaName);
  const addr = isMissing(r.address) ? '' : norm(r.address);
  if (!villa && !addr) return null; // not enough information to call anything a duplicate
  return [villa, addr, r.scoutingDate || norm(r.scoutingDateRaw), isMissing(r.executiveName) ? '' : norm(r.executiveName)].join('|');
}

/** Groups of ≥2 live reports that share the same normalised key. */
export function findDuplicateGroups(reports) {
  const map = new Map();
  for (const r of reports) {
    if (r.deleted) continue;
    const key = duplicateKey(r);
    if (!key) continue;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(r);
  }
  return [...map.entries()]
    .filter(([, list]) => list.length > 1)
    .map(([key, list]) => ({ key, reports: list, resolved: list.every((r) => r.dupAckKey === key) }));
}
export const unresolvedGroups = (groups) => groups.filter((g) => !g.resolved);
