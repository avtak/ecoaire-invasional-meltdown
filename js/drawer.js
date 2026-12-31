// The source drawer (view 4).
//
// Every clickable cell or node carries a data-source-key attribute.
// The renderers register one "source" per key. A click looks the key up
// and shows the source in the <dialog>. The key is also written to the
// URL hash (js/state.js), so a link to one cell can be shared.

import { el, statusBadge, doiLink } from "./dom.js";
import { state, writeHash } from "./state.js";

const sources = new Map();
const copyTimers = new WeakMap();
let lastCopyMessage = "";
const KIND_LABELS = { text: "Text passage", figure: "Figure", table: "Table" };

function reportCopy(button, ok) {
  const tip = button.nextElementSibling;
  if (!tip) return;
  clearTimeout(copyTimers.get(button));
  button.removeAttribute("data-copied");
  button.removeAttribute("data-failed");
  let message = ok ? "Copied" : "Copy failed";
  if (message === lastCopyMessage) message += "\u00A0";
  lastCopyMessage = message;
  tip.textContent = "";
  void button.offsetWidth;
  button.setAttribute(ok ? "data-copied" : "data-failed", "");
  requestAnimationFrame(() => { tip.textContent = message; });
  copyTimers.set(button, setTimeout(() => {
    button.removeAttribute("data-copied");
    button.removeAttribute("data-failed");
    tip.textContent = "";
  }, 2000));
}

function resetCopy(button) {
  if (!button) return;
  clearTimeout(copyTimers.get(button));
  button.removeAttribute("data-copied");
  button.removeAttribute("data-failed");
  const tip = button.nextElementSibling;
  if (tip) tip.textContent = "";
}

async function copyText(button, text) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    reportCopy(button, true);
  } catch {
    reportCopy(button, false);
  }
}

/**
 * Register what the drawer shows for one key.
 * source = { title, value, status, rows: [[label, text]], provenance (optional list), links: [node] }
 */
export function registerSource(key, source) {
  sources.set(key, source);
}

const CHECK_RESULTS = { confirmed: "Confirmed", corrected: "Corrected", rejected: "Rejected" };

/** Rows that say who drafted a value and how its hand check went. item = any object with a status. */
export function reviewRows(item) {
  const rows = [];
  if (item.drafted_by) rows.push(["Drafted by", item.drafted_by]);
  if (item.check) {
    const note = item.check.note ? `: ${item.check.note}` : "";
    rows.push(["Hand check", `${CHECK_RESULTS[item.check.result]} by ${item.check.checked_by}${note}`]);
  } else if (item.drafted_by) {
    rows.push(["Hand check", "Not yet checked against the paper by hand."]);
  }
  return rows;
}

/**
 * Build a source from a value that has a provenance list (see schema/studies.schema.json).
 * extraRows = further [label, text] rows, shown before the paper.
 */
export function paperSource(study, title, value, item, extraRows = []) {
  const c = study.citation;
  return {
    title,
    value,
    status: item.status,
    rows: [
      ...extraRows,
      ...reviewRows(item),
      ["Paper", `${c.authors} (${c.year}) ${c.title}. ${c.journal} ${c.locator}`],
    ],
    provenance: item.provenance ?? [],
    links: [doiLink(c.doi)],
  };
}

/** One entry of a provenance list: a text passage, a figure or a table. */
function provenanceEntry(entry, index, count) {
  const rows = el("dl", { class: "source-rows" },
    el("dt", {}, "Page of the PDF"), el("dd", {}, String(entry.page)),
    el("dt", {}, "Section"), el("dd", {}, entry.section));
  if (entry.figure_or_table) rows.append(el("dt", {}, "Figure or table"), el("dd", {}, entry.figure_or_table));
  if (entry.quote) {
    const quoteId = `source-quote-${index}`;
    rows.append(
      el("dt", {}, "Quote"),
      el("dd", {},
        el("blockquote", { id: quoteId }, entry.quote),
        el("span", { class: "copy copy-inline" },
          el("button", {
            type: "button",
            class: "copy-button",
            command: "--copy",
            commandfor: quoteId,
            "aria-label": count > 1 ? `Copy quote ${index + 1} of ${count}` : null,
          }, "Copy quote"),
          el("span", { class: "copy-tip", role: "status" }))));
  }
  if (entry.url) rows.append(el("dt", {}, "Link"), el("dd", {}, el("a", { href: entry.url }, "Open in the paper")));

  return el("li", { class: `source-entry source-${entry.kind}` },
    el("h4", {}, `${index + 1} of ${count}: ${KIND_LABELS[entry.kind]}`),
    rows);
}

function show(key) {
  const source = sources.get(key);
  if (!source) return false;

  const rows = el("dl", { class: "source-rows" });
  for (const [label, text] of source.rows) {
    rows.append(el("dt", {}, label), el("dd", {}, String(text)));
  }
  rows.append(el("dt", {}, "Links"), el("dd", { class: "source-links" }, ...source.links));

  // Hi-K codings have no provenance list: their source is a sheet row, not a passage.
  let places = null;
  if (source.provenance) {
    const count = source.provenance.length;
    places = el("div", {},
      el("h3", {}, count === 1 ? "1 place in the paper" : `${count} places in the paper`),
      count === 0
        ? el("p", { class: "note" }, "No source recorded yet.")
        : el("ol", { class: "source-list" },
            ...source.provenance.map((entry, index) => provenanceEntry(entry, index, count))));
  }

  resetCopy(document.getElementById("drawer-copy-link"));

  const sep = source.title.indexOf(": ");
  const kickerEl = document.getElementById("drawer-kicker");
  const titleEl = document.getElementById("drawer-title");
  if (sep !== -1) {
    kickerEl.textContent = source.title.slice(0, sep);
    const label = source.title.slice(sep + 2);
    titleEl.textContent = label.charAt(0).toUpperCase() + label.slice(1);
  } else {
    kickerEl.textContent = "";
    titleEl.textContent = source.title;
  }
  document.getElementById("drawer-body").replaceChildren(el("div", {},
    el("p", { class: "source-value" }, source.value, " ", source.status ? statusBadge(source.status) : null),
    places,
    rows,
    el("p", { class: "note" }, "The address bar now holds a link to this view.")));

  const drawer = document.getElementById("drawer");
  if (!drawer.open) drawer.showModal(); // showModal traps focus and closes on Escape
  return true;
}

function open(key) {
  if (!show(key)) return;
  state.source = key;
  writeHash();
}

/** Make the drawer match state.source. Call after the URL hash was read. */
export function syncDrawer() {
  const drawer = document.getElementById("drawer");
  if (state.source && show(state.source)) {
    const opener = document.querySelector(`[data-source-key="${CSS.escape(state.source)}"]`);
    if (opener) opener.scrollIntoView({ block: "center" });
  } else {
    state.source = null;
    if (drawer.open) drawer.close();
  }
}

/** Wire up clicks and keys. Call once, after all sources are registered. */
export function initDrawer() {
  const drawer = document.getElementById("drawer");

  document.addEventListener("click", (event) => {
    const opener = event.target.closest("[data-source-key]");
    if (opener) open(opener.dataset.sourceKey);
  });

  // SVG nodes are not buttons, so Enter and Space need their own handler.
  document.addEventListener("keydown", (event) => {
    const isSvgButton = event.target.matches?.("g[data-source-key]");
    if (isSvgButton && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      open(event.target.dataset.sourceKey);
    }
  });

  document.getElementById("drawer-close").addEventListener("click", () => drawer.close());
  const copyLinkBtn = document.getElementById("drawer-copy-link");
  copyLinkBtn.addEventListener("click", () => copyText(copyLinkBtn, window.location.href));

  // Register only one copy handler path so a click never copies twice.
  if ("CommandEvent" in window) {
    document.addEventListener("command", (event) => {
      if (event.command === "--copy") copyText(event.source, event.target.innerText.trim());
    }, true);
  } else {
    document.addEventListener("click", (event) => {
      if (event.defaultPrevented) return;
      const btn = event.target.closest('button[command="--copy"]');
      if (!btn) return;
      const target = document.getElementById(btn.getAttribute("commandfor"));
      if (target) copyText(btn, target.innerText.trim());
    });
  }

  // Fallback light dismiss for browsers without closedby="any" (e.g. Safari).
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const outside = (e) => {
      const r = drawer.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    drawer.addEventListener("pointerdown", (e) => { pressedOutside = outside(e); });
    drawer.addEventListener("pointerup", (e) => { if (pressedOutside && outside(e)) drawer.close(); });
  }
  // Remove the source key from the URL when the drawer closes. The filters stay.
  drawer.addEventListener("close", () => {
    if (drawer.open) return; // it was opened again before this event arrived
    state.source = null;
    writeHash();
  });

  syncDrawer();
}
