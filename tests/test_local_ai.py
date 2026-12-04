"""Tests the offline build's local-AI safeguards against tests/mock_llm_server.py (fake Ollama on 127.0.0.1:11434).
Usage: python3 tools/build_single.py && python3 tests/test_local_ai.py  (set CHROME_PATH if needed)"""
import os, sys, json, pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent));import mock_llm_server as M
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent;URL=(ROOT/'dist/cohort-lens-offline.html').as_uri();M.start();fail=0
def check(name,ok):
    global fail;fail+=0 if ok else 1;print(('PASS ' if ok else 'FAIL ')+name)
with sync_playwright() as p:
    kw={'executable_path':os.environ['CHROME_PATH']} if os.environ.get('CHROME_PATH') else {}
    pg=p.chromium.launch(**kw).new_page();ext=[];pg.on('request',lambda r:(not r.url.startswith(('file:','data:','blob:'))) and ext.append(r.url))
    pg.goto(URL+'#privacy');pg.wait_for_timeout(500)
    check('internet endpoint refused',pg.evaluate("endpointCheck('https://api.example.com')")is not None)
    check('LAN endpoint refused unless allowed',pg.evaluate("endpointCheck('http://192.168.1.5:11434')")is not None)
    check('localhost allowed',pg.evaluate("endpointCheck('http://localhost:11434')")is None)
    check('prompt with a student name blocked',pg.evaluate("piiCheck('x '+D.students[0].name)")is not None)
    check('built-in summary has no student names',pg.evaluate("piiCheck(summaryPrompt(narrative(D.students,D.drops.at(-1),'Trust')))")is None)
    check('CSP blocks outside fetch',pg.evaluate("fetch('https://example.com').then(()=>false).catch(()=>true)"))
    pg.evaluate("AI.mode='ollama';AI.url='http://localhost:11434';AI.model='llama3.1:8b';saveAI();render()");pg.wait_for_timeout(300)
    pg.evaluate("location.hash='headlines'");pg.wait_for_timeout(400);pg.click('#sumAI summary');sent=pg.input_value('#sumAI-p');pg.click('#sumAI-go');pg.wait_for_timeout(1000)
    check('model output shown',pg.inner_text('#sumText').startswith('REWRITTEN'))
    check('server got exactly the previewed text',json.loads(M.LOG[-1])['messages'][0]['content']==sent)
    pg.evaluate("location.hash='ask'");pg.wait_for_timeout(400);pg.fill('#askQ','Which subjects need attention?');pg.click('#askGo');pg.wait_for_timeout(1200)
    asked=json.loads(M.LOG[-1])['messages'];check('Ask sends facts but no student names',not any(n in json.dumps(asked) for n in pg.evaluate("D.students.map(s=>s.name)")))
    check('Ask shows the answer',pg.inner_text('#askLog').count('REWRITTEN')==1)
    check('only localhost contacted',all(u.startswith('http://localhost:11434') for u in ext))
print('ALL PASSED' if not fail else f'{fail} FAILURE(S)');sys.exit(1 if fail else 0)
