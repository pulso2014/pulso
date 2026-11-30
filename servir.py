#!/usr/bin/env python3
"""Sirve Pulso en http://localhost:8080 para probarlo en casa."""
import http.server, socketserver, os, sys

PUERTO = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
os.chdir(os.path.dirname(os.path.abspath(__file__)))

class Manejador(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()
    def log_message(self, formato, *args):
        if "404" in (formato % args):
            print("  falta:", args[0])

with socketserver.TCPServer(("", PUERTO), Manejador) as servidor:
    print(f"Pulso en http://localhost:{PUERTO}  ·  Ctrl+C para parar")
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print("\nParado.")
