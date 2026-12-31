#!/usr/bin/env python3
"""Validate the data files of this repository.

Run from anywhere:  python3 tools/validate.py
Add --strict to fail while placeholders or drafts remain (use it before a release).

Checks, in order:
  1. Each data file matches its JSON Schema (draft 2020-12).
  2. Cross-references: study ids, field ids, graph nodes and edges, quote length, comparison refs.
  3. Placeholders and drafts: counts them, and checks that "TODO" text and status "placeholder" always go together.
  4. Hand checks: counts the values with a check record and the corrections, and checks that
     status "checked" and a check record always go together.

It also prints who drafted the values, and how many of the five parts of the claim differ in each pair.
The quotes themselves are checked against the PDFs by tools/quote_check.py.
"""

import json
import sys
from pathlib import Path

try:
    from jsonschema import Draft202012Validator
except ImportError:
    sys.exit("The 'jsonschema' package is missing. Install it with:  python3 -m pip install jsonschema")

ROOT = Path(__file__).resolve().parent.parent
MAX_QUOTE_WORDS = 25
MAX_EDGES_PER_NODE_PAIR = 4  # more do not fit side by side in the drawing
DIMENSIONS = ["cause", "effect", "direction", "scope", "comparison_group"]


def load(relative_path):
    with open(ROOT / relative_path, encoding="utf-8") as handle:
        return json.load(handle)


def schema_errors(data, schema, file_name):
    """Return one readable line per schema violation."""
    validator = Draft202012Validator(schema)
    lines = []
    for error in sorted(validator.iter_errors(data), key=lambda e: list(e.absolute_path)):
        where = "/".join(str(part) for part in error.absolute_path) or "(root)"
        lines.append(f"{file_name}: {where}: {error.message}")
    return lines


def walk(node, path=""):
    """Yield (path, dict) for every object in a JSON document."""
    if isinstance(node, dict):
        yield path, node
        for key, child in node.items():
            yield from walk(child, f"{path}/{key}")
    elif isinstance(node, list):
        for index, child in enumerate(node):
            yield from walk(child, f"{path}/{index}")


def status_check(data, file_name, errors):
    """Count placeholders and drafts. "TODO" text must sit in an object with status "placeholder", and the reverse."""
    placeholders = drafts = 0
    for path, obj in walk(data):
        has_todo = any(isinstance(v, str) and v.startswith("TODO") for v in obj.values())
        status = obj.get("status")
        if status == "draft":
            drafts += 1
        if status == "placeholder":
            placeholders += 1
            if not has_todo:
                errors.append(f"{file_name}: {path}: status is 'placeholder' but no text starts with TODO")
        elif has_todo:
            errors.append(f"{file_name}: {path}: text starts with TODO but status is not 'placeholder'")
    return placeholders, drafts


def check_records(data, file_name, errors):
    """Count who drafted what and how far the hand check is.

    A value is any object with a status and a drafted_by. Its optional check record says who
    checked it and with what result. Status "checked" needs a check record with the result
    confirmed or corrected, and such a record needs the status "checked".
    """
    counts = {"drafted": {}, "checked": 0, "confirmed": 0, "corrected": 0, "rejected": 0}
    for path, obj in walk(data):
        status = obj.get("status")
        if status is None:
            continue
        author = obj.get("drafted_by")
        if author:
            counts["drafted"][author] = counts["drafted"].get(author, 0) + 1
            if status == "placeholder":
                errors.append(f"{file_name}: {path}: a placeholder cannot have 'drafted_by'")
        check = obj.get("check")
        if check:
            counts[check["result"]] += 1
        accepted = bool(check) and check["result"] in ("confirmed", "corrected")
        if status == "checked":
            counts["checked"] += 1
            if not accepted:
                errors.append(f"{file_name}: {path}: status is 'checked' but there is no check record "
                              "with the result confirmed or corrected")
        elif accepted:
            errors.append(f"{file_name}: {path}: the check record says {check['result']} but the status is '{status}'")
    return counts


def graph_checks(study, errors):
    """Check one causal graph. Returns the number of edges without a sign."""
    sid = study["id"]
    nodes = study["causal_graph"]["nodes"]
    edges = study["causal_graph"]["edges"]
    node_ids = [node["id"] for node in nodes]
    if len(node_ids) != len(set(node_ids)):
        errors.append(f"studies.json: {sid}: duplicate node id in causal_graph")

    places = [(node["column"], node["row"]) for node in nodes]
    if len(places) != len(set(places)):
        errors.append(f"studies.json: {sid}: two nodes share the same column and row")

    roles = [node["role"] for node in nodes]
    for node in nodes:
        if roles.count(node["role"]) > 1 and "label" not in node:
            errors.append(f"studies.json: {sid}: node '{node['id']}' shares its role, so it needs a 'label'")

    per_pair = {}
    for edge in edges:
        if edge["from"] not in node_ids or edge["to"] not in node_ids:
            errors.append(f"studies.json: {sid}: edge {edge['from']} -> {edge['to']} names an unknown node")
        if edge["from"] == edge["to"]:
            errors.append(f"studies.json: {sid}: edge {edge['from']} -> {edge['to']} links a node to itself")
        pair = frozenset((edge["from"], edge["to"]))
        per_pair[pair] = per_pair.get(pair, 0) + 1

        # An edge with a sign is a claim about the paper, so it needs a status and a source.
        name = f"edge {edge['from']} -> {edge['to']}" + (f" ({edge['label']})" if "label" in edge else "")
        if edge["sign"] != "?":
            if edge.get("status") in (None, "placeholder") or not edge.get("provenance"):
                errors.append(f"studies.json: {sid}: {name} has a sign, so it needs a status and at least one source")
        elif edge.get("status", "placeholder") != "placeholder" or edge.get("provenance"):
            errors.append(f"studies.json: {sid}: {name} has no sign, so it cannot have a status or a source yet")

    for pair, count in per_pair.items():
        if count > MAX_EDGES_PER_NODE_PAIR:
            errors.append(f"studies.json: {sid}: more than {MAX_EDGES_PER_NODE_PAIR} edges between {' and '.join(sorted(pair))}")

    return sum(1 for edge in edges if edge["sign"] == "?")


def part_counts(pair):
    """How many of the five parts differ, and how. Same rule as js/contrast.js."""
    types = [difference["type"] for difference in pair["differences"] if difference["type"] is not None]
    return {"meaning": types.count("meaning"), "measurement": types.count("measurement"),
            "none": types.count("none"), "compared": len(types)}


def cross_checks(studies_doc, comparisons_doc, errors):
    """Checks a JSON Schema cannot express. Returns the number of graph edges without a sign."""
    field_ids = [field["id"] for field in studies_doc["fields"]]
    study_ids = [study["id"] for study in studies_doc["studies"]]
    unsigned_edges = 0

    for ids, what in ((field_ids, "field"), (study_ids, "study")):
        if len(ids) != len(set(ids)):
            errors.append(f"studies.json: duplicate {what} id")

    for study in studies_doc["studies"]:
        if sorted(study["values"]) != sorted(field_ids):
            errors.append(f"studies.json: {study['id']}: 'values' must have exactly one entry per field id")
        unsigned_edges += graph_checks(study, errors)

    # Every quote stays short, whatever kind of source it belongs to.
    for path, obj in walk(studies_doc):
        provenance = obj.get("provenance")
        if not isinstance(provenance, list):
            continue
        for index, source in enumerate(provenance):
            if len((source.get("quote") or "").split()) > MAX_QUOTE_WORDS:
                errors.append(f"studies.json: {path}/provenance/{index}: quote is longer than {MAX_QUOTE_WORDS} words")

    for pair in comparisons_doc["pairs"]:
        for sid in pair["studies"]:
            if sid not in study_ids:
                errors.append(f"comparisons.json: {pair['id']}: unknown study id '{sid}'")
        if sorted(d["dimension"] for d in pair["differences"]) != sorted(DIMENSIONS):
            errors.append(f"comparisons.json: {pair['id']}: 'differences' must name each of the five parts once")
        for difference in pair["differences"]:
            for ref in difference["refs"]:
                sid, _, field_id = ref.partition("/")
                if sid not in pair["studies"] or field_id not in field_ids:
                    errors.append(f"comparisons.json: {pair['id']}: ref '{ref}' is not a matrix cell of this pair")

    return unsigned_edges


def main():
    strict = "--strict" in sys.argv[1:]
    studies_doc = load("data/studies.json")
    comparisons_doc = load("data/comparisons.json")

    errors = schema_errors(studies_doc, load("schema/studies.schema.json"), "studies.json")
    errors += schema_errors(comparisons_doc, load("schema/comparisons.schema.json"), "comparisons.json")
    if errors:
        # The later checks assume the documents have the right shape, so stop here.
        print("\n".join(errors))
        sys.exit(f"FAILED: {len(errors)} schema error(s).")

    unsigned_edges = cross_checks(studies_doc, comparisons_doc, errors)
    placeholders_s, drafts_s = status_check(studies_doc, "studies.json", errors)
    placeholders_c, drafts_c = status_check(comparisons_doc, "comparisons.json", errors)
    records_s = check_records(studies_doc, "studies.json", errors)
    records_c = check_records(comparisons_doc, "comparisons.json", errors)
    if errors:
        print("\n".join(errors))
        sys.exit(f"FAILED: {len(errors)} error(s).")

    print(f"studies.json: schema valid, {placeholders_s} placeholder(s), {drafts_s} draft(s), "
          f"{records_s['checked']} checked, {unsigned_edges} graph edge(s) without a sign")
    print(f"comparisons.json: schema valid, {placeholders_c} placeholder(s), {drafts_c} draft(s), "
          f"{records_c['checked']} checked")

    authors = {}
    for records in (records_s, records_c):
        for author, count in records["drafted"].items():
            authors[author] = authors.get(author, 0) + count
    for author, count in sorted(authors.items()):
        print(f"  drafted by {author}: {count} value(s)")
    totals = {key: records_s[key] + records_c[key] for key in ("checked", "confirmed", "corrected", "rejected")}
    print(f"  hand check: {totals['checked']} value(s) checked "
          f"({totals['confirmed']} confirmed, {totals['corrected']} corrected), {totals['rejected']} rejected")
    for pair in comparisons_doc["pairs"]:
        counts = part_counts(pair)
        print(f"  {pair['id']}: meaning differs in {counts['meaning']}, measurement in {counts['measurement']}, "
              f"no difference in {counts['none']} ({counts['compared']} of {len(DIMENSIONS)} parts compared)")

    placeholders = placeholders_s + placeholders_c
    drafts = drafts_s + drafts_c
    remaining = f"{placeholders} placeholder(s), {drafts} draft(s) and {unsigned_edges} unsigned edge(s) remain."
    if placeholders == 0 and drafts == 0 and unsigned_edges == 0:
        print("OK: both data files are valid and complete.")
    elif strict:
        sys.exit(f"FAILED (--strict): both files are valid, but {remaining}")
    else:
        print(f"OK (draft): both data files are valid. {remaining}")


if __name__ == "__main__":
    main()
