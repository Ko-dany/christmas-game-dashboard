@echo off
cd /d "%~dp0"
echo Christmas Party
echo Admin: http://127.0.0.1:8000/
echo TV:    http://127.0.0.1:8000/display.html
echo Leave this window open. Press Ctrl+C to stop.
where python >nul 2>nul
if %errorlevel%==0 (
  python -B -c "from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler; from threading import Thread; import webbrowser,time; s=ThreadingHTTPServer(('127.0.0.1',8000),SimpleHTTPRequestHandler); Thread(target=s.serve_forever,daemon=True).start(); time.sleep(0.3); webbrowser.open('http://127.0.0.1:8000/'); s.serve_forever()"
) else (
  py -3 -B -c "from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler; from threading import Thread; import webbrowser,time; s=ThreadingHTTPServer(('127.0.0.1',8000),SimpleHTTPRequestHandler); Thread(target=s.serve_forever,daemon=True).start(); time.sleep(0.3); webbrowser.open('http://127.0.0.1:8000/'); s.serve_forever()"
)
if errorlevel 1 pause
