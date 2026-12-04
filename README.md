# Cohort Lens

A free, browser-only analytics tool that turns GCSE (Key Stage 4) assessment data into progress measures, group gaps and reports. It runs on your own computer: nothing is uploaded, and every figure can be traced to a published method.

![Headlines view with the finding first, key measures and subject residuals, on synthetic data](docs/screenshots/01-headlines.png)

*All screenshots use the built-in synthetic sample data: four fictional schools (Fictional School A to D), pupils shown only as codes. Regenerate them with `python3 tools/take_screenshots.py`.*

<table>
<tr>
<td width="50%"><img src="docs/screenshots/02-headlines-dark.png" alt="Headlines view in dark mode"><br><sub>Dark mode follows the system setting.</sub></td>
<td width="50%"><img src="docs/screenshots/03-subjects.png" alt="Subjects and classes view"><br><sub>Subjects and classes, with grades against expectation.</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/04-groups-and-gaps.png" alt="Groups and gaps view"><br><sub>Groups and gaps, compared with national figures.</sub></td>
<td width="50%"><img src="docs/screenshots/05-students.png" alt="Student list showing student codes only"><br><sub>Student lists use codes only. No names appear in the sample data.</sub></td>
</tr>
</table>

<img src="docs/screenshots/06-phone.png" alt="Headlines view at phone width" width="260">

## Problem

Schools and academy trusts in England pay for subscription analytics tools to answer the same recurring questions after each assessment point: how are pupils doing against national benchmarks, which groups are falling behind, and are interventions working. Those tools hold pupil data on someone else's servers, which adds a data protection burden for every school that uses them.

## What I built

A single-page app (plain HTML, CSS and JavaScript, no framework, no server) that:

- imports almost any CSV or Excel export, recognising the columns automatically
- calculates Attainment 8 and Progress 8 using the Department for Education's published estimates, with confidence intervals
- compares results with national figures for 2019 to 2026, by subject, and for pupils with the same starting points
- shows groups and gaps, trends across cohorts, target setting, what-if scenarios and intervention impact
- produces written reports (Word, PDF or web page)
- saves work as an AES-256-GCM encrypted file, on the device only
- optionally rewrites summaries with a small language model running on the same computer, with a guard that blocks any prompt containing a pupil's name or ID

It loads with four **fictional** schools (Fictional School A to D) and about 2,500 synthetic pupils so every page has something to show. The sample data is produced by a seeded generator (`app/js/demo.js`). Pupils appear only as codes (for example S0001), never as names, and no real school, trust or pupil is named anywhere. No real pupil or school data is in this repository.

## How it fits a change programme

It is the measurement layer for a school or trust improvement effort: one agreed set of definitions, run the same way at every data drop, with the working visible. Because it needs no installation or data-sharing agreement, it can be trialled in a single department before anyone commits to a rollout.

## What it shows

- **Product ownership:** a tool defined from user needs, with a user guide, import specification, DPIA template and a changelog.
- **Privacy by design:** processing on the device, a Content-Security-Policy that blocks outside connections in the offline build, encrypted saves, and a local-only AI option.
- **Tested calculations:** 49 automated unit tests check the calculations against the DfE's published figures and hand-worked examples. Browser tests check every view at desktop and phone widths, the importer, and the AI safeguards.
- **AI-assisted building:** built with an LLM as pair-programmer, with the tests deciding what counts as working.

## Demo link

Live demo, synthetic data only: https://mleswell-ai.github.io/cohort-lens/

To run it locally, open `app/index.html` in Chrome or Edge, or build the single offline file (below).

## Run the tests

```
node tests/unit_tests.js                                   # calculations, no browser needed
pip install playwright && python3 tests/run_tests.py       # every view, importer (set CHROME_PATH if needed)
python3 tools/build_single.py && python3 tests/test_local_ai.py   # offline build and local-AI safeguards
```

Results on the version in this repository: 49 of 49 unit tests pass; the browser tests pass for every view at 1440 px and 390 px and for the importer; the 11 local-AI safeguard checks pass. These were run in Chrome only.

## Build the offline file

`python3 tools/build_single.py` writes `dist/cohort-lens-offline.html`, a single file with a Content-Security-Policy that blocks every connection except to the same computer. The launchers in `launcher/` expect this file, renamed `cohort-lens.html`, in the same folder. National benchmarks are regenerated with `python3 tools/build_national.py` (DfE Explore Education Statistics, Open Government Licence v3.0).

## Limits

- Not validated against real pupil data. A comparison with a paid tool on one real data drop has not been done.
- Tested in Chrome only. Safari and Firefox are untested.
- The Windows launcher has been reviewed but not run on real Windows hardware.
- Accessibility: an automated audit found no violations, but there has been no manual screen-reader or keyboard review.
- CAT8 and contextual value added are relative to the data loaded unless a national table is supplied; they are not the same as the published national measures.
- National figures for 2020 and 2021 reflect teacher or centre-assessed grades, and 2026 figures are provisional.
- Anyone using real pupil data should complete a data protection impact assessment first (template: `docs/DPIA_TEMPLATE.md`).

## Documents

`docs/USER_GUIDE.md`, `docs/METHODS_AND_EVIDENCE.md`, `docs/IMPORT_SPEC.md`, `docs/DPIA_TEMPLATE.md`, `docs/PRODUCT_READINESS.md`, `docs/CHANGELOG.md`, `docs/THIRD_PARTY_NOTICES.md`.

## Licence

MIT. Copyright 2026 mleswell-ai. Bundles SheetJS Community Edition (Apache-2.0); see `docs/THIRD_PARTY_NOTICES.md`.
