# Invasional meltdown in three freshwater studies

An interactive app that compares how three freshwater studies read, measure and test one hypothesis from invasion biology.

Author: Hassan Hassanzadeh Aliabadi

## Live app

The live app is hosted on GitHub Pages: https://avtak.github.io/ecoaire-invasional-meltdown/

## Screenshots

1. **Comparison matrix** (H-O-C-E rows, study filters, and meaning-vs-measurement markers):

   ![Comparison matrix](docs/screenshots/1-comparison-matrix.png)

2. **Causal claim graphs** (constructs vs measured indicators, tested vs assumed links):

   ![Causal claim graphs](docs/screenshots/2-causal-graphs.png)

3. **Source popup** (checked status, page, section, verbatim quote, Copy quote and Copy link buttons):

   ![Source popup](docs/screenshots/3-source-popup.png)

## The hypothesis

**Invasional meltdown**, first proposed by Simberloff and Von Holle (1999).

In plain words: one non-native species makes it easier for another one to invade, or makes its impact stronger.

Hi Knowledge (Hi-K) defines it like this: "The presence of non-native species in an ecosystem facilitates invasion by additional species, increasing their likelihood of survival or ecological impact." ([data file of the Hi-K portal](https://v2020.hi-knowledge.org/invasion-biology/json/Biology_v1.json), entry `IM`)

The hypothesis and the expert coding of each study come from the Hi Knowledge (Hi-K) Invasion Biology hypothesis network: https://v2020.hi-knowledge.org/invasion-biology/ (sheet `Hi-K_Invasional_meltdown.xlsx`).

## The three studies

| Study | Reference | Licence | Hi-K row | Hi-K verdict |
|---|---|---|---|---|
| Burlakova 2014 | Burlakova LE et al. (2014) PLoS ONE 9(12): e114926. [doi:10.1371/journal.pone.0114926](https://doi.org/10.1371/journal.pone.0114926) | Public domain | 156 | Questioned |
| Beggel 2016 | Beggel S et al. (2016) BMC Ecology 16:32. [doi:10.1186/s12898-016-0088-6](https://doi.org/10.1186/s12898-016-0088-6) | CC BY | 207 | Supported |
| Wundrow 2012 | Wundrow EJ et al. (2012) PLoS ONE 7(10): e48444. [doi:10.1371/journal.pone.0048444](https://doi.org/10.1371/journal.pone.0048444) | CC BY | 119 | Undecided |

Why these three: all are freshwater studies, all are coded in the Hi-K sheet for invasional meltdown, and each has a different Hi-K verdict. They also use the hypothesis in different ways. Beggel and Burlakova read it as a joint impact of two invaders on native species. Wundrow reads it as help between the invaders themselves. Their methods differ too: a laboratory experiment, a field survey and a field experiment. All three papers are free to read.

## How to read the app

The app uses the four-part framework of the task, H-O-C-E:

- **H, Hypothesis:** what the study claims.
- **O, Operationalization:** how the claim is tested, and which variables are measured.
- **C, Context:** which ecological or experimental conditions matter.
- **E, Evidence:** whether the evidence supports the hypothesis, contradicts it, or neither.

The page has four parts:

1. **Overview.** The hypothesis, the rule that separates meaning from measurement, and one card for each pair of studies.
2. **Comparison.** A table with one column per study and one row per property. The first row holds each paper's own definition of invasional meltdown. The Hi-K verdict stands next to this repository's own reading, and a flag shows where they differ.
3. **Causal claims.** One graph per study, read from left to right. Each node shows the construct (the idea) on top and the measured indicator (the variable) below. A link carries a sign and, where needed, the stage or condition under which it holds. Two nodes can have several links, also in opposite directions.
4. **Source popup.** Select any cell or node to open a centered popup with its sources: every text passage, figure and table that backs the value, each with page, section, a short quote, the DOI link, and one-click Copy quote and Copy link buttons.

**Meaning or measurement?** Each claim is split into five parts: cause, effect, direction, scope and comparison group. They fill one sentence: *compared with [comparison group], [cause] changes [effect], [one way or both ways], at the level of [scope].*

- **Meaning difference:** the two claims need different concepts in this part.
- **Measurement difference:** the concept is the same, but the studies observe it in a different way: another indicator, another design, laboratory or field.
- **No difference:** the two claims agree in this part.

Opposite results are not a difference in meaning. They belong to Evidence. The place and the conditions of a study belong to Context.

**The result of a pair is counted, not set by hand.** The app counts the five parts and shows, for example, "Meaning differs in 2 of 5 parts". One label per pair would hide this, because every pair here differs in both ways.

**Three ways to explore.**

- **Filter by study.** Above the table, choose which of the three studies to show: one, two or all three.
- **Show only the differences.** Tick "Only rows where the studies differ". A row counts when a pair comparison marks one of its cells. Each such row carries a mark: a diamond with a solid border for a meaning difference, a circle with a dashed border for a measurement difference. With two studies shown, only the comparison of that pair counts.
- **Share a view.** The address bar always holds the current view: the studies shown, the difference filter and the open source. Copy it to share the view. Example: `#studies=beggel2016,wundrow2012&diff=1&source=beggel2016/h_cause`.

All controls work with the keyboard: Tab to move, Space to tick a box, Enter to open a cell or a node, Escape to close the drawer.

## Methodology

**Hypothesis and study selection.** I screened all 12 hypotheses in the Hi Knowledge (Hi-K) Invasion Biology network (1,187 total study entries; 10 of 12 Excel sheets download cleanly, while two return HTML pages instead of spreadsheets). I selected **invasional meltdown** (`IM`: 208 studies overall, 47 freshwater) because it offers the largest freshwater pool and a well-documented split in meaning between facilitation among invaders and synergistic impact on native species. Within Hi-K's weakest branch (`A <-> B`, where 40% of studies question the hypothesis), I selected three open-access freshwater papers that cover all three Hi-K verdicts (`Questioned`, `Supported`, `Undecided`) and three study designs: a field survey (Burlakova et al. 2014), a laboratory experiment (Beggel et al. 2016) and a field experiment (Wundrow et al. 2012).

**Structured extraction and schema.** Each paper is encoded under the task's H-O-C-E framework alongside its own definition of invasional meltdown (`h_definition`), a causal claim graph and a short reading beside the Hi-K verdict. Where a matching concept exists, field names reuse Open Research Knowledge Graph (ORKG) properties from comparison `R761065`, and hypothesis identifiers link to ORKG `R595475` and Wikidata `Q115322315`. Every extracted claim carries its PDF page, section, figure or table label, and a verbatim quote of at most 25 words. The JSON Schema files (schema/studies.schema.json and schema/comparisons.schema.json) define the target structured format for future automated extraction pipelines.

**Separating meaning from measurement.** Each study's claim is split into five parts: cause, effect, direction, scope and comparison group. A part counts as a **meaning difference** when the two claims require different concepts or ecological levels. It counts as a **measurement difference** when the concept is the same but observed through a different indicator, design or setting (lab versus field). Opposite empirical results belong to Evidence, and ecological conditions belong to Context. Rather than assigning one label per pair by hand, the app counts differences across all five parts automatically.

**Verification and limits.** All 104 records passed automated quote verification (`tools/quote_check.py`: 251 of 251 quotes and 61 of 61 figure and table labels), independent AI reviews, and full manual verification against the Hi-K portal and the three PDFs by Hassan Hassanzadeh Aliabadi (`104 checked`: `102 confirmed`, `2 corrected`, `0 rejected`). Limitations: three papers cannot summarize all 208 invasional meltdown studies, and distinguishing meaning from measurement still requires researcher judgment. Displaying every reading next to the Hi-K verdict with full provenance keeps those judgments inspectable.

## Data and schema

All content sits in two JSON files. The app only displays them.

| File | Content |
|---|---|
| `data/studies.json` | The hypothesis, the list of matrix rows (`fields`), and one record per study: citation, Hi-K coding, values, own reading, causal graph. |
| `data/comparisons.json` | One entry per pair of studies: a short summary and one entry per part of the claim. |
| `schema/studies.schema.json`, `schema/comparisons.schema.json` | JSON Schema (draft 2020-12) for the two files. |
| `tools/validate.py` | Checks both files against the schemas and counts placeholders, drafts and hand checks. |
| `tools/quote_check.py` | Checks every quote against the PDF of its paper. |

### Values, status and sources

Every value carries a `status` and a `provenance` list. One value can have several sources, for example a text passage, a figure and a table:

```json
{
  "value": "...",
  "status": "draft",
  "drafted_by": "AI: Claude Fable 5.2 (Anthropic)",
  "check": { "checked_by": "...", "result": "corrected", "note": "..." },
  "provenance": [
    { "kind": "text",   "page": 3, "section": "Methods", "figure_or_table": null,      "quote": "..." },
    { "kind": "figure", "page": 5, "section": "Results", "figure_or_table": "Fig. 2",  "quote": null },
    { "kind": "table",  "page": 6, "section": "Results", "figure_or_table": "Table 1", "quote": "..." }
  ]
}
```

- `value` is a short statement in this repository's own words. It is not a quote.

- `status` is `placeholder` (not filled), `draft` (filled, not yet checked by hand) or `checked` (checked against the paper by hand).
- A placeholder has the value `TODO: ...` and an empty `provenance` list. Any other value needs at least one source.
- Every source names `kind` (`text`, `figure` or `table`), `page` and `section`. A text source needs a `quote`. A figure or table source needs `figure_or_table`. A source can also hold a `url` to the passage.
- A quote has at most 25 words and is copied exactly from the paper. It can be a passage, a caption or one row of a table.
- `page` is the page number of the PDF file, counted from 1. In all three papers this is also the number printed on the page. The file states this rule once, in `page_convention`.
- `drafted_by` names who wrote the first version of a value, a person or a tool, for example `AI: Claude Fable 5.2 (Anthropic)`. A placeholder has none.
- `ai_review` is the optional record of a change made by a later AI pass: `by` and `change`. It is not a hand check, and the status stays `draft`.
- `check` is the record of the hand check of one value against the paper: `checked_by`, `result` and `note`. `result` is `confirmed` (the value and its sources were right), `corrected` (they were changed during the check) or `rejected` (the value does not hold and must be redone). The status `checked` needs a check record with the result `confirmed` or `corrected`, and such a record needs the status `checked`.
- `hypothesis.hik_definition` holds the Hi-K definition, copied exactly, with a `source` (`url` and `locator`).
- `our_reading` has four parts: `evidence` (`supports`, `contradicts`, `neutral` or `mixed`), `value` (says why, in a few sentences), `stand` (the same reading on the Hi-K scale: Supported, Undecided or Questioned) and `hik_note` (how the reading relates to the Hi-K verdict). The app compares `stand` with the Hi-K verdict and flags a difference.
- `h_definition` holds each paper's own definition of invasional meltdown. It is the first row of the matrix.
- `hik` holds the study's row in the Hi-K sheet. `outcome_of_interaction` is the cell text of the sheet column "Outcome of interaction", copied exactly.
- Property names follow the Open Research Knowledge Graph (ORKG) where a matching property exists, for example `stand of hypothesis`, `Type of interaction` and `Ecological Level of evidence`.

### Pair comparisons

```json
{
  "id": "beggel2016-burlakova2014",
  "studies": ["beggel2016", "burlakova2014"],
  "summary": "...",
  "status": "draft",
  "drafted_by": "AI: Claude Fable 5.2 (Anthropic)",
  "differences": [
    { "dimension": "cause", "type": "measurement", "note": "...", "status": "draft", "drafted_by": "AI: Claude Fable 5.2 (Anthropic)", "refs": ["beggel2016/h_cause", "burlakova2014/h_cause"] }
  ]
}
```

- `differences` has exactly five entries, one per part: `cause`, `effect`, `direction`, `scope`, `comparison_group`.
- `type` is `meaning`, `measurement`, `none` (the studies agree) or `null` (not filled). A placeholder entry has the type `null`, a note that starts with `TODO` and no refs.
- The summary and each of the five entries can carry `drafted_by` and `check`, with the same meaning as for a value.
- `refs` lists the matrix cells that back the entry, written as `studyId/fieldId`. A meaning or measurement entry needs at least one. These refs decide which matrix rows carry a difference mark.
- The file holds no final label. The app and the validator count the differences from the five entries.

### Causal graphs

```json
{
  "nodes": [
    { "id": "a", "role": "cause", "label": "Species A", "column": 0, "row": 0, "construct": "...", "indicator": "...", "status": "draft", "provenance": [] },
    { "id": "b", "role": "cause", "label": "Species B", "column": 1, "row": 0, "construct": "...", "indicator": "...", "status": "draft", "provenance": [] }
  ],
  "edges": [
    { "from": "a", "to": "b", "sign": "+", "label": "growth",        "tested": true, "status": "draft", "provenance": [] },
    { "from": "b", "to": "a", "sign": "-", "label": "establishment", "tested": true, "status": "draft", "provenance": [] }
  ]
}
```

- A node has a `role`: `cause`, `mechanism`, `effect`, `moderator` or `interaction` (two causes that act together). Several nodes can share a role. Each of them then needs a `label`.
- `column` and `row` place the node in the drawing, counted from 0. The app computes no layout. Columns read from left to right.
- An edge has `from`, `to`, a `sign` (`+` raises, `-` lowers, `0` no effect, `?` not filled) and `tested` (`true`, `false` or `null`).
- The optional `label` of an edge names the stage or condition under which the link holds, in at most 18 characters.
- An edge with a sign needs a `status` and at least one source in `provenance`. In the app, the list "Links as text" under each graph opens these sources. Nodes and edges can carry `drafted_by` and `check`.
- Two nodes can have up to four edges, in either direction. The app draws them side by side. Put two nodes with more than two edges in the same row, so their labels have room.

### The two tools

`tools/validate.py` needs the Python package `jsonschema`:

```
python3 tools/validate.py
python3 tools/validate.py --strict
```

It checks both files against their schemas and checks the references between them. It prints the number of placeholders, drafts and checked values, who drafted how many values, and how many hand checks ended as confirmed, corrected or rejected. It also prints how many parts differ in each pair. With `--strict` it fails while a placeholder, a draft or an edge without a sign remains.

`tools/quote_check.py` needs the program `pdftotext` (package `poppler-utils`) and the PDFs of the three papers. The PDFs are not in this repository. Download them from the DOIs above into one folder, under any file names:

```
python3 tools/quote_check.py /path/to/folder/with/the/pdfs
python3 tools/quote_check.py /path/to/folder/with/the/pdfs --verbose
```

It finds the PDF of each study by the DOI on its first page. For every source it reports whether the quote stands word for word on the stated page, and whether the figure or table label stands on that page. It fails if one does not. Three rules keep the comparison fair: runs of spaces and line breaks count as one space; a hyphen may be missing where the PDF text joins a word that is split at the end of a line; and a table row is read with the page layout kept, so its cells stay on one line. The output marks every quote that needed the second or third rule.

The quote check proves that a quote is in the paper on that page. It does not prove that the value is a fair reading of the quote. That is what the hand check is for.

### Extracted material

All extracted material sits in `data/studies.json`: short quotes with their page, and references to these figures and tables. No PDF and no copied figure is in this repository.

| Study | Text passages from pages | Tables | Figures |
|---|---|---|---|
| Burlakova 2014 | 1-4, 6-9, 11, 12, 14, 15 | 1, 2, 3 | 1, 2, 3 |
| Beggel 2016 | 1-9, 11, 12 | 2, 3, 4, 5 | 1, 2, 3, 4, 5 |
| Wundrow 2012 | 1-5, 7 | 1 | 1, 2, 3 |

## Run locally

No build step and no dependencies. Serve the folder and open the page:

```
python3 -m http.server 8000
```

Then open http://localhost:8000/ in a browser. Opening `index.html` as a file does not work, because browsers block the data files in that case.

## Validate

```
python3 -m pip install jsonschema
python3 tools/validate.py
```

The validator checks both data files against their schemas, checks that all ids and references exist, and counts the placeholders and drafts. It also prints how many of the five parts differ in each pair. Add `--strict` to fail while placeholders, drafts or edges without a sign remain. A GitHub Action runs the same check on every push and pull request (`.github/workflows/validate.yml`).

## AI-assisted tools disclosure

**Author role (Hassan Hassanzadeh Aliabadi):** Designed and orchestrated the end-to-end multi-model workflow, selected the hypothesis and three freshwater studies, iterated on the architecture and meaning-versus-measurement rule across multiple critique rounds, directed all UI and accessibility improvements (centered source popup, copy controls, card layout, readability fixes), set the schema, strict CI and licence rules, and verified all 104 records against the Hi Knowledge portal and the three PDFs by hand (`104 checked`: `102 confirmed`, `2 corrected`, `0 rejected`).

To avoid relying on a single LLM, I orchestrated separate drafting and independent read-only auditing passes across two model families (including subagent review), resolving every disagreement against the primary papers:

| Tool | Role under author orchestration |
|---|---|
| Claude (Anthropic: Fable 5.2, Opus 5.5) | Literature summaries, initial drafts of JSON records, causal graphs, pair comparisons, schemas, validation tools, and base application code. |
| Gemini (Google, in Antigravity: Carbon, Neon) | Initial open-access shortlist, independent read-only audits of code, schemas, quotes, and PDFs (including background subagent review), and author-directed UI and documentation edits. |

Each value names the tool that drafted it (`drafted_by`). Where a later AI pass changed a value or its sources, `ai_review` records what changed and why. Concrete errors caught during AI reviews and manual verification include:

- a first draft said that Burlakova 2014 has no water with a single invader; the paper samples three lakes with zebra mussels only (pooled with zebra-dominated waters);
- a draft counted opposite results as a difference in meaning instead of Evidence;
- a draft left out that the fish in Beggel 2016 also ate more of the invader in mixed tanks, and a later correction clarified how the 40-versus-20 starting counts affect percentages versus absolute counts;
- a draft graph showed two tested links to native plants in Wundrow 2012, whereas the paper tests one treatment factor;
- Burlakova 2014's citation lacked its subtitle, `burlakova2014/o_cause_indicator` carried a false `Meaning difference` badge in `beggel2016-burlakova2014`, and 3-line SVG graph labels clipped slightly before box height was increased.

## References

- Simberloff D, Von Holle B (1999) Positive interactions of nonindigenous species: invasional meltdown? Biological Invasions 1:21-32. [doi:10.1023/A:1010086329619](https://doi.org/10.1023/A:1010086329619)
- Burlakova LE et al. (2014) Competitive replacement of invasive congeners may relax impact on native species: Interactions among zebra, quagga, and native unionid mussels. PLoS ONE 9(12): e114926. [doi:10.1371/journal.pone.0114926](https://doi.org/10.1371/journal.pone.0114926)
- Beggel S et al. (2016) Synergistic impacts by an invasive amphipod and an invasive fish explain native gammarid extinction. BMC Ecology 16:32. [doi:10.1186/s12898-016-0088-6](https://doi.org/10.1186/s12898-016-0088-6)
- Wundrow EJ et al. (2012) Facilitation and competition among invasive plants: a field experiment with alligatorweed and water hyacinth. PLoS ONE 7(10): e48444. [doi:10.1371/journal.pone.0048444](https://doi.org/10.1371/journal.pone.0048444)
- Braga RR, Gómez-Aparicio L, Heger T, Vitule JRS, Jeschke JM (2018) Structuring evidence for invasional meltdown: broad support but with biases and gaps. Biological Invasions 20:923-936. [doi:10.1007/s10530-017-1582-2](https://doi.org/10.1007/s10530-017-1582-2)
- Hi Knowledge, Invasion Biology hypothesis network. https://v2020.hi-knowledge.org/invasion-biology/
- Open Research Knowledge Graph (ORKG), Invasional meltdown comparison (`R761065`). https://orkg.org/comparisons/R761065

## Licence

Source code in this repository is licensed under the **MIT License** (see [LICENSE](LICENSE)). The structured JSON data files in `data/` are licensed under **Creative Commons Attribution 4.0 International (CC BY 4.0)**. Short verbatim quotes from the three scientific publications and the Hi Knowledge definition remain under the licences of their original sources (Burlakova 2014: Public domain / CC0; Beggel 2016: CC BY; Wundrow 2012: CC BY).
