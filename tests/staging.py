"""Run only against staging with two confirmed, ordinary student accounts."""
import os
import uuid
from playwright.sync_api import sync_playwright, expect

BASE = os.environ["TEST_SITE_URL"].rstrip("/")


def student_accounts():
    used = {os.getenv("TEST_EMAIL_STAFF", "").strip().casefold()}
    accounts = []
    for suffix in ("A", "B"):
        email = os.getenv("TEST_EMAIL_" + suffix, "").strip().casefold()
        if email and email not in used and os.getenv("TEST_PASSWORD_" + suffix):
            accounts.append(suffix)
            used.add(email)
    if not accounts:
        raise SystemExit("Configure a student email and password distinct from the staff account.")
    return accounts


def login(page, suffix, destination="/home"):
    page.goto(BASE + "/login")
    page.get_by_label("Email address").fill(os.environ["TEST_EMAIL_" + suffix])
    page.get_by_label("Password", exact=True).fill(os.environ["TEST_PASSWORD_" + suffix])
    page.get_by_role("button", name="Log in", exact=True).click()
    page.wait_for_url(BASE + destination)


def verify_resource(kind, owner, reader, a, b):
    title = "Integration check " + uuid.uuid4().hex
    content = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF"
    a.goto(BASE + "/" + kind)
    a.get_by_role("button", name="Upload a " + ("note" if kind == "notes" else "paper")).click()
    dialog = a.get_by_role("dialog")
    for label, value in [("Title", title), ("Subject", "Verification"), ("Branch", "CSE"), ("Semester", "1")]:
        dialog.get_by_label(label, exact=True).fill(value)
    if kind == "papers":
        dialog.get_by_label("Year", exact=True).fill("2026")
        dialog.get_by_label("Exam type").select_option("Midterm")
    dialog.locator("input[type=file]").set_input_files({"name":"check.pdf","mimeType":"application/pdf","buffer":content})
    with a.expect_response(lambda r: r.url.endswith("/complete") and r.request.method=="POST") as publish:
        dialog.get_by_role("button", name="Publish resource").click()
    assert publish.value.ok
    resource_id = publish.value.json()["id"]
    try:
        assert owner.request.post(publish.value.url).ok
        b.goto(BASE + "/" + kind)
        b.get_by_label("Title, subject or uploader").fill(title)
        b.get_by_role("button", name="Search collection").click()
        b.reload()
        expect(b.get_by_text(title, exact=True)).to_have_count(1)
        url = BASE + "/api/resources/" + resource_id + "/download"
        assert reader.request.get(url).body() == content
        assert reader.request.delete(f"{BASE}/api/{kind}/{resource_id}").status == 403
    finally:
        assert owner.request.delete(f"{BASE}/api/{kind}/{resource_id}").status == 204
    assert reader.request.get(url).status == 404
    dialog.get_by_role("button", name="Close", exact=True).click()


def main():
    if len(student_accounts()) != 2:
        raise SystemExit("Upload checks need two distinct student accounts. Check TEST_EMAIL_A and TEST_EMAIL_B.")
    with sync_playwright() as p:
        browser = p.chromium.launch()
        owner, reader = browser.new_context(), browser.new_context()
        a, b = owner.new_page(), reader.new_page()
        login(a, "A")
        login(b, "B")
        for kind in ("notes", "papers"):
            verify_resource(kind, owner, reader, a, b)
        a.get_by_role("button", name="Log out").click()
        a.wait_for_url(BASE + "/")
        expect(a.get_by_role("link", name="Log in", exact=False)).to_be_visible()
        status = owner.request.get(BASE + "/api/notes", max_redirects=0).status
        assert status == 401, f"After logout, GET /api/notes returned {status}; expected 401"
        browser.close()


if __name__ == "__main__":
    main()
