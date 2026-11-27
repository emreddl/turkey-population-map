#!/usr/bin/env python3
"""Start the local map demo and open it in the default browser."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Timer
import webbrowser


ROOT = Path(__file__).resolve().parents[1]
HOST = "127.0.0.1"
PORT = 8000
URL = f"http://{HOST}:{PORT}/index.html"


def main():
    handler = partial(SimpleHTTPRequestHandler, directory=ROOT)
    try:
        server = ThreadingHTTPServer((HOST, PORT), handler)
    except OSError as error:
        raise SystemExit(
            f"Could not start the demo on port {PORT}: {error}\n"
            "Stop the previous demo terminal with Ctrl+C, then try again."
        ) from error

    print(f"Türkiye population map is running at {URL}", flush=True)
    print("Press Ctrl+C in this terminal to stop it.", flush=True)
    Timer(0.7, lambda: webbrowser.open(URL)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nDemo stopped.", flush=True)
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
