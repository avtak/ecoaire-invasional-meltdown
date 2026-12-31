// Two small helpers for building DOM nodes without innerHTML.
// Data from the JSON files only ever reaches the page as text.

const SVG_NS = "http://www.w3.org/2000/svg";

function build(node, attrs, children) {
  for (const [name, value] of Object.entries(attrs)) {
    if (value !== null && value !== undefined) node.setAttribute(name, value);
  }
  node.append(...children.filter((child) => child !== null && child !== undefined));
  return node;
}

/** el("p", { class: "note" }, "text", otherNode) */
export function el(tag, attrs = {}, ...children) {
  return build(document.createElement(tag), attrs, children);
}

/** Same as el, for SVG elements. */
export function svgEl(tag, attrs = {}, ...children) {
  return build(document.createElementNS(SVG_NS, tag), attrs, children);
}

/** A small badge that names the status of a value: placeholder, draft or checked. */
export function statusBadge(status) {
  const label = { placeholder: "Placeholder", draft: "Draft", checked: "Checked" }[status];
  return el("span", { class: `status status-${status}` }, label);
}

/** A link to a DOI. */
export function doiLink(doi) {
  return el("a", { href: `https://doi.org/${doi}` }, `doi:${doi}`);
}

/**
 * A tag that names a contrast. type is meaning, measurement, both or none.
 * Each type has its own shape and border (see css/style.css), not only its own colour.
 */
export function contrastTag(type, text) {
  return el("span", { class: `tag tag-${type}` }, text);
}
