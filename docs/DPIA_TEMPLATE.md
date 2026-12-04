# Data protection impact assessment (template): Cohort Lens

Draft for the trust's Data Protection Officer to review, complete and approve. Sections in [brackets] need local details. This is a starting point, not legal advice.

## 1. What the processing is
Cohort Lens analyses Key Stage 4 assessment data (teacher-assessed grades, targets, prior attainment, attendance and pupil characteristics) to help leaders evaluate progress, plan support and report to governors.

- **Controller:** [Trust / school name]
- **System owner:** [name, role]
- **Users:** senior leaders, data managers, subject leaders, pupil premium lead [adjust]
- **Pupils affected:** Year 10 and 11 pupils at [schools], about [number]

## 2. Data used
| Data | Source | Special category? |
|---|---|---|
| Name, UPN or admission number, form, gender | MIS export | No |
| Teacher-assessed grades, targets, classes | MIS / tracking spreadsheets | No |
| KS2 scaled scores, CAT4 scores | MIS / GL Assessment | No |
| Disadvantage (FSM6/pupil premium), EAL | MIS | No, but sensitive |
| SEN support / EHCP status | MIS | Health-related: treat as special category (UK GDPR Art. 9) |
| Attendance percentage | MIS | No |
| Intervention participation | School records | No |

## 3. Lawful basis
- Article 6(1)(e) public task: monitoring and improving pupils' education.
- Article 9(2)(g) substantial public interest, with DPA 2018 Schedule 1 conditions [confirm with DPO], for SEN data used to identify and support pupils.

## 4. How the system handles data (technical description)
- Runs entirely in the user's browser. Files are read on the device; **no data is uploaded to any server**. The offline version carries a Content-Security-Policy that blocks all network connections except to the same computer.
- Data is held in memory and cleared when the page is closed or reloaded, unless the user saves it.
- Saved work is **encrypted** (AES-256-GCM, key derived from a user passphrase with PBKDF2-SHA256, 600,000 iterations) and stored either in the browser's storage on that device or as a file the user chooses where to keep.
- Optional AI runs **only on the same computer** (Ollama) or, if explicitly enabled, a school-network server. Internet AI services cannot be used. Only aggregate figures and column headings are sent to the model; every message is shown to the user first and blocked if it contains any loaded pupil's name or ID.
- Reports that name pupils carry an OFFICIAL-SENSITIVE marking. The governors' summary contains no pupil-level data and suppresses groups under 5 pupils.

## 5. Risks and mitigations
| Risk | Likelihood / impact | Mitigation | Residual |
|---|---|---|---|
| Exported reports or CSVs stored insecurely | Medium / Medium | Marking on reports; staff guidance to save only to [approved location]; governors' report has no names | [ ] |
| Saved project on a shared computer | Low / Medium | Encryption with passphrase; delete-saved-copy button; guidance to use managed devices only | [ ] |
| Passphrase forgotten | Medium / Low | Data is unrecoverable by design; source files remain in the MIS | [ ] |
| Over-interpretation of predictions (unfair judgements of staff or pupils) | Medium / Medium | Confidence intervals, likely ranges, small-group suppression, guidance that data is not for performance management | [ ] |
| AI output inaccurate | Medium / Low | AI optional; built-in summaries are rule-based; AI text labelled and requires a named checker | [ ] |
| Local AI model licence/provenance | Low / Low | Model installed by IT or via the launcher from Ollama's library; record model name and version here: [ ] | [ ] |
| Software vulnerability | Low / Medium | No server, no uploads, CSP; recommend independent review before trust-wide use | [ ] |

## 6. Retention
No data is retained by the application beyond the browser session unless saved. Saved copies: [e.g. delete at the end of each academic year]. Exported reports follow the school's records retention schedule.

## 7. Individuals' rights
Data originates in the MIS, which remains the record of truth. Access, rectification and erasure requests are handled through the MIS; Cohort Lens holds no separate copy unless saved by a user.

## 8. Suggested privacy notice wording
"We analyse pupils' assessment results, attendance and background information (such as eligibility for the pupil premium and special educational needs status) to check progress, plan support and report to governors. This analysis runs on school computers and the data is not sent to any outside organisation."

## 9. Sign-off
| Role | Name | Decision | Date |
|---|---|---|---|
| DPO | | | |
| Senior information risk owner | | | |
| Headteacher / CEO | | | |
