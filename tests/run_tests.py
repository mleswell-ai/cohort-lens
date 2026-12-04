"""Cohort Lens smoke + import tests.
Usage: pip install playwright && python3 tests/run_tests.py   (set CHROME_PATH if Playwright's browser is not installed)
Checks every view at 1440px and 390px for JS errors and sideways overflow, then imports the messy fixtures
and prints what was recognised. Exit code 1 on any failure."""
import os, sys, pathlib
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'app'/'index.html').as_uri()
VIEWS=['headlines','context','trends','inspect','subjects','natsub','groups','tracker','inspect','students','checks','trust','results','accuracy','targets','whatif','impact','reports','ask','data','privacy','compare']
fail=0
with sync_playwright() as p:
    kw={'executable_path':os.environ['CHROME_PATH']} if os.environ.get('CHROME_PATH') else {}
    b=p.chromium.launch(**kw)
    for w in (1440,390):
        pg=b.new_page(viewport={'width':w,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(URL);pg.wait_for_timeout(500)
        for v in VIEWS:
            pg.evaluate(f"location.hash='{v}'");pg.wait_for_timeout(400)
            ov=pg.evaluate('document.documentElement.scrollWidth>innerWidth+1');h1=pg.evaluate("document.querySelector('h1')?.textContent")
            ok=not ov and h1;fail+=0 if ok else 1
            print(f"{'PASS' if ok else 'FAIL'} {w}px {v}: {h1}{' (sideways overflow)' if ov else ''}")
        if errs:fail+=1;print('JS errors:',errs)
    pg=b.new_page(viewport={'width':1440,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL+'#data');pg.wait_for_timeout(400)
    pg.set_input_files('#file',[str(ROOT/'tests/fixtures/sims_wide.csv'),str(ROOT/'tests/fixtures/long_semicolon.csv')]);pg.wait_for_timeout(800)
    for inp in pg.query_selector_all('input[data-f=drop]'):inp.fill('Y11 Mock');inp.dispatch_event('change')
    for inp in pg.query_selector_all('input[data-f=school]'):inp.fill('Fictional School');inp.dispatch_event('change')
    pg.click('[data-go]');pg.wait_for_timeout(600)
    n=pg.evaluate('D.students.length');s=pg.evaluate("JSON.stringify((({id,ks2,dis,send,att,intv,grades})=>({id,ks2,dis,send,att,intv,grades}))(D.students.find(s=>s.id==='1001')))")
    print('Imported students:',n);print('Student 1001:',s)
    if n!=8:fail+=1;print('FAIL expected 8 students')
    a8=pg.evaluate("D.students.find(s=>s.id==='1001').calc['Y11 Mock'].a8")
    print('A8 for 1001:',a8,'(expected 44)');fail+=0 if a8==44 else 1
    # a previous cohort added with a typed leaving year keeps its own drop and year
    pg.evaluate("location.hash='data'");pg.wait_for_timeout(400)
    pg.select_option('#mode','add');pg.set_input_files('#file',[str(ROOT/'tests/fixtures/long_semicolon.csv')]);pg.wait_for_timeout(800)
    for inp in pg.query_selector_all('input[data-f=year]'):inp.fill('2025');inp.dispatch_event('change')
    for inp in pg.query_selector_all('input[data-f=school]'):inp.fill('Fictional School');inp.dispatch_event('change')
    pg.click('[data-go]');pg.wait_for_timeout(600)
    yrs=pg.evaluate('D.years');dy=pg.evaluate('JSON.stringify(D.dropYear)')
    print('Cohorts:',yrs,'drops:',dy)
    ok='Y11 Mock 2025' in dy and 2025 in yrs and pg.evaluate("D.dropYear['Y11 Mock']")!=2025
    print('PASS' if ok else 'FAIL','previous cohort import');fail+=0 if ok else 1
    pg.evaluate("location.hash='trends'");pg.wait_for_timeout(500);print('Trends view:',pg.evaluate("document.querySelector('h1').textContent"))
    if errs:fail+=1;print('JS errors:',errs)
    b.close()
print('ALL PASSED' if not fail else f'{fail} FAILURE(S)');sys.exit(1 if fail else 0)
