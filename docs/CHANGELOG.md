# Changelog

## v6.0 - 30 Nov 2026
- **Several cohorts at once.** Students carry a leaving year; a **Cohort** selector sits beside School and Data drop. The importer recognises a "Leaving year" (or Cohort, Exam year, Academic year) column, or takes a typed year per file; drops from earlier cohorts are named with their year so they never mix. Each cohort's final results drop is found by name, by marking it, or as the last drop of a cohort that has left.
- **Long-term trends** page: every cohort at its results against DfE national results for the same summer (2019 to 2026 built in), with the current cohort's latest prediction; chart, headline table, plain-English direction of travel, subject-by-subject intake-adjusted results across cohorts with "below/above three years running" flags, gaps across cohorts against national gaps, and each school by cohort.
- **Longer-term view throughout**: Headlines ("the longer view" panel), Groups & gaps (gaps across cohorts), Trust comparison (each school by cohort with trend lines), Prediction accuracy (accuracy in each past year, and calibration from all years pooled), Inspection evidence (three years of results, as the IDSR shows), and every report (SLT, governors, disadvantaged, subject packs, inspection).
- **Subjects against national** page and panels: each subject compared with all entries nationally in the same year (DfE pupil-level subject results) and, more fairly, with the national average grade for students with the same KS2 starting point in that subject (DfE KS2–KS4 transition matrices 2023/24), optionally within the same disadvantage group; 95% margins; expected % 4+ and 7+ for the intake; students without KS2 placed by CAT4 percentile. In Subjects & classes, inspection evidence, subject packs, SLT and inspection reports, and Ask your data.
- **National benchmarks by year**: national headline figures follow each cohort's year (NB() / natFor()); the editable benchmarks remain the latest year.
- **How it compares** page: features and published prices for Sisra Analytics, FFT Aspire, 4Matrix, Alps Connect, GO 4 Schools, Arbor, Insight and Smartgrade, with a cost calculator by school size and an honest list of where paid tools are stronger. Also docs/COMPETITOR_COMPARISON.md.
- New subjects with national data: Statistics, Media Studies, Dance, Latin, Economics, Classical Civilisation, Sociology/Psychology, Film Studies, Ancient History, Engineering.
- Sample data now has four cohorts (2024–2026 results; 2027 current) with realistic missing KS2 for 2025 and 2026 leavers.
- tools/build_national.py regenerates app/js/national.js from DfE Explore Education Statistics.
- Fixed: chart lines that used an undefined colour variable now draw in grey.
- 49 unit tests; browser tests cover the new pages and importing a previous cohort.

## v5.3 - 30 Nov 2026
- **Results day** page: results against the last mock for the same students; whether headline results fell inside the likely ranges worked out from the mock; subject-by-subject change in average grade, 4+ and 5+; students whose Attainment 8 moved most; one-click "mark as exam results".
- **Grades by starting point** (transition grids) on Subjects & classes: any subject, by KS2 scaled-score band or CAT4 band, with average, 4+ and 5+ per band. Also in every subject leader pack.
- Subject packs now show "vs own average" for the subject and each class.
- Classes under 10 students flagged as small in the subject table.

## v5.2 - 30 Nov 2026
Gaps found in SISRA Analytics, FFT Aspire and the 2025 Ofsted framework, fixed locally:
- **Inspection evidence** page and A4 report: attainment against national averages in the order inspectors read the IDSR (disadvantaged vs national disadvantaged first, then vs national others), 95% margins so "above/below" is only claimed when larger than chance, gaps vs national gaps (disadvantage, gender, EAL, SEN support/EHCP), outcomes and attendance by group, auto-drafted strengths and points to explain. Included in the full pack.
- **Entries and data checks**: empty Attainment 8 slots with A8 lost, single-weighted English, grades missing since the last drop by class, missing targets/KS2/CAT4/attendance; CSV chase list. New quick list "Empty Attainment 8 slots".
- **What if?**: stackable scenarios (e.g. 20 maths 3s to 4s) showing the effect on A8, P8 and English and maths thresholds.
- **Vs own average** subject and class residuals (SISRA-style student residuals) that need no KS2 or CAT4; Headlines and reports fall back to them when most students have no baseline.
- **No-KS2 cohorts**: clear banner for 2025 and 2026 leavers (no KS2 tests in 2020/21, no DfE Progress 8); tiles say what is missing instead of "no earlier drop".
- National gaps added to benchmarks (EAL +3.1, girls +3.9, SEN support vs EHCP 19.6; DfE 2025/26).
- 37 unit tests (slot counts added).

## v5.1 - 30 Nov 2026
- Encrypted save and reopen (AES-256-GCM, PBKDF2-SHA256 600,000 iterations), on device or as a .cohortlens file.
- Target setting: DfE slot estimates + challenge level, keep-higher option, chance of reaching, apply/undo, CSV export for the MIS.
- Editable benchmarks: national figures and a loadable DfE estimates table.
- Performance: CAT8 now O(n log n); 12,000 students compute in 0.25 s (was 1.9 s); identical results.
- Accessibility: axe-core WCAG 2.2 AA audit, 0 violations on all views in light and dark; contrast-safe heat maps; keyboard-reachable scrolling tables.
- 34 calculation unit tests (tests/unit_tests.js).
- Version number shown in the app.
- Docs: product readiness list, DPIA template, user guide, third-party notices.

## v5 - 30 Nov 2026
- Redesign (audited for template tells): sidebar app shell, sticky scope bar with data and AI status, neutral surfaces, brand blue for actions (magenta now only means 'below'), segmented controls, refined KPI cards and tables.
- Reports rebuilt as A4 publications: cover with organisation branding and classification mark, executive summary, key-figure strip, numbered sections/tables with captions, Word-safe bar chart, notes and definitions, page numbers; print/save as PDF; report branding settings.
- One-click local AI kit (Windows .cmd + PowerShell, Mac .command, Linux .sh): asks, installs Ollama, pulls llama3.2:3b, serves the app on localhost:8765 and opens it with AI connected.
- App auto-detects Ollama on this computer; one-click 'Turn on'; in-app model downloads.
- Ask your data: plain-English questions answered by the local model from an aggregate fact sheet (previewable), multi-turn.
- Zero changes show neutral (no colour).

## v4 - 30 Nov 2026
- Self-contained: removed all Claude features and outside requests (Google Fonts replaced by system fonts; SheetJS bundled in app/vendor).
- Optional local AI (Ollama / OpenAI-compatible) with endpoint allow-list (localhost; on-site only when ticked; internet refused), PII guard, prompt preview, streaming, stop button.
- Built-in rule-based governors' summary on Headlines and in the governors' report; a local model can optionally rewrite it.
- Privacy & AI view with setup steps, protections list and a clear-data button; empty-data state.
- Offline single-file build (tools/build_single.py) with a Content-Security-Policy restricting connections to localhost.
- Browser downloads work outside sandboxed previews (Blob download), with clipboard fallback.
- Wording pass on interface text.

## v3 - 30 Nov 2026
- Split into files (index.html, app.css, js/core, demo, import, views, reports, main) for maintainability.
- Flexible import: CSV/TSV/semicolon/Excel, wide or long layouts, heading recognition, mapping review, multi-file merge, chronological drop sorting, Claude-assisted mapping (headings + masked examples only), data health checks.
- Grade chances and likely final ranges (replacing borderline lists); recalibration from own results.
- Accuracy view: exact/within-one/bias by subject and group, confusion matrix.
- Attendance analysis and persistent-absence group.
- Intervention impact view with matched comparison, CI and effect size.
- Automated reports: SLT data drop report, subject leader packs, disadvantaged pupils report, governors' summary (no names, optional Claude narrative), intervention impact, full pack; download as Word (.doc) or web page; optional auto-build after import.
- Small-group suppression (<5) and flags (<10).

## v2 - 30 Nov 2026
- DfE revised 2024 A8 estimates (34 PAGs) replace the illustrative curve; P8 elements; 95% CIs and bands.
- CAT8 (FFT Datalab method), CVA regression, attainment against intake, national 2025/26 benchmarks.
- Progress & context view; KS2 vs CAT4 agreement scatter.

## v1 - 30 Nov 2026
- Headlines, subjects & classes, groups & gaps, tracker, students (drill-down, CSV export), trust comparison, CSV import, Claude governors' summary.
