import http.server,functools,os
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(s): s.send_header('Cache-Control','no-store'); super().end_headers()
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer(('127.0.0.1',4796),functools.partial(H,directory=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../site'))).serve_forever()
