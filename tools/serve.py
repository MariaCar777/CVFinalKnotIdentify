"""Local static server that sends the same headers as netlify.toml (owner: Harbor).
Usage: python3 tools/serve.py 8080   (run from the repository root)"""
import fnmatch, http.server, re, sys, tomllib

with open('netlify.toml', 'rb') as f:
    RULES = tomllib.load(f).get('headers', [])

def match(rule_path, url_path):
    if rule_path == '/':
        return url_path in ('/', '/index.html')
    return fnmatch.fnmatch(url_path, rule_path)

class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm',
                      '.onnx': 'application/octet-stream', '.svg': 'image/svg+xml', '.json': 'application/json'}
    def end_headers(self):
        path = re.sub(r'\?.*$', '', self.path)
        for rule in RULES:
            if match(rule['for'], path):
                for k, v in rule.get('values', {}).items():
                    self.send_header(k, v)
        super().end_headers()
    def log_message(self, *a):
        pass

if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    print(f'KnotCheck on http://localhost:{port} (with netlify.toml headers)')
    http.server.ThreadingHTTPServer(('', port), Handler).serve_forever()
