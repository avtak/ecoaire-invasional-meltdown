// Entry point: load the two data files, read the view state from the URL,
// draw the views, then wire up the source drawer.

import { renderHypothesis, renderPairs, renderDraftBanner } from "./overview.js";
import { initMatrix, refreshMatrix } from "./matrix.js";
import { renderGraphs } from "./graphs.js";
import { initDrawer, syncDrawer } from "./drawer.js";
import { readHash } from "./state.js";

async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.json();
}

async function main() {
  // Relative paths, so the app works locally and under a GitHub Pages sub-path.
  const [studiesDoc, comparisonsDoc] = await Promise.all([
    loadJson("data/studies.json"),
    loadJson("data/comparisons.json"),
  ]);

  readHash(); // filters and open source from a shared link
  renderDraftBanner(studiesDoc, comparisonsDoc);
  renderHypothesis(studiesDoc.hypothesis);
  renderPairs(comparisonsDoc.pairs, studiesDoc.studies, studiesDoc.fields);
  initMatrix(studiesDoc, comparisonsDoc);
  renderGraphs(studiesDoc.studies);
  initDrawer(); // last, so a link with source=... finds its cell

  // The reader changed the address by hand, or went back or forward.
  window.addEventListener("hashchange", () => {
    if (!readHash()) return; // a plain section link such as #matrix
    refreshMatrix();
    syncDrawer();
  });
}

main().catch((error) => {
  console.error(error);
  const box = document.getElementById("load-error");
  box.textContent =
    "The data could not be loaded. If you opened index.html as a file, " +
    "serve the folder instead: python3 -m http.server";
  box.hidden = false;
});
