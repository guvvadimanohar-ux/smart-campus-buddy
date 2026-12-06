"""Submit one non-urgent staging receipt and leave it resolved for audit."""
import os
from uuid import uuid4
from playwright.sync_api import sync_playwright
from staging import BASE, login, student_accounts


def main():
    if not all(os.getenv(key) for key in ("TEST_EMAIL_STAFF", "TEST_PASSWORD_STAFF")):
        raise SystemExit("Set TEST_EMAIL_STAFF and TEST_PASSWORD_STAFF for a confirmed staging reviewer.")
    student_suffix = student_accounts()[0]
    with sync_playwright() as driver:
        browser = driver.chromium.launch()
        student = browser.new_context()
        staff = browser.new_context()
        login(student.new_page(), student_suffix)
        login(staff.new_page(), "STAFF", "/complaints/admin")
        guest = driver.request.new_context()
        queue = BASE + "/api/admin/complaints"
        tracking = BASE + "/api/complaints/status"
        title = "Staging workflow check " + uuid4().hex
        assert student.request.get(queue).status == 403
        assert guest.get(queue).status == 401
        assert guest.post(tracking, data={"token": uuid4().hex * 2}).status == 404
        result = guest.post(BASE + "/api/complaints", data={
            "title": title, "description": "Automated staging verification only.",
            "category": "Other", "urgent": False,
        })
        assert result.status == 201, f"Submission returned {result.status}"
        receipt = result.json()
        token = {"token": receipt["token"]}
        assert guest.post(tracking, data=token).json()["status"] == "Pending"
        matches = staff.request.get(queue, params={"q": title}).json()
        assert len(matches) == 1 and matches[0]["title"] == title
        endpoint = queue + "/" + matches[0]["id"]
        note = "Internal verification " + uuid4().hex
        for status in ("Under Review", "Resolved"):
            message = "Staging public update: " + status
            update = {"status": status, "message": message, "note": note}
            assert student.request.patch(endpoint, data=update).status == 403
            assert staff.request.patch(endpoint, data=update).status == 200
            response = guest.post(tracking, data=token)
            assert response.ok and note not in response.text()
            data = response.json()
            assert set(data) == {"ticket", "status", "updates"}
            assert data["ticket"] == receipt["ticket"] and data["status"] == status
            assert any(u["public_message"] == message for u in data["updates"])
            assert all(set(u) == {"public_message", "status", "created_at"} for u in data["updates"])
        guest.dispose()
        browser.close()
    print("PASS: token tracking, student restrictions, staff updates and internal-note privacy.")


if __name__ == "__main__":
    main()
