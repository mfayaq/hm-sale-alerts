'use strict';
// Optional run filter, set by the FILTER env var (workflow input `filter`).
//
// Format: comma-separated `section:category` tokens. `category` is a category
// key from config.json (the same key alerts are grouped by) or `*` for every
// category of that section.
//
//   FILTER=ladies:*                        every Women category
//   FILTER=men:men_shirts,men:men_jeans    just those two
//   FILTER unset or blank                  everything, exactly as before
//
// A filter only removes products whose category was not selected, before any
// alert decision is made. Thresholds, dedup, state and message format are
// untouched, and an unselected product never reaches the state file.

const ALIASES = { women: 'ladies', lady: 'ladies' };

function normalise(id) {
  const key = String(id ?? '').trim().toLowerCase();
  return ALIASES[key] || key;
}

function parseFilter(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return null;
  const entries = new Map();
  for (const rawToken of text.split(',')) {
    const token = rawToken.trim();
    if (!token) continue;
    const at = token.indexOf(':');
    if (at <= 0 || at === token.length - 1) {
      throw new Error(`FILTER token "${token}" must be section:category or section:*`);
    }
    const sectionId = normalise(token.slice(0, at));
    const category = token.slice(at + 1).trim().toLowerCase();
    if (!sectionId || !category) throw new Error(`FILTER token "${token}" is incomplete`);
    const entry = entries.get(sectionId) || { all: false, keys: new Set() };
    if (category === '*') entry.all = true;
    else entry.keys.add(category);
    entries.set(sectionId, entry);
  }
  if (!entries.size) return null;
  return {
    sectionIds: () => [...entries.keys()],
    hasSection: (id) => entries.has(normalise(id)),
    keeps: (sectionId, categoryKey) => {
      const entry = entries.get(normalise(sectionId));
      if (!entry) return false;
      return entry.all || entry.keys.has(String(categoryKey ?? '').trim().toLowerCase());
    },
    unknownKeys: (sectionId, known) => {
      const entry = entries.get(normalise(sectionId));
      if (!entry || entry.all) return [];
      return [...entry.keys].filter((key) => !known.has(key));
    },
    describe: () =>
      [...entries.entries()]
        .map(([id, entry]) => (entry.all ? `${id}:*` : `${id}:${[...entry.keys].join('+')}`))
        .join(','),
  };
}

module.exports = { parseFilter };
