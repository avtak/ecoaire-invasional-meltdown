// The rule that turns the five parts of a pair comparison into counts.
// tools/validate.py holds the same rule.

export const TYPE_LABELS = { meaning: "Meaning", measurement: "Measurement", none: "No difference" };

/**
 * Count the parts of one pair (cause, effect, direction, scope, comparison group) by kind of difference.
 * Returns { meaning, measurement, none, compared, total }.
 */
export function partCounts(pair) {
  const counts = { meaning: 0, measurement: 0, none: 0, compared: 0, total: pair.differences.length };
  for (const { type } of pair.differences) {
    if (type === null) continue;
    counts[type] += 1;
    counts.compared += 1;
  }
  return counts;
}

/**
 * Which matrix rows differ, and how. A row differs when a meaning or measurement
 * entry of a pair points to one of its cells (refs). Only pairs whose two studies
 * are both shown count. Returns a Map: fieldId -> Set of "meaning" | "measurement".
 */
export function rowContrasts(pairs, shownStudyIds) {
  const rows = new Map();
  for (const pair of pairs) {
    if (!pair.studies.every((id) => shownStudyIds.includes(id))) continue;
    for (const difference of pair.differences) {
      if (difference.type !== "meaning" && difference.type !== "measurement") continue;
      for (const ref of difference.refs) {
        const fieldId = ref.split("/")[1];
        if (!rows.has(fieldId)) rows.set(fieldId, new Set());
        rows.get(fieldId).add(difference.type);
      }
    }
  }
  return rows;
}
