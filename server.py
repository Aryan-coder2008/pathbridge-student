import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
FILES = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/index.html": ("index.html", "text/html; charset=utf-8"),
    "/styles.css": ("styles.css", "text/css; charset=utf-8"),
    "/app.js": ("app.js", "text/javascript; charset=utf-8"),
    "/opportunities.js": ("opportunities.js", "text/javascript; charset=utf-8"),
    "/planner.js": ("planner.js", "text/javascript; charset=utf-8"),
    "/bag-3d.css": ("bag-3d.css", "text/css; charset=utf-8"),
    "/bag-3d-boot.js": ("bag-3d-boot.js", "text/javascript; charset=utf-8"),
    "/bag-3d.js": ("bag-3d.js", "text/javascript; charset=utf-8"),
    "/bag-3d-models.js": ("bag-3d-models.js", "text/javascript; charset=utf-8"),
    "/assets/student-pack.webp": ("assets/student-pack.webp", "image/webp"),
    "/assets/student-pack-dark.webp": ("assets/student-pack-dark.webp", "image/webp"),
    "/assets/pathbridge-scene.webp": ("assets/pathbridge-scene.webp", "image/webp"),
}

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        item = FILES.get(self.path)
        if not item:
            self.send_error(404)
            return
        data = (ROOT / item[0]).read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", item[1])
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def reply(self, status, value):
        data = json.dumps(value).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if self.path != "/api/search" or self.headers.get("Origin") != "http://127.0.0.1:8000":
            self.reply(403, {"error": "Request not allowed."})
            return
        key = os.environ.get("FIRECRAWL_API_KEY")
        if not key:
            self.reply(503, {"error": "Set FIRECRAWL_API_KEY and restart the local server to enable live search."})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 2048:
                raise ValueError()
            profile = json.loads(self.rfile.read(length))
            levels = {"School student", "College student"}
            interests = {"Technology", "Science", "Arts", "Business", "Sports", "Social impact", "Other"}
            level = profile["level"]
            year = profile["year"]
            selected = profile["interests"]
            valid_years = (["Grade 11", "Grade 12"] if level == "School student"
                           else [f"Year {n}" for n in range(1, 6)] + ["Year 6 or above"])
            if level not in levels or year not in valid_years or not isinstance(selected, list) or not selected or not all(x in interests for x in selected):
                raise ValueError()
            query = f"student opportunities scholarships internships competitions learning programs India {level} {year} " + " ".join(selected)
            request = Request("https://api.firecrawl.dev/v2/search", data=json.dumps({
                "query": query, "limit": 10, "sources": [{"type": "web"}], "safe": True
            }).encode(), headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"}, method="POST")
            with urlopen(request, timeout=45) as response:
                payload = json.load(response)
            results = []
            for item in payload.get("data", {}).get("web", []):
                url = item.get("url", "")
                if isinstance(url, str) and url.startswith(("https://", "http://")):
                    results.append({"title": str(item.get("title") or url)[:250],
                                    "description": str(item.get("description") or "")[:600], "url": url})
            self.reply(200, {"results": results})
        except (ValueError, KeyError, TypeError, json.JSONDecodeError):
            self.reply(400, {"error": "Invalid profile for search."})
        except (HTTPError, URLError, TimeoutError):
            self.reply(502, {"error": "Firecrawl search is unavailable. Check your API key and connection."})

if __name__ == "__main__":
    print("PathBridge is running at http://127.0.0.1:8000", flush=True)
    ThreadingHTTPServer(("127.0.0.1", 8000), Handler).serve_forever()
