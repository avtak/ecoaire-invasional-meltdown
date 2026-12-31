#!/usr/bin/env python3
"""Check every quote in data/studies.json against the PDFs of the three papers.

Run:  python3 tools/quote_check.py /path/to/folder/with/the/pdfs
Add --verbose to list every quote, not only the failures.

The PDFs are not part of this repository. Download them from the DOIs in the README and
put them in one folder, under any file names. The tool finds the PDF of a study by the DOI
printed on its first page. It needs the program "pdftotext" (package poppler-utils).

For every provenance entry the tool reports one result:
  PASS    the quote stands word for word on the stated page
  FAIL    it does not
A figure or table entry is also checked for its label ("Fig. 2", "Table 3") on the stated page.

How a quote is compared with the page:
  - The page is the PDF page, counted from 1 (see page_convention in data/studies.json).
  - Runs of spaces and line breaks count as one space.
  - A hyphen may be missing in the PDF text, or be followed by a space, because pdftotext
    joins words that are split at the end of a line ("three-meter" becomes "threemeter").
    Results that needed this rule are marked "hyphen".
  - Each page is read twice: in reading order, and with the page layout kept. The second way
    keeps the cells of a table row on one line, so one table row can be quoted. Results that
    needed it are marked "layout".
Nothing else is changed: spelling, symbols and numbers must match the PDF text.

The exit code is 1 if any entry fails, so the tool can run in a script.
"""

import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def pdf_pages(pdf, layout):
    """The text of each page of a PDF, as a list. Index 0 is page 1."""
    command = ["pdftotext", "-enc", "UTF-8"] + (["-layout"] if layout else []) + [str(pdf), "-"]
    try:
        text = subprocess.run(command, capture_output=True, check=True).stdout.decode("utf-8", "replace")
    except FileNotFoundError:
        sys.exit("The program 'pdftotext' is missing. Install the package poppler-utils.")
    except subprocess.CalledProcessError as error:
        sys.exit(f"pdftotext failed on {pdf}: {error.stderr.decode('utf-8', 'replace').strip()}")
    return text.split("\f")


def squeeze(text):
    """One space for every run of white space. Ligatures such as 'fi' become plain letters."""
    return re.sub(r"\s+", " ", unicodedata.normalize("NFKC", text)).strip()


def quote_pattern(quote):
    """A pattern that matches the quote, with a free choice at every hyphen and space."""
    parts = []
    for char in squeeze(quote):
        if char == "-":
            parts.append(r"(?:-\s?)?")
        elif char == " ":
            parts.append(r"\s?(?:-\s)?")  # also a word split by a hyphen at the end of a line
        else:
            parts.append(re.escape(char))
    return re.compile("".join(parts))


def find_quote(quote, pages):
    """Return how the quote was found on the page ("exact", "hyphen", "layout", "layout, hyphen") or None.

    pages = (reading-order text, layout text) of one page, both squeezed.
    """
    wanted = squeeze(quote)
    pattern = quote_pattern(quote)
    for text, mode in zip(pages, ("", "layout")):
        if wanted in text:
            return mode or "exact"
    for text, mode in zip(pages, ("hyphen", "layout, hyphen")):
        if pattern.search(text):
            return mode
    return None


def find_pdfs(folder, studies):
    """Map each study id to its PDF, found by the DOI on the first page."""
    found = {}
    for pdf in sorted(folder.glob("*.pdf")):
        first_page = re.sub(r"\s+", "", pdf_pages(pdf, layout=False)[0]).lower()
        for study in studies:
            if study["citation"]["doi"].lower() in first_page:
                found.setdefault(study["id"], pdf)
    return found


def entries(study):
    """Yield (where, provenance entry) for every source of one study."""
    for field_id, item in study["values"].items():
        for index, source in enumerate(item["provenance"]):
            yield f"values/{field_id}/{index}", source
    for index, source in enumerate(study["our_reading"]["provenance"]):
        yield f"our_reading/{index}", source
    for node in study["causal_graph"]["nodes"]:
        for index, source in enumerate(node["provenance"]):
            yield f"node {node['id']}/{index}", source
    for edge in study["causal_graph"]["edges"]:
        name = f"edge {edge['from']}->{edge['to']}" + (f" ({edge['label']})" if "label" in edge else "")
        for index, source in enumerate(edge.get("provenance", [])):
            yield f"{name}/{index}", source


def main():
    arguments = [a for a in sys.argv[1:] if not a.startswith("--")]
    verbose = "--verbose" in sys.argv[1:]
    if len(arguments) != 1 or not Path(arguments[0]).is_dir():
        sys.exit("Usage: python3 tools/quote_check.py /path/to/folder/with/the/pdfs [--verbose]")

    with open(ROOT / "data" / "studies.json", encoding="utf-8") as handle:
        studies = json.load(handle)["studies"]
    pdfs = find_pdfs(Path(arguments[0]), studies)

    quotes = passed = labels = labels_passed = 0
    by_mode = {}
    failures = []
    for study in studies:
        sid = study["id"]
        if sid not in pdfs:
            failures.append(f"{sid}: no PDF in the folder shows the DOI {study['citation']['doi']} on its first page")
            continue
        pages = list(zip((squeeze(p) for p in pdf_pages(pdfs[sid], layout=False)),
                         (squeeze(p) for p in pdf_pages(pdfs[sid], layout=True))))
        print(f"{sid}: {pdfs[sid].name}, {len(pages) - 1} pages")

        for where, source in entries(study):
            page = source["page"]
            place = f"{sid}: {where}: page {page}"
            if not isinstance(page, int) or not 1 <= page <= len(pages):
                failures.append(f"FAIL  {place}: no such page in the PDF")
                continue
            if source["quote"]:
                quotes += 1
                mode = find_quote(source["quote"], pages[page - 1])
                if mode:
                    passed += 1
                    by_mode[mode] = by_mode.get(mode, 0) + 1
                    if verbose:
                        print(f"  PASS ({mode})  {where}: page {page}: {source['quote']}")
                else:
                    elsewhere = [n + 1 for n, other in enumerate(pages) if find_quote(source["quote"], other)]
                    hint = f" (found on page {', '.join(map(str, elsewhere))})" if elsewhere else ""
                    failures.append(f"FAIL  {place}: quote not on this page{hint}: {source['quote']}")
            if source["figure_or_table"]:
                labels += 1
                if any(squeeze(source["figure_or_table"]) in text for text in pages[page - 1]):
                    labels_passed += 1
                else:
                    failures.append(f"FAIL  {place}: the label '{source['figure_or_table']}' is not on this page")

    print("\n".join(failures))
    modes = ", ".join(f"{count} {mode}" for mode, count in sorted(by_mode.items()))
    print(f"Quotes: {passed} of {quotes} stand word for word on the stated page ({modes}).")
    print(f"Figure and table labels: {labels_passed} of {labels} stand on the stated page.")
    if failures:
        sys.exit(f"FAILED: {len(failures)} entr{'y' if len(failures) == 1 else 'ies'} did not pass.")
    print("OK: every quote and every label passed.")


if __name__ == "__main__":
    main()
