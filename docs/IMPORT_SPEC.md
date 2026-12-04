# Flexible import specification (app/js/import.js)

Goal: a member of staff drops in whatever their MIS or tracking spreadsheet exports and gets analysis without reformatting.

## Accepted inputs
- CSV, TSV, semicolon- or pipe-separated text (delimiter detected from the first lines; UTF-8 with BOM or Windows-1252).
- Excel workbooks (.xlsx, .xls, .xlsm, .ods) via SheetJS 0.18.5 loaded on demand from cdnjs; every non-empty sheet becomes a table.
- Several files at once; "Add to current data" merges by student ID (or school + name when no ID).
- Title rows above the header are skipped (first row in the top 10 with ≥2 mostly non-numeric cells).

## Layouts
- **Long**: one row per student and subject (columns for subject and grade, optionally drop, target, class).
- **Wide**: one row per student with a column per subject (e.g. "Maths (WAG)", "Eng Lit Y11 Mock", "Maths FFT20 Target"). A drop can be named in the column heading ("Maths Y10 Summer") or set per file.

## Column roles and recognised headings (after lower-casing and stripping punctuation)
| Role | Examples |
|---|---|
| id | UPN, Adno, Admission number, Student ID, Candidate number, ULN |
| name / forename / surname | Name, Student name; Forename, Preferred forename; Surname, Legal surname |
| school, form, gender | School, Academy; Form, Reg group, Tutor group; Gender, Sex |
| year | Leaving year, Cohort, Exam year, Academic year ("2024/25" → 2025), or a column headed Year whose values are all 20xx. Otherwise the year typed for the file, a year in the drop name ("Results 2025"), or the current Year 11's leaving year. Drops for any other cohort get the year appended ("Y11 Mock 2025") so cohorts never share a drop. |
| dis | Disadvantaged, Pupil Premium, PP, FSM6, Ever 6, FSM |
| send | SEN, SEND, SEN status (EHCP/E/Statement → E; N/No/None → N; anything else → K) |
| eal | EAL, First language (any value other than English → EAL) |
| ks2 / ks2r / ks2m | KS2, KS2 APS, prior attainment; KS2 reading; KS2 maths (averaged) |
| catm / catv / catq / catn / cats | CAT4 mean (SAS); verbal; quantitative; non-verbal; spatial (mean computed if all four present) |
| att | Attendance, Attendance %, % present (fractions ×100) |
| intv | Intervention, Tutoring, NTP, Catch-up (several separated by ; , or \|) |
| drop / subject / grade / target / class | Long layout columns |
| sgrade / starget | Any column whose heading names a subject (via SUBJ_ALIAS) or whose values are mostly grades |

Users can change any role, subject or drop in the mapping table before importing. If a local model is connected (Privacy & AI), "Ask your local model to suggest roles" shows and then sends headings plus up to four example values per column, withholding any column whose heading suggests personal data (name, ID, DOB, address, email…). No cloud service is ever used.

## Grade parsing (gradeVal in core.js)
- 9–1, U → 0; "5+", "5-", "5=", "5a" → 5; "5-4" or "5/6" → average (double award or borderline); "4.5" kept.
- Legacy letters: A* 8.5, A 7, B 5.5, C 4, D 3, E 2, F 1.5, G 1.
- Level 2 vocational: Distinction* 8.5, Distinction 7, Merit 5.5, Pass 4 (also L2D*, L2D, L2M, L2P).
- Blank, X, ABS, Q, N/A, TBC, Withdrawn → no grade. Anything else → counted as unrecognised and reported in Data health.

## Drop ordering
Drops are sorted chronologically when names include a year (Y10, Year 11) and a term or month; results/final/actual sort last. Unknown names keep file order.
