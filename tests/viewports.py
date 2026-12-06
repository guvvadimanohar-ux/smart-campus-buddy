"""Check guest pages on a running portal at each design breakpoint."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as driver:
    browser = driver.chromium.launch()
    for width in (1440, 1024, 768, 390):
        page = browser.new_page(viewport={"width": width, "height": 900},reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        for path in ["/", "/signup", "/login", "/complaints", "/privacy"]:
            response = page.goto(os.environ["TEST_SITE_URL"].rstrip("/")+path)
            assert response.ok, (width, path)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, path)
            assert page.locator("main h1").count() == 1, (width,path)
        assert not errors, errors
        page.close()
    browser.close()
