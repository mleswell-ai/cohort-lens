"""Regenerates docs/screenshots/*.png from the built-in synthetic sample data.
Usage: pip install playwright && CHROME_PATH=/path/to/chrome python3 tools/take_screenshots.py"""
import os, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'app' / 'index.html').as_uri()
OUT = ROOT / 'docs' / 'screenshots'
SHOTS = [  # (file, view, width, height, colour scheme, full page)
    ('01-headlines', 'headlines', 1440, 1000, 'light', True),
    ('02-headlines-dark', 'headlines', 1440, 900, 'dark', False),
    ('03-subjects', 'subjects', 1440, 1000, 'light', False),
    ('04-groups-and-gaps', 'groups', 1440, 1000, 'light', False),
    ('05-students', 'students', 1440, 900, 'light', False),
    ('06-phone', 'headlines', 390, 844, 'light', False),
]
OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    kw = {'executable_path': os.environ['CHROME_PATH']} if os.environ.get('CHROME_PATH') else {}
    b = p.chromium.launch(**kw)
    for name, view, w, h, scheme, full in SHOTS:
        ctx = b.new_context(viewport={'width': w, 'height': h}, color_scheme=scheme, device_scale_factor=1)
        pg = ctx.new_page(); pg.goto(URL + '#' + view); pg.wait_for_timeout(700)
        pg.screenshot(path=str(OUT / (name + '.png')), full_page=full)
        print('saved', name); ctx.close()
    b.close()
