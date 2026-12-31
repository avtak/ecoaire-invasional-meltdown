// View 2: the comparison matrix. One column per study, one row per property.
// Two filters change it: which studies are shown, and "only rows where the studies differ".

import { el, statusBadge, doiLink, contrastTag } from "./dom.js";
import { registerSource, paperSource } from "./drawer.js";
import { rowContrasts } from "./contrast.js";
import { state, writeHash } from "./state.js";

const GROUPS = [
  ["D", "Definition", "What does the paper mean by invasional meltdown?"],
  ["H", "H: Hypothesis", "What does the study claim?"],
  ["O", "O: Operationalization", "How is the claim tested?"],
  ["C", "C: Context", "Which conditions matter?"],
  ["E", "E: Evidence", "What does the evidence say about the hypothesis?"],
];

// Rows taken from the Hi-K expert sheet. Labels are the column names of the sheet.
const HIK_ROWS = [
  ["type_of_interaction", "Type of interaction"],
  ["outcome_of_interaction", "Outcome of interaction"],
  ["ecological_level_of_evidence", "Ecological Level of evidence"],
  ["lab_enclosure_field", "Lab, enclosure or field"],
];

const DIFFERENCE_TAGS = { meaning: "Meaning difference", measurement: "Measurement difference" };

let docs = null; // { studiesDoc, comparisonsDoc }, set once by initMatrix

/** A table cell with a button that opens the source drawer for `key`. */
function cell(key, text, status) {
  return el("td", {},
    el("button", { type: "button", class: "cell", "data-source-key": key },
      el("span", { class: "cell-text" }, text),
      status ? statusBadge(status) : null));
}

/** types = the kinds of difference marked on this row: a Set of meaning and measurement, or undefined. */
function rowHeader(label, help, orkgProperty, types) {
  return el("th", { scope: "row" },
    label,
    orkgProperty ? el("span", { class: "orkg" }, `ORKG: ${orkgProperty}`) : null,
    help ? el("span", { class: "help" }, help) : null,
    ...[...(types ?? [])].sort().map((type) =>
      el("span", { class: "row-mark" }, contrastTag(type, DIFFERENCE_TAGS[type]))));
}

function groupHeader(title, question, columns) {
  return el("tr", { class: "group" },
    el("th", { scope: "rowgroup", colspan: columns }, title, el("span", { class: "help" }, question)));
}

/** Compare our reading with the Hi-K verdict. Returns [text, cssClass]. */
function agreement(study) {
  const ours = study.our_reading.stand;
  if (ours === null) return ["Not compared yet", "agree-open"];
  if (ours === study.hik.stand_of_hypothesis) return ["= Same as Hi-K", "agree-same"];
  return ["≠ Differs from Hi-K", "agree-differs"];
}

function hikSource(study, hypothesis, label, value) {
  return {
    title: `${study.short_label}: ${label} (Hi-K)`,
    value,
    status: null,
    rows: [
      ["Coded by", "Hi Knowledge experts, not by this app"],
      ["Sheet", hypothesis.hik_source.sheet],
      ["Row", study.hik.row],
    ],
    links: [el("a", { href: hypothesis.hik_source.url }, "Hi Knowledge, Invasion Biology"), doiLink(study.citation.doi)],
  };
}

/** Register the drawer source of every cell once, also for studies that are filtered out. */
function registerSources({ hypothesis, fields, studies }) {
  for (const study of studies) {
    for (const field of fields) {
      const item = study.values[field.id];
      registerSource(`${study.id}/${field.id}`,
        paperSource(study, `${study.short_label}: ${field.label}`, item.value, item));
    }
    registerSource(`${study.id}/hik_verdict`, hikSource(study, hypothesis, "verdict", study.hik.stand_of_hypothesis));
    registerSource(`${study.id}/our_reading`,
      paperSource(study, `${study.short_label}: our reading`, readingText(study), study.our_reading, [
        ["Hi-K verdict", `${study.hik.stand_of_hypothesis}. ${agreement(study)[0]}.`],
        ...(study.our_reading.hik_note ? [["Our reading and Hi-K", study.our_reading.hik_note]] : []),
      ]));
    for (const [property, label] of HIK_ROWS) {
      registerSource(`${study.id}/hik_${property}`, hikSource(study, hypothesis, label, study.hik[property]));
    }
  }
}

const EVIDENCE_WORDS = {
  supports: "Supports", contradicts: "Contradicts", neutral: "Neutral", mixed: "Mixed",
};

/** "Mixed (on the Hi-K scale: Undecided). One sentence why." */
function readingText(study) {
  const item = study.our_reading;
  if (!item.stand) return item.value;
  const lead = item.evidence ? `${EVIDENCE_WORDS[item.evidence]} (on the Hi-K scale: ${item.stand})` : item.stand;
  return `${lead}. ${item.value}`;
}

/** The studies picked by the filter. An empty or unknown pick means all. */
function shownStudies(studies) {
  const picked = studies.filter((study) => !state.studies || state.studies.includes(study.id));
  return picked.length ? picked : studies;
}

function renderTable() {
  const { fields, studies } = docs.studiesDoc;
  const shown = shownStudies(studies);
  const columns = shown.length + 1;
  const contrasts = rowContrasts(docs.comparisonsDoc.pairs, shown.map((study) => study.id));
  let rowCount = 0;

  const head = el("thead", {}, el("tr", {},
    el("th", { scope: "col" }, "Property"),
    ...shown.map((study) =>
      el("th", { scope: "col" },
        study.short_label,
        el("span", { class: "help" }, `${study.citation.journal} ${study.citation.locator}`),
        el("span", { class: "help" }, doiLink(study.citation.doi))))));

  const bodies = GROUPS.map(([group, title, question]) => {
    const rows = fields
      .filter((field) => field.group === group)
      .filter((field) => !state.diff || contrasts.has(field.id))
      .map((field) =>
        el("tr", {},
          rowHeader(field.label, field.help, field.orkg_property, contrasts.get(field.id)),
          ...shown.map((study) => {
            const item = study.values[field.id];
            return cell(`${study.id}/${field.id}`, item.value, item.status);
          })));

    // The Evidence group ends with the Hi-K verdict next to our own reading.
    // These rows have no meaning or measurement mark, so the "differ" filter hides them.
    if (group === "E" && !state.diff) {
      rows.push(
        el("tr", {},
          rowHeader("Hi-K verdict", "The verdict of the Hi-K experts.", "stand of hypothesis"),
          ...shown.map((study) => cell(`${study.id}/hik_verdict`, study.hik.stand_of_hypothesis, null))),
        el("tr", {},
          rowHeader("Our reading", "This app's own reading of the evidence in the paper.", null),
          ...shown.map((study) => cell(`${study.id}/our_reading`, readingText(study), study.our_reading.status))),
        el("tr", {},
          rowHeader("Hi-K and our reading", "Flags a study where the two differ.", null),
          ...shown.map((study) => {
            const [text, cssClass] = agreement(study);
            return el("td", {}, el("span", { class: `agree ${cssClass}` }, text));
          })));
    }
    rowCount += rows.length;
    return rows.length ? el("tbody", {}, groupHeader(title, question, columns), ...rows) : null;
  });

  let lastBody;
  if (!state.diff) {
    lastBody = el("tbody", {},
      groupHeader("Hi-K coding", "How the Hi-K experts coded the study.", columns),
      ...HIK_ROWS.map(([property, label]) =>
        el("tr", {},
          rowHeader(label, null, null),
          ...shown.map((study) => cell(`${study.id}/hik_${property}`, study.hik[property], null)))));
    rowCount += HIK_ROWS.length;
  } else if (rowCount === 0) {
    lastBody = el("tbody", {}, el("tr", {}, el("td", { colspan: columns, class: "empty" },
      shown.length < 2
        ? "One study alone has no differences. Show two or three studies."
        : "No row is marked as different yet. A row gets a mark when a pair comparison names it.")));
  }

  document.getElementById("matrix-table").replaceChildren(
    el("table", { class: "matrix", style: `min-width: ${columns * 11}rem` },
      el("caption", { class: "visually-hidden" }, "Values of the studies, one row per property"),
      head, ...bodies, lastBody));

  document.getElementById("matrix-status").textContent =
    `Showing ${shown.length} of ${studies.length} studies and ${rowCount} ` +
    (state.diff ? "rows where the studies differ." : "rows.");
}

/** Draw the table and set the controls from the state. Call again after the state changes. */
export function refreshMatrix() {
  const shownIds = shownStudies(docs.studiesDoc.studies).map((study) => study.id);
  for (const box of document.querySelectorAll("#study-filter input")) {
    box.checked = shownIds.includes(box.value);
  }
  document.getElementById("diff-only").checked = state.diff;
  renderTable();
}

/** Build the two filters and draw the table. Call once. */
export function initMatrix(studiesDoc, comparisonsDoc) {
  docs = { studiesDoc, comparisonsDoc };
  registerSources(studiesDoc);

  const filter = document.getElementById("study-filter");
  filter.replaceChildren(...studiesDoc.studies.map((study) =>
    el("label", {}, el("input", { type: "checkbox", value: study.id }), " ", study.short_label)));

  filter.addEventListener("change", (event) => {
    const picked = [...filter.querySelectorAll("input:checked")].map((box) => box.value);
    if (picked.length === 0) {
      event.target.checked = true; // one study always stays
      return;
    }
    state.studies = picked.length === studiesDoc.studies.length ? null : picked;
    writeHash();
    refreshMatrix();
  });

  document.getElementById("diff-only").addEventListener("change", (event) => {
    state.diff = event.target.checked;
    writeHash();
    refreshMatrix();
  });

  refreshMatrix();
}
