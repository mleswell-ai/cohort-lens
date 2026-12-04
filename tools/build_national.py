"""Build app/js/national.js: national (England, state-funded) benchmarks from DfE Explore Education Statistics.
Usage: python3 tools/build_national.py [folder]   (downloads the CSVs into the folder if they are not already there)

Data sets (Key stage 4 performance; Open Government Licence v3.0):
  313a7672-2177-455f-8620-df656d40338c  KS4 accountability metrics by school type and pupil characteristics, national, 2018/19-2025/26
  c878f3d6-a2d6-40e9-8ab9-13dd20d430b0  KS4 subject entries and achievements by pupils at national level by characteristics, 2018/19-2025/26
  f65c2e07-a857-4245-b5ba-8effb0f89ba8  KS2 to 4 transition matrices, GCSE subjects, 2023/24 (latest year with KS2 results)
Rerun each autumn when the DfE publishes provisional KS4 data, and when transition matrices return (2026/27 leavers)."""
import csv, json, math, pathlib, sys, urllib.request
from collections import defaultdict
ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'tools' / 'dfe-data')
IDS = {'head': '313a7672-2177-455f-8620-df656d40338c', 'subj': 'c878f3d6-a2d6-40e9-8ab9-13dd20d430b0', 'tm': 'f65c2e07-a857-4245-b5ba-8effb0f89ba8'}
SRC.mkdir(parents=True, exist_ok=True)
for k, i in IDS.items():
    p = SRC / f'{i}.csv'
    if not p.exists():
        print('downloading', k); urllib.request.urlretrieve(f'https://explore-education-statistics.service.gov.uk/data-catalogue/data-set/{i}/csv', p)
rows = lambda k: csv.DictReader(open(SRC / f'{IDS[k]}.csv', encoding='utf-8'))
yr = lambda tp: int(tp[:4]) + 1  # 202526 -> 2026 (summer the cohort left)
num = lambda v: None if v in ('', 'z', 'x', 'c', 'low', 'u') else float(v)

# App subject codes -> DfE subject names (subject data set; transition matrices use a few different spellings)
MAP = {'ENL': 'English Language', 'ENT': 'English Literature', 'MA': 'Mathematics', 'CS': 'Combined Science', 'BI': 'Biology', 'CH': 'Chemistry', 'PH': 'Physics',
       'CO': 'Computer Science', 'HI': 'History', 'GE': 'Geography', 'FR': 'French', 'SP': 'Spanish', 'DE': 'German', 'RE': 'Religious Studies', 'ART': 'Art and Design',
       'MU': 'Music', 'DT': 'Design and Technology', 'PE': 'Physical Education', 'DR': 'Drama', 'BS': 'Business Studies', 'FN': 'Food Preparation and Nutrition',
       'ST': 'Statistics', 'MED': 'Media / Film / TV Studies', 'DA': 'Dance', 'LA': 'Latin', 'EC': 'Economics', 'CC': 'Classical Civilisation', 'OML': 'Other Modern Languages',
       'SOC': 'Social Studies', 'ENG': 'Engineering Studies', 'FS': 'Film Studies', 'AH': 'Ancient History'}
TMNAME = {'Business Studies': 'Business', 'Design and Technology': 'Design & Technology', 'Food Preparation and Nutrition': 'Food Preparation & Nutrition',
          'Media / Film / TV Studies': 'Media/Film/TV', 'Engineering Studies': 'Engineering'}
BANDS = ['Less than 80', '80 - 89.5', '90 - 95.5', '96 - 99.5', '100 - 102', '102.5 - 104.5', '105 - 107', '107.5 - 109.5', '110 - 113', '113.5 - 116.5', '117 - 120']
BAND_UPPER = [79.5, 89.5, 95.5, 99.5, 102, 104.5, 107, 109.5, 113, 116.5, 120]

# 1. Headline measures by year: all, disadvantaged, not disadvantaged, girls, boys, EAL
head = {}
for r in rows('head'):
    if r['establishment_type_group'] != 'All state-funded' or r['prior_attainment'] != 'Total': continue
    t, k = r['breakdown_topic'], None
    if t == 'Total': k = 'all'
    elif t == 'Disadvantage status' and r['sex'] == 'Total': k = 'dis' if r['disadvantage_status'] == 'Disadvantaged' else 'oth'
    elif t == 'Sex': k = 'f' if r['sex'] == 'Girls' else 'm'
    elif t == 'First language': k = 'eal' if 'other than' in r['first_language'] else 'eng'
    if not k: continue
    y = yr(r['time_period'])
    head.setdefault(y, {'v': r['version']})[k] = {'a8': num(r['attainment8_average']), 'em4': num(r['engmath_94_percent']), 'em5': num(r['engmath_95_percent']), 'p8': num(r['progress8_average']), 'n': int(r['pupil_count'])}

# 2. Subject results by year (pupil-level, state-funded): entries, % 9-7, 9-5, 9-4 for all / disadvantaged / others
inv = {v: k for k, v in MAP.items()}
sub = defaultdict(lambda: defaultdict(dict))
for r in rows('subj'):
    if r['subject'] not in inv or r['qualification_type'] != 'GCSE': continue
    t = r['breakdown_topic']
    if t == 'Total': k = 'all'
    elif t == 'Disadvantage status': k = 'dis' if r['disadvantage_status'] == 'Disadvantaged' else 'oth'
    else: continue
    g = {'Total pupil entries': 'n', '9 to 7': 7, '9 to 5': 5, '9 to 4': 4}.get(r['grade'])
    if g is None: continue
    sub[yr(r['time_period'])][(inv[r['subject']], k)][g] = num(r['number_achieving'])
SUBY = {}
for y, d in sorted(sub.items()):
    out = {}
    for (code, k), v in d.items():
        n = v.get('n')
        if not n or n < 100: continue
        out.setdefault(code, {})[k] = [int(n)] + [round(100 * (v.get(g) or 0) / n, 1) for g in (4, 5, 7)]
    SUBY[y] = out

# 3. Transition matrices 2023/24: per subject x KS2 band x (all / disadvantaged / others): [n, mean, sd, %4+, %5+, %7+]
DBL = {f'num_{a}{b}': (int(a) + int(b)) / 2 for a, b in ['11', '21', '22', '32', '33', '43', '44', '54', '55', '65', '66', '76', '77', '87', '88', '98', '99']}
TM = defaultdict(dict); KS2DIST = None
for r in rows('tm'):
    name = r['subject']; code = next((c for c, n in MAP.items() if TMNAME.get(n, n) == name), None)
    if not code: continue
    k = {'Total': 'all', 'Disadvantaged': 'dis', 'Disadvantaged all other': 'oth'}.get(r['breakdown'])
    b = r['ks2_scaled_score_group']
    if not k or (b not in BANDS and b != 'No scaled score'): continue
    dist = [(0, num(r['num_u']) or 0)] + [(g, num(r[f'num_{g}']) or 0) for g in range(1, 10)]
    if code == 'CS': dist = [(0, num(r['num_u']) or 0)] + [(v, num(r[c]) or 0) for c, v in DBL.items()]
    n = sum(c for _, c in dist)
    if n < 20: continue
    m = sum(g * c for g, c in dist) / n; sd = math.sqrt(sum(c * (g - m) ** 2 for g, c in dist) / n)
    p = lambda t: round(100 * sum(c for g, c in dist if g >= t) / n, 1)
    TM[code][(k, b)] = [int(n), round(m, 3), round(sd, 3), p(4), p(5), p(7)]
    if code == 'MA' and k == 'all' and b in BANDS:
        KS2DIST = KS2DIST or {}; KS2DIST[b] = int(n)
TMJ = {c: {k: [d.get((k, b)) for b in BANDS + ['No scaled score']] for k in ('all', 'dis', 'oth')} for c, d in TM.items()}
tot = sum(KS2DIST.values()); acc = 0; cum = []
for b in BANDS: acc += KS2DIST[b]; cum.append(round(acc / tot, 4))

js = f"""/* Cohort Lens - national benchmarks (England, state-funded schools). GENERATED by tools/build_national.py; do not edit by hand.
   Source: DfE Explore Education Statistics, Key stage 4 performance (Open Government Licence v3.0). Years are the summer pupils left Year 11.
   NATY[year][group] = {{a8, em4, em5, p8, n}}; 2020 and 2021 were teacher/centre-assessed grades and 2022 used transitional grading.
   NATSUB[year][code][all|dis|oth] = [pupils entered, % 9-4, % 9-5, % 9-7] (pupil-level subject results).
   NATTM[code][all|dis|oth][band] = [n, mean grade, SD, % 4+, % 5+, % 7+] by KS2 band (2023/24 transition matrices: latest year with KS2).
   KS2_BANDS: upper bound of each band; KS2_CUM: national cumulative share of pupils up to each band (used to place CAT4 scores on the KS2 scale). */
const NATY={json.dumps(head, separators=(',', ':'))};
const NATSUB={json.dumps(SUBY, separators=(',', ':'))};
const NATTM={json.dumps(TMJ, separators=(',', ':'))};
const NATTM_YEAR=2024;
const KS2_BANDS={json.dumps(BAND_UPPER)};
const KS2_CUM={json.dumps(cum)};
const NAT_SUBJ_NAMES={json.dumps(MAP, separators=(',', ':'))};
"""
out = ROOT / 'app' / 'js' / 'national.js'; out.write_text(js, encoding='utf-8')
print(out, round(len(js) / 1024), 'KB; years', sorted(head), '; subject years', sorted(SUBY), '; TM subjects', len(TMJ))
