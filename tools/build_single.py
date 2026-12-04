"""Build the offline version: one self-contained HTML file (no internet needed) with a Content-Security-Policy
that blocks every network connection except to this computer (for an optional local AI model).
Usage: python3 tools/build_single.py  ->  dist/cohort-lens-offline.html
To allow an on-site AI server on the school network, add its address to CONNECT below (e.g. http://10.1.2.3:11434)."""
import pathlib, re
ROOT=pathlib.Path(__file__).resolve().parent.parent; APP=ROOT/'app'
CONNECT="http://localhost:* http://127.0.0.1:*"
CSP=f"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src {CONNECT}; form-action 'none'; base-uri 'none'"
html=(APP/'index.html').read_text(encoding='utf-8')
safe=lambda t:t.replace('</script','<\\/script')
html=html.replace('<link rel="stylesheet" href="app.css">','<style>\n'+(APP/'app.css').read_text(encoding='utf-8')+'\n</style>')
def inline(m):
    src=m.group(1);return '<script>\n'+safe((APP/src).read_text(encoding='utf-8'))+'\n</script>'
html=re.sub(r'<script src="([^"]+)"></script>',inline,html)
vendor='<script>\n/* SheetJS Community Edition 0.18.5, Apache-2.0 licence (see vendor/xlsx-LICENSE.txt) */\n'+safe((APP/'vendor/xlsx.full.min.js').read_text(encoding='utf-8'))+'\n</script>\n'
html=html.replace('<script>\n/* Cohort Lens - core engine',vendor+'<script>\n/* Cohort Lens - core engine',1)
html=html.replace('<meta charset="utf-8">',f'<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="{CSP}">',1)
html=html.replace('<title>Cohort Lens analytics</title>','<title>Cohort Lens (offline)</title>')
out=ROOT/'dist'/'cohort-lens-offline.html';out.parent.mkdir(exist_ok=True);out.write_text(html,encoding='utf-8')
print(out,round(out.stat().st_size/1024),'KB')
