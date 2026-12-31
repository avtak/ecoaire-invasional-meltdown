// View 3: one causal claim graph per study, as a fixed SVG that reads left to right.
//
// Layout: every node names its own column and row in the data. Nothing is computed
// beyond that. Two nodes can have several links, also in opposite directions.
// Such links run side by side, each in its own lane, so all stay visible.
//
// Each node has two stacked boxes:
//   top    = construct (meaning):              rounded corners, solid line
//   bottom = measured indicator (measurement): square corners, dashed line

import { el, svgEl, statusBadge } from "./dom.js";
import { registerSource, paperSource } from "./drawer.js";

const NODE_W = 190;
const LABEL_H = 20;   // the role label above the two boxes
const BOX_H = 70;     // height of one box
const NODE_H = LABEL_H + 2 * BOX_H;
const GAP_X = 180;    // room between two columns, wide enough for a link label
const GAP_Y = 104;    // room between two rows, enough for two link labels
const PAD = 10;
const LANE = 26;      // distance between two links that join the same two nodes

const ROLE_LABELS = {
  cause: "Cause", mechanism: "Mechanism", effect: "Effect", moderator: "Moderator", interaction: "Interaction",
};
const SIGN_TEXT = { "+": "+", "-": "−", "0": "0", "?": "?" };
const SIGN_WORDS = { "+": "raises", "-": "lowers", "0": "has no effect on", "?": "has a link, not filled yet, to" };
const TESTED_WORDS = { true: "tested", false: "assumed", null: "not filled yet" };

/** The name of a node in headings and sentences: "Cause" or "Cause: water hyacinth". */
function nodeName(node) {
  return node.label ? `${ROLE_LABELS[node.role]}: ${node.label}` : ROLE_LABELS[node.role];
}

/** Top left corner of a node, from its column and row. */
function place(node) {
  return { x: PAD + node.column * (NODE_W + GAP_X), y: PAD + node.row * (NODE_H + GAP_Y) };
}

/** The rectangle of the two boxes of a node (without the role label above them). */
function boxesOf(node) {
  const { x, y } = place(node);
  return { left: x, right: x + NODE_W, top: y + LABEL_H, bottom: y + NODE_H };
}

/** Text that wraps inside an SVG box. foreignObject lets us use normal HTML for that. */
function boxText(x, y, kind, text) {
  return svgEl("foreignObject", { x, y, width: NODE_W, height: BOX_H },
    el("div", { class: "box-text" }, el("span", { class: "box-kind" }, kind), text));
}

function drawNode(node, key) {
  const { x, y } = place(node);
  const top = y + LABEL_H;
  return svgEl("g", {
      class: "node", role: "button", tabindex: "0", "data-source-key": key,
      "aria-label": `${nodeName(node)}. Construct: ${node.construct}. Measured indicator: ${node.indicator}. Open source.`,
    },
    svgEl("text", { x, y: y + 14, class: "role-label" }, nodeName(node)),
    svgEl("rect", { x, y: top, width: NODE_W, height: BOX_H, rx: 12, class: "box-construct" }),
    boxText(x, top, "Construct", node.construct),
    svgEl("rect", { x, y: top + BOX_H, width: NODE_W, height: BOX_H, class: "box-indicator" }),
    boxText(x, top + BOX_H, "Measured indicator", node.indicator));
}

/** How far a point inside a rectangle can move along (dx, dy) before it leaves the rectangle. */
function distanceToEdge(point, dx, dy, box) {
  const alongX = dx > 0 ? (box.right - point.x) / dx : dx < 0 ? (box.left - point.x) / dx : Infinity;
  const alongY = dy > 0 ? (box.bottom - point.y) / dy : dy < 0 ? (box.top - point.y) / dy : Infinity;
  return Math.min(alongX, alongY);
}

/**
 * Give every edge a lane. Edges that join the same two nodes, in either direction,
 * share one group and get the lanes 0, 1, 2, ... of that group.
 */
function assignLanes(edges) {
  const groups = new Map();
  for (const edge of edges) {
    const key = [edge.from, edge.to].sort().join(" ");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(edge);
  }
  const lanes = new Map();
  for (const group of groups.values()) {
    group.forEach((edge, index) => lanes.set(edge, { index, count: group.length }));
  }
  return lanes;
}

function drawEdge(edge, nodesById, lane, arrowId) {
  const fromBox = boxesOf(nodesById[edge.from]);
  const toBox = boxesOf(nodesById[edge.to]);
  const centre = (box) => ({ x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 });
  const a = centre(fromBox);
  const b = centre(toBox);

  // Unit vector from a to b.
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const dx = (b.x - a.x) / length;
  const dy = (b.y - a.y) / length;

  // Move the line sideways into its lane. The sideways direction must not depend on
  // the direction of the edge, or two opposite edges would land on the same lane.
  const flip = edge.from < edge.to ? 1 : -1;
  const shift = (lane.index - (lane.count - 1) / 2) * LANE * flip;
  for (const point of [a, b]) {
    point.x += -dy * shift;
    point.y += dx * shift;
  }

  // Start and end on the borders of the two nodes, not in their centres.
  const start = distanceToEdge(a, dx, dy, fromBox);
  const end = length - distanceToEdge(b, -dx, -dy, toBox) - 3;
  const x1 = a.x + dx * start, y1 = a.y + dy * start;
  const x2 = a.x + dx * end,   y2 = a.y + dy * end;

  // The sign sits on the middle of the line. On a steep line the labels of
  // neighbouring lanes would overlap there, so each lane gets its own height.
  const steep = Math.abs(dy) > Math.abs(dx);
  let along = 0.5;
  if (steep && lane.count > 1) {
    along = 0.3 + 0.4 * (lane.index / (lane.count - 1));
    if (flip === -1) along = 1 - along; // measured from the same end for both directions
  }
  const midX = x1 + (x2 - x1) * along;
  const midY = y1 + (y2 - y1) * along;

  const width = edge.label ? 28 + edge.label.length * 6.2 : 22;

  return svgEl("g", { class: "edge", "aria-hidden": "true" },
    svgEl("line", {
      x1, y1, x2, y2, "marker-end": `url(#${arrowId})`,
      class: edge.tested === true ? "edge-tested" : "edge-assumed",
    }),
    svgEl("rect", { x: midX - width / 2, y: midY - 10, width, height: 20, rx: 10, class: "sign-back" }),
    svgEl("text", { x: midX, y: midY + 4.5, class: "sign" },
      SIGN_TEXT[edge.sign],
      edge.label ? svgEl("tspan", { class: "edge-label" }, `\u00A0${edge.label}`) : null));
}

/** One link as a plain sentence. */
function edgeSentence(edge, nodesById) {
  return `${nodeName(nodesById[edge.from])} ${SIGN_WORDS[edge.sign]} ${nodeName(nodesById[edge.to])}` +
    (edge.label ? ` (${edge.label})` : "") + `. Link ${TESTED_WORDS[edge.tested]}.`;
}

/**
 * The same links as plain sentences, for screen readers and for small screens.
 * A link that has sources is a button that opens them in the source drawer.
 */
function edgeList(study, nodesById) {
  return el("ul", { class: "edge-list" }, ...study.causal_graph.edges.map((edge, index) => {
    const sentence = edgeSentence(edge, nodesById);
    if (!edge.status) return el("li", {}, sentence);
    const key = `${study.id}/edge_${index}`;
    registerSource(key, paperSource(study, `${study.short_label}: link ${index + 1}`, sentence, edge));
    return el("li", {},
      el("button", { type: "button", class: "ref", "data-source-key": key }, sentence),
      " ", statusBadge(edge.status));
  }));
}

function drawGraph(study) {
  const graph = study.causal_graph;
  const nodesById = Object.fromEntries(graph.nodes.map((node) => [node.id, node]));
  const lanes = assignLanes(graph.edges);

  const columns = Math.max(...graph.nodes.map((node) => node.column)) + 1;
  const rows = Math.max(...graph.nodes.map((node) => node.row)) + 1;
  const width = 2 * PAD + columns * NODE_W + (columns - 1) * GAP_X;
  const height = 2 * PAD + rows * NODE_H + (rows - 1) * GAP_Y;

  const arrowId = `arrow-${study.id}`; // ids must be unique on the page
  const arrow = svgEl("defs", {},
    svgEl("marker", { id: arrowId, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 8, markerHeight: 8, orient: "auto" },
      svgEl("path", { d: "M0,0 L10,5 L0,10 z", class: "arrow-head" })));

  const nodes = graph.nodes.map((node) => {
    const key = `${study.id}/node_${node.id}`;
    const value = `Construct: ${node.construct}. Measured indicator: ${node.indicator}.`;
    registerSource(key, paperSource(study, `${study.short_label}: ${nodeName(node)}`, value, node));
    return drawNode(node, key);
  });

  const allPlaceholders = graph.nodes.every((node) => node.status === "placeholder");

  return el("figure", { class: "graph" },
    el("figcaption", {}, study.short_label, " ", allPlaceholders ? statusBadge("placeholder") : null),
    el("div", { class: "scroll-x", role: "region", tabindex: "0", "aria-label": `Causal claim graph, ${study.short_label}` },
      svgEl("svg", { viewBox: `0 0 ${width} ${height}`, width, height, role: "group", "aria-label": `Causal claim of ${study.short_label}` },
        arrow,
        ...graph.edges.map((edge) => drawEdge(edge, nodesById, lanes.get(edge), arrowId)),
        ...nodes)),
    el("details", { open: "" }, el("summary", {}, "Links as text, with their sources"), edgeList(study, nodesById)));
}

export function renderGraphs(studies) {
  document.getElementById("graph-list").replaceChildren(...studies.map(drawGraph));
}
