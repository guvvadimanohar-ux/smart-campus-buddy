"""Test the signed-in AI Buddy event lookup against the live campus calendar."""
from playwright.sync_api import sync_playwright, expect
from staging import BASE, login, student_accounts

student_suffix = student_accounts()[0]
with sync_playwright() as driver:
    browser = driver.chromium.launch()
    page = browser.new_page()
    login(page, student_suffix)
    page.goto(BASE + "/ai-buddy")
    page.get_by_label("Your question").fill("Which upcoming campus events are listed?")
    with page.expect_response(lambda r: r.url.endswith("/api/chat") and r.request.method == "POST", timeout=60000) as response:
        page.get_by_role("button", name="Send question").click()
    payload = response.value.json()
    assert response.value.ok, (response.value.status, payload.get("error"))
    assert payload.get("reply") and payload.get("source") == "/events", "Expected a reply linked to the campus calendar"
    page.get_by_role("link", name="Open source").click()
    expect(page.get_by_role("heading", name="Upcoming events")).to_be_visible()
    if page.get_by_text("No upcoming events match this selection.").is_visible():
        assert "no results" in payload["reply"].lower(), "Reply disagrees with the empty calendar"
    browser.close()
    print("PASS: signed-in AI Buddy answered the event lookup and linked to the campus calendar.")
