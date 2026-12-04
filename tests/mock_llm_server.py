# Mock Ollama + OpenAI-compatible server with CORS, logging every request body it receives.
import json, http.server, threading
LOG=[]
class H(http.server.BaseHTTPRequestHandler):
    def cors(self):
        self.send_header('Access-Control-Allow-Origin','*');self.send_header('Access-Control-Allow-Headers','*');self.send_header('Access-Control-Allow-Methods','GET,POST,OPTIONS')
    def do_OPTIONS(self):self.send_response(204);self.cors();self.end_headers()
    def do_GET(self):
        self.send_response(200);self.cors();self.send_header('Content-Type','application/json');self.end_headers()
        self.wfile.write(json.dumps({'models':[{'name':'llama3.1:8b'}]} if 'tags' in self.path else {'data':[{'id':'local-model'}]}).encode())
    def do_POST(self):
        body=self.rfile.read(int(self.headers['Content-Length'])).decode();LOG.append(body)
        self.send_response(200);self.cors();self.send_header('Content-Type','application/x-ndjson');self.end_headers()
        p=json.loads(body)['messages'][0]['content']
        if 'map columns' in p:
            out='[{"i":0,"role":"id"},{"i":2,"role":"sgrade","subject":"MA"}]'
        else: out='REWRITTEN SUMMARY. Attainment 8 is as stated.'
        for ch in [out[:10],out[10:]]:self.wfile.write((json.dumps({'message':{'content':ch},'done':False})+'\n').encode())
        self.wfile.write((json.dumps({'done':True})+'\n').encode())
    def log_message(self,*a):pass
def start():
    s=http.server.ThreadingHTTPServer(('127.0.0.1',11434),H);threading.Thread(target=s.serve_forever,daemon=True).start();return s
