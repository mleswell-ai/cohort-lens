# Product readiness: what a school-ready Cohort Lens needs

Status at v6.0 (30 November 2026). ✅ done · 🟡 partly done · ⬜ not started. "Owner" says who has to act. Items marked "trust" or "school" are for an adopting organisation.

## 1. Core function
| Need | Status | Notes |
|---|---|---|
| KS4 headline measures, Progress 8 with DfE estimates, elements, CIs, bands | ✅ | 34 unit tests against DfE figures and worked examples |
| Context lenses (CAT8, CVA, intake-adjusted attainment, national benchmarks) | ✅ | CAT8/CVA are trust-relative unless a national table is loaded |
| Subjects, classes, groups, gaps, trends, students, trust comparison | ✅ | |
| Prediction accuracy, intervention impact, attendance | ✅ | |
| Target setting with challenge levels, export for MIS | ✅ | v5.1 |
| Reports (SLT, subject packs, disadvantaged, governors, impact, full pack) | ✅ | Word, PDF, web page; branding |
| Import any CSV/Excel layout | ✅ | tested on SIMS-style wide, long semicolon and Excel files |
| Inspection evidence (Ofsted 2025 framework) | ✅ | v5.2: IDSR-order comparisons, gaps vs national, attendance, A4 report |
| Entries and data-quality checks | ✅ | v5.2 |
| What-if scenarios | ✅ | v5.2 |
| Results day analysis and transition grids | ✅ | v5.3 |
| Cohorts without KS2 (2025 and 2026 leavers) | ✅ | v5.2: own-average residuals, CAT8, clear messaging |
| Saving work between sessions | ✅ | v5.1: AES-256-GCM encrypted, on device or as a file |
| Several cohorts at once (Y10 and Y11, last year's results) | ✅ | v6.0: cohort selector, leaving year on import, long-term trends throughout |
| Subjects against national, allowing for intake | ✅ | v6.0: DfE transition matrices and national subject results 2019–2026 |
| Competitor comparison with prices | ✅ | v6.0: How it compares page; docs/COMPETITOR_COMPARISON.md (recheck prices each spring) |
| KS3 and KS5 (A level value added) | ⬜ | Larger piece of work |
| Updating benchmarks without a new release | ✅ | v5.1: editable national figures; load new DfE estimates CSV |

## 2. Quality and reliability
| Need | Status | Notes |
|---|---|---|
| Automated tests | ✅ | Browser smoke and import tests, local-AI safeguard tests, calculation unit tests |
| Accessibility (WCAG 2.2 AA) | 🟡 | Automated axe-core audit: 0 violations on all 14 views, light and dark. Still needs a manual screen-reader and keyboard review |
| Windows launcher tested on real hardware | ⬜ | Owner: maintainer. Reviewed but not run (no Windows in the build environment) |
| Browser support | 🟡 | Built for current Chrome and Edge (school default). Safari and Firefox untested |
| Versioning and release notes | ✅ | Version shown in the sidebar; CHANGELOG |
| Update mechanism | ⬜ | Today: replace the HTML file. Option: hosted version on the trust intranet |

## 3. Data protection and security
| Need | Status | Notes |
|---|---|---|
| No uploads, no third-party requests | ✅ | Enforced by CSP in the offline build |
| Encryption at rest for saved work | ✅ | PBKDF2-SHA256 600,000 iterations + AES-256-GCM |
| Local-only AI with PII guard | ✅ | Tested: internet blocked, names and IDs blocked, prompts previewed |
| DPIA | 🟡 | Template drafted in docs/DPIA_TEMPLATE.md. Owner: trust DPO to complete and approve |
| Privacy notice wording for staff and parents | 🟡 | Suggested wording in the DPIA template |
| Retention and deletion | ✅ | Data clears on reload; saved copy deletable; files under school control |
| Independent security review / penetration test | ⬜ | Recommended before trust-wide rollout |
| Code signing of launchers | ⬜ | Owner: IT. Avoids SmartScreen/Gatekeeper warnings; or deploy Ollama centrally (Intune/winget) |

## 4. Product, legal and support
| Need | Status | Notes |
|---|---|---|
| User guide | ✅ | docs/USER_GUIDE.md |
| Third-party notices | ✅ | docs/THIRD_PARTY_NOTICES.md (SheetJS Apache-2.0; DfE data under the Open Government Licence) |
| Product licence | ✅ | MIT (see LICENSE) |
| Name and trademark check for "Cohort Lens" | ⬜ | Owner: maintainer |
| Support model (who fixes problems, how quickly) | ⬜ | Owner: maintainer |
| Pilot with real data in one school | ⬜ | Owner: maintainer. Compare outputs with the current paid tool for one data drop |
| Staff training (20-minute session) | ⬜ | User guide is the basis |

## 5. Integration (later)
| Need | Status | Notes |
|---|---|---|
| MIS connection (Wonde, Arbor, Bromcom, SIMS) | ⬜ | Needs a server component and a data-processing agreement; file import covers the gap |
| Single sign-on and roles (subject leader sees own subject) | ⬜ | Needs hosting; possible on a trust intranet |
| Similar-schools benchmark from DfE school-level data | ⬜ | Ofsted now compares with similar schools |
