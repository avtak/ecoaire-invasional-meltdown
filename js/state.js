// The view state: which source is open and which filters are set.
// The URL hash carries it, so a link opens the same view:
//   #studies=beggel2016,wundrow2012&diff=1&source=beggel2016/h_cause

export const state = {
  source: null,   // key of the source in the drawer, or null
  studies: null,  // ids of the studies shown in the matrix, or null for all
  diff: false,    // true = show only rows where the studies differ
};

/** Copy the URL hash into the state. Returns false for a plain section link such as #matrix. */
export function readHash() {
  const hash = location.hash.slice(1);
  if (hash !== "" && !hash.includes("=")) return false;

  const params = Object.fromEntries(
    hash.split("&").filter(Boolean).flatMap((part) => {
      const cut = part.indexOf("=");
      if (cut === -1) return [];
      const raw = part.slice(cut + 1);
      try {
        return [[part.slice(0, cut), decodeURIComponent(raw)]];
      } catch {
        return [[part.slice(0, cut), raw]];
      }
    }));
  state.source = params.source || null;
  state.studies = params.studies ? params.studies.split(",") : null;
  state.diff = params.diff === "1";
  return true;
}

/** Write the state to the URL hash. No page jump, no new history entry. */
export function writeHash() {
  const parts = [];
  if (state.studies) parts.push(`studies=${state.studies.join(",")}`);
  if (state.diff) parts.push("diff=1");
  if (state.source) parts.push(`source=${state.source}`); // keys hold only a-z, 0-9, _ and /
  const hash = parts.length ? `#${parts.join("&")}` : "";
  history.replaceState(null, "", location.pathname + location.search + hash);
}
