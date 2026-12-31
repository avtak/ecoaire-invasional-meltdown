// View 1: the hypothesis box, the three pair cards and the draft banner.

import { el, statusBadge, doiLink, contrastTag } from "./dom.js";
import { partCounts, TYPE_LABELS } from "./contrast.js";

const DIMENSION_LABELS = {
  cause: "Cause",
  effect: "Effect",
  direction: "Direction",
  scope: "Scope",
  comparison_group: "Comparison group",
};

/** How many parts of a pair differ, and how. Counted from the parts, not set by hand. */
function pairCounts(pair) {
  const { meaning, measurement, none, compared, total } = partCounts(pair);
  if (compared === 0) return el("p", { class: "pair-counts" }, contrastTag("open", "Not yet compared"));
  return el("p", { class: "pair-counts" },
    contrastTag("meaning", `Meaning differs in ${meaning} of ${total} parts`), " ",
    contrastTag("measurement", `Measurement differs in ${measurement} of ${total}`),
    none > 0 ? " " : null,
    none > 0 ? contrastTag("none", `No difference in ${none} of ${total}`) : null,
    compared < total ? el("span", { class: "note" }, ` ${compared} of ${total} parts compared`) : null);
}

export function renderHypothesis(hypothesis) {
  const definition = hypothesis.hik_definition;
  const ids = hypothesis.identifiers;
  document.getElementById("hypothesis").replaceChildren(
    el("p", { class: "hypothesis-name" }, hypothesis.name),
    el("p", {}, "Definition used by Hi Knowledge (Hi-K): ", definition.text, " ", statusBadge(definition.status)),
    definition.source
      ? el("p", { class: "note" },
          "Copied from: ", el("a", { href: definition.source.url }, definition.source.url), ". ",
          definition.source.locator,
          definition.drafted_by ? ` Copied by: ${definition.drafted_by}.` : "")
      : null,
    el("p", {},
      "Source of the definition and of the expert coding: ",
      el("a", { href: hypothesis.hik_source.url }, "Hi Knowledge, Invasion Biology"),
      `, sheet ${hypothesis.hik_source.sheet}.`),
    el("p", {}, "First proposed by: ", hypothesis.original.citation, ", ", doiLink(hypothesis.original.doi), "."),
    el("p", {},
      "The same hypothesis elsewhere: ",
      el("a", { href: `https://orkg.org/comparisons/${ids.orkg_comparison}` }, "comparison of studies in the Open Research Knowledge Graph (ORKG)"),
      ", ",
      el("a", { href: `https://orkg.org/resources/${ids.orkg_resource}` }, "ORKG entry"),
      ", ",
      el("a", { href: `https://www.wikidata.org/wiki/${ids.wikidata}` }, "Wikidata entry"), "."),
  );
}

export function renderPairs(pairs, studies, fields) {
  const labelOf = (id) => studies.find((study) => study.id === id).short_label;
  // "beggel2016/h_cause" becomes "Beggel 2016: Cause".
  const refLabel = (ref) => {
    const [studyId, fieldId] = ref.split("/");
    return `${labelOf(studyId)}: ${fields.find((field) => field.id === fieldId).label}`;
  };

  const cards = pairs.map((pair) => {
    const rows = pair.differences.map((difference) =>
      el("tr", {},
        el("th", { scope: "row" }, DIMENSION_LABELS[difference.dimension]),
        el("td", {}, difference.type
          ? contrastTag(difference.type, TYPE_LABELS[difference.type])
          : statusBadge(difference.status)),
        // Each ref opens the source of one matrix cell.
        el("td", {}, difference.note, " ", statusBadge(difference.status), ...difference.refs.map((ref) =>
          el("button", { type: "button", class: "ref", "data-source-key": ref }, refLabel(ref)))),
      ));

    return el("article", { class: "pair" },
      el("h4", {}, `${labelOf(pair.studies[0])} and ${labelOf(pair.studies[1])}`),
      pairCounts(pair),
      el("p", {}, pair.summary, " ", statusBadge(pair.status)),
      el("details", {},
        el("summary", {}, "Differences by part of the claim"),
        el("table", { class: "differences" },
          el("thead", {}, el("tr", {},
            el("th", { scope: "col" }, "Part"),
            el("th", { scope: "col" }, "Difference"),
            el("th", { scope: "col" }, "Note"))),
          el("tbody", {}, ...rows))),
    );
  });
  document.getElementById("pairs").replaceChildren(...cards);
}

/** Tell the reader plainly how much of the data is still a placeholder or a draft. */
export function renderDraftBanner(studiesDoc, comparisonsDoc) {
  const counts = { total: 0, placeholder: 0, draft: 0, checked: 0, ai: 0 };
  // Count every object that has a status, at any depth (same rule as tools/validate.py).
  const count = (node) => {
    if (node === null || typeof node !== "object") return;
    if (typeof node.status === "string") {
      counts.total += 1;
      counts[node.status] += 1;
      if (/^AI\b/.test(node.drafted_by ?? "")) counts.ai += 1;
    }
    Object.values(node).forEach(count);
  };
  count(studiesDoc);
  count(comparisonsDoc);

  if (counts.placeholder + counts.draft === 0) return;
  const banner = document.getElementById("draft-banner");
  banner.textContent =
    `Draft: of ${counts.total} values, ${counts.placeholder} are placeholders and ${counts.draft} are drafts. ` +
    "A placeholder makes no claim about a paper. A draft is not yet checked against the paper by hand." +
    (counts.ai ? ` ${counts.ai} values were first drafted by an AI tool; each one says so in its source view.` : "");
  banner.hidden = false;
}
