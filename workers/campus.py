"""Run from a supervised scheduler with the same private environment as Next."""
import json
import os
import sys
import urllib.request
from urllib.parse import quote


BASE = os.environ["NEXT_PUBLIC_SUPABASE_URL"].rstrip("/")
KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
DB_HEADERS = {"apikey": KEY, "Authorization": "Bearer " + KEY}


def request(url, headers, payload=None, method=None, binary=False):
    body = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(url, body, {**headers, "Content-Type": "application/json"}, method=method)
    with urllib.request.urlopen(req, timeout=90) as response:
        data = response.read()
    return data if binary else json.loads(data) if data else None


def database(path, payload=None, method=None):
    return request(BASE + "/rest/v1/" + path, DB_HEADERS, payload, method)


def require_settings(*names):
    missing = [name for name in names if not os.environ.get(name, "").strip()]
    if missing:
        raise ValueError("Missing worker configuration: " + ", ".join(missing))


def extract(contents):
    import pypdfium2 as pdfium
    import pytesseract
    parts = []
    with pdfium.PdfDocument(contents) as doc:
        if len(doc) > 150:
            raise ValueError("Page limit exceeded")
        for index in range(len(doc)):
            page = doc[index]
            text = page.get_textpage().get_text_range().strip()
            if len(text) < 16:
                text = pytesseract.image_to_string(page.render(scale=min(1.7, 2600 / max(page.get_size()))).to_pil(), timeout=45)
            for section in text.split("\n\n"):
                section = section.strip()
                for start in range(0, len(section), 1100):
                    parts.append({"page": index + 1, "body": section[start:start+1200]})
            if len(parts) > 2000:
                raise ValueError("Chunk limit exceeded")
    if not parts:
        raise ValueError("No readable text")
    for pos in range(0, len(parts), 32):
        batch = parts[pos:pos+32]
        vectors = request(os.environ.get("EMBEDDING_ENDPOINT") or "https://api.openai.com/v1/embeddings",
                          {"Authorization": "Bearer " + os.environ["EMBEDDING_API_KEY"]},
                          {"input": [p["body"] for p in batch], "model": os.environ["EMBEDDING_MODEL"], "dimensions": 1536})
        for item, vector in zip(batch, sorted(vectors["data"], key=lambda v:v["index"]), strict=True):
            item["embedding"] = vector["embedding"]
    return parts


def index_next():
    require_settings("EMBEDDING_API_KEY", "EMBEDDING_MODEL")
    jobs = database("rpc/claim_document", {})
    if not jobs:
        return
    job = jobs[0]
    try:
        contents = request(BASE + "/storage/v1/object/authenticated/campus-documents/" + quote(job["source"]), DB_HEADERS, binary=True)
        database("rpc/finish_document", {"doc_id": job["id"], "lease": job["lease_id"], "parts": extract(contents)})
    except Exception:
        database("documents?id=eq." + job["id"] + "&lease_id=eq." + job["lease_id"],
                 {"state": "failed", "lease_id": None}, "PATCH")
        raise


def notify_staff():
    require_settings("RESEND_API_KEY", "MAIL_FROM", "STAFF_EMAIL", "NEXT_PUBLIC_SITE_URL")
    first_error = None
    for job in database("urgent_notifications?sent_at=is.null&select=id&limit=20"):
        try:
            request("https://api.resend.com/emails",
                    {"Authorization":"Bearer " + os.environ["RESEND_API_KEY"], "Idempotency-Key": "grievance-" + job["id"]},
                    {"from":os.environ["MAIL_FROM"], "to":[os.environ["STAFF_EMAIL"]],
                     "subject":"Urgent campus grievance awaiting review",
                     "text":"Sign in to the grievance queue: " + os.environ["NEXT_PUBLIC_SITE_URL"] + "/complaints/admin"})
            database("urgent_notifications?id=eq." + job["id"], {"sent_at":"now()"}, "PATCH")
        except OSError as error:
            # Leave this row pending and continue delivering the rest of the batch.
            if first_error is None:
                first_error = error
    if first_error is not None:
        raise first_error


if __name__ == "__main__":
    {"index":index_next, "notify":notify_staff}[sys.argv[1]]()
