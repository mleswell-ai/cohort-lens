# Methods and evidence

Each feature, how it is calculated, and the evidence behind it. Sources at the end. Last reviewed 30 November 2026.

## Headline measures

| Measure | Calculation | Source |
|---|---|---|
| Attainment 8 | English (best of language/literature, double-weighted only if both taken) + maths ×2 + best 3 EBacc slots (combined science fills two) + best 3 open slots | DfE secondary accountability measures guidance [1] |
| Progress 8 | (A8 − estimate for KS2 prior attainment group) ÷ 10; KS2 = mean of reading and maths scaled scores, rounded to 0.5 | DfE revised 2024 estimates, Annex J table 40 [1] |
| P8 elements | English (A8 element − estimate) ÷ 2; maths ÷ 2; EBacc ÷ 3; open ÷ 3 | DfE [1]; Sisra help pages describe the same split [2] |
| Confidence interval | 1.96 × national SD ÷ √n; SDs (revised 2024): P8 1.415869, English 1.613526, maths 1.4865, EBacc 1.636842, open 1.616183 | DfE table 32 [1] |
| Bands | Well above: P8 ≥ 0.5 and CI above 0. Above: CI above 0. Average: CI spans 0. Below/well below mirror | DfE performance-table banding |
| 4+/5+ English & maths | Best English grade and maths both at threshold | DfE [1] |
| EBacc entry | Kept for internal monitoring only; DfE removed EBacc performance measures from 2025/26 | DfE KS4 performance 2025/26 [3] |
| National benchmarks | 2025/26 provisional: A8 46.2; 5+ E&M 46.3%; disadvantaged A8 35.6 / 27.5%; non-disadvantaged 50.7 / 54.3% | DfE [3] |

Progress 8 was not published for 2024/25 or 2025/26 leavers (no KS2 tests in 2020 and 2021) and returns for 2026/27 [3][4].

## Context measures

- **CAT8**: FFT Education Datalab computed a Progress 8 proxy using mean CAT4 score in place of KS2, comparing each pupil's A8 with the mean of other pupils in the same CAT prior-attainment group; correlation with P8 at school level r = 0.66; caveat that CAT4 and KS2 are different tests [5]. Cohort Lens uses a leave-one-out window (±2 SAS points, widening to ±4, ±7, ±12 until ≥15 peers) within the loaded data, or a user-supplied national table.
- **CVA**: FFT's CVA compares attainment with pupils with similar starting points and characteristics (gender, ethnicity, FSM history, first language, SEN, school-level deprivation) [6]. Cohort Lens fits a smaller OLS model on the loaded data (baseline estimate, disadvantage, SEN support, EHCP, EAL, gender) and shows its coefficients for transparency. CVA shrinks contextual gaps by design; always show beside P8.
- **Attainment against intake**: mean CVA-expected A8 vs actual, per school (FFT's "contextualised attainment" idea [6]).
- **Disadvantaged vs national non-disadvantaged**: Ofsted's 2026 toolkit update asks whether disadvantaged pupils' progress is in line with non-disadvantaged pupils nationally and adds similar-schools comparisons [7].

## Evidence-based design choices

| Choice | Evidence |
|---|---|
| Grade chances and likely ranges instead of single predictions | Cambridge Assessment: about 44% of OCR GCSE forecast grades were exactly right in 2014 (47% in 2013); most were within one grade [8]. FFT Education Datalab (2025, 740 schools): cohort-level predictions close to results, but fewer than half of pupil-level predictions matched in most subjects; predictions usually slightly above results [9]. |
| No flight paths | Education Datalab found only about 1 in 10 pupils make "linear" progress across key stages [10]. |
| Accuracy view and self-calibration | Same evidence [8][9]; UCL CEPEO found high-attaining low-SES A-level students more likely to be under-predicted [11], so accuracy is broken down by group. |
| Attendance alongside outcomes | DfE: every extra day of absence linked to lower KS4 attainment after controlling for prior attainment and characteristics [12]; FFT: Y10–11 absence correlates about −0.4 with P8 [13]. Persistent absence = attendance under 90%. Presented as association, not cause. |
| Intervention impact with matched comparison | EEF evaluations use comparison groups and matching to estimate what would have happened without the intervention [14]; matching on the starting grade limits regression to the mean. |
| Data health warning above 3 drops a year | Making Data Work (Teacher Workload Advisory Group, accepted by DfE and Ofsted): no more than two or three attainment data collections a year [15][16]. |
| Small-group suppression (<5) and flags (<10) | Statistical reliability and privacy; mirrors DfE practice of suppressing small cells. |
| Tool is for leaders, not inspection | Ofsted stopped using schools' internal progress and attainment data in inspection under the 2019 framework [17]. |
| Disadvantaged report framed by the tiered approach | EEF Guide to the Pupil Premium: high-quality teaching, targeted academic support, wider strategies [18]. |

## Privacy and AI design

- UK GDPR data minimisation and integrity/confidentiality principles: no pupil data leaves the device; no third-party requests (Google Fonts can expose visitors' IP addresses to Google, so system fonts are used).
- AI is optional and local only. Endpoints are restricted in code (localhost; private network ranges only when explicitly allowed; internet refused) and, in the offline build, by Content-Security-Policy `connect-src`.
- Prompts contain aggregates or column headings only; each is previewed and scanned for every loaded student name and ID before sending.
- The governors' summary is rule-based (`narrative()`), so reports never depend on a model and every figure in them is traceable to a calculation.

## Sources

1. DfE, Secondary accountability measures 2024–25 guidance (Annex J table 40; table 32). https://assets.publishing.service.gov.uk/media/67508cf52956d2d4b1632afc/Secondary_accountability_measures_2024_-_2025_.pdf
2. Juniper Education, Sisra Analytics: How is Progress 8 calculated? https://help.junipereducation.org/hc/en-gb/articles/21500636435357
3. DfE, Key stage 4 performance 2025/26. https://explore-education-statistics.service.gov.uk/find-statistics/key-stage-4-performance/2025-26
4. Schools Week, No school progress measure for next two years. https://schoolsweek.co.uk/no-school-progress-measure-for-next-two-years
5. FFT Education Datalab, CAT4-based Progress 8 (CAT8). https://ffteducationdatalab.org.uk/?p=25012
6. FFT Education Datalab, Contextualising attainment without Key Stage 2 baselines (Nov 2025). https://ffteducationdatalab.org.uk/2025/11/contextualising-attainment-without-key-stage-2-baselines/
7. Schools Week, Ofsted: the key changes to school inspection from September 2026. https://schoolsweek.co.uk/ofsted-the-key-changes-to-school-inspection-from-september-2026/
8. Cambridge Assessment, Prediction is a difficult art (2015). https://www.cambridgeassessment.org.uk/news/prediction-is-a-difficult-art-cambridge-assessment-research-finds
9. FFT Education Datalab, predicted grades vs results (Dec 2025). https://ffteducationdatalab.org.uk/?p=25308
10. Education Datalab, linear progress analysis. https://ffteducationdatalab.org.uk/?p=13363
11. UCL IOE / CEPEO, Predicting A-level grades accurately (2020). https://www.ucl.ac.uk/ioe/news/2020/aug/predicting-level-grades-accurately-near-impossible-task
12. DfE, The link between absence and attainment at KS2 and KS4. https://explore-education-statistics.service.gov.uk/find-statistics/the-link-between-absence-and-attainment-at-ks2-and-ks4
13. FFT Education Datalab, The impact of absence on Progress 8 (2023). https://ffteducationdatalab.org.uk/2023/07/the-impact-of-absence-on-progress-8/
14. EEF, Evaluation glossary. https://educationendowmentfoundation.org.uk/projects-and-evaluation/evaluation/process-and-people/evaluation-glossary
15. DfE, Teacher workload advisory group report and government response. https://www.gov.uk/government/publications/teacher-workload-advisory-group-report-and-government-response
16. SecEd, Schools told to cut down data collection burden for teachers. https://www.sec-ed.co.uk/content/news/schools-told-to-cut-down-data-collection-burden-for-teachers
17. Ofsted, EIF 2019 consultation response. https://www.gov.uk/government/consultations/education-inspection-framework-2019-inspecting-the-substance-of-education/outcome/education-inspection-framework-2019-a-report-on-the-responses-to-the-consultation
18. EEF, Using Pupil Premium: research evidence. https://educationendowmentfoundation.org.uk/using-pupil-premium/use-reliable-research-evidence-to-support-your-strategy

## v6.0: long-term analysis and subjects against national

| Feature | Calculation | Source |
|---|---|---|
| National results by year | DfE KS4 accountability metrics, state-funded schools, 2018/19–2025/26 (A8, 4+/5+ English and maths, by disadvantage, sex and first language). Each cohort is compared with the year it left; cohorts still in school with the latest year | [19] |
| National subject results | Pupil-level GCSE results by subject, state-funded schools, 2018/19–2025/26: % of entrants at 9–4, 9–5, 9–7 (computed from counts, not the rounded percentages) | [20] |
| Intake-adjusted subject comparison | Each grade minus the national mean grade in that subject for pupils in the same KS2 band (optionally same disadvantage status); combined science double grades averaged (5-4 = 4.5). School figure = mean difference; 95% margin = 1.96 × √(mean within-band national variance) ÷ √n. Expected % 4+/7+ = mean of band probabilities | DfE KS2–KS4 transition matrices, GCSE subjects, 2023/24 [21]; the same approach as RAISEonline/ASCL subject value-added grids [22] |
| Students without KS2 | CAT4 mean placed at the same national percentile (SAS ~ N(100,15)) and mapped to the KS2 band holding that percentile of pupils nationally (cumulative shares from the transition matrices) | Assumption; flagged on screen when >30% of baselines come from CAT4 |
| Three-year patterns | A subject is flagged when its intake-adjusted difference is beyond the 95% margin in the same direction in each of the last three results years | Ofsted's IDSR presents three years of data [23] |
| Results basis for a cohort | The drop marked as results; else a drop named like results; else the last drop of a cohort that has left | Design choice |

Limitations: one year of transition matrices (2023/24) is used for every cohort, because 2024/25 and 2025/26 leavers have no KS2; national grading has been broadly stable since 2023, but 2022 and earlier were graded more generously, so older years' subject comparisons flatter results. Transition matrices are national, not similar-schools. Comparisons for cohorts still in school set teacher assessments against national results, so they run slightly high (predictions usually exceed results [9]).

19. DfE, KS4 accountability metrics by school type and pupil characteristics at national level (data set 313a7672-2177-455f-8620-df656d40338c). https://explore-education-statistics.service.gov.uk/data-catalogue/data-set/313a7672-2177-455f-8620-df656d40338c
20. DfE, KS4 subject entries and achievements by pupils at national level by characteristics (c878f3d6-a2d6-40e9-8ab9-13dd20d430b0). https://explore-education-statistics.service.gov.uk/data-catalogue/data-set/c878f3d6-a2d6-40e9-8ab9-13dd20d430b0
21. DfE, Key stage 2 to 4 transition matrices, GCSE subjects, 2023/24 (f65c2e07-a857-4245-b5ba-8effb0f89ba8). https://explore-education-statistics.service.gov.uk/data-catalogue/data-set/f65c2e07-a857-4245-b5ba-8effb0f89ba8
22. ASCL, Subject VA grid using transition matrices (notes). https://ascl.org.uk/ASCL/media/ASCL/detailed_notes_on_subject_va_grid_for_jun18_v11_-21feb19.pdf
23. Ofsted, School inspection data summary report (IDSR) guidance. https://www.gov.uk/guidance/school-inspection-data-summary-report-idsr-guide
