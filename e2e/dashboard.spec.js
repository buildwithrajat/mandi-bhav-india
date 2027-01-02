import { test, expect } from "@playwright/test";
for (const width of [375, 1440]) {
  test("compare saved prices at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const first = page.locator(".card").first();
    await expect(first).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page
      .locator("img[loading=eager]")
      .evaluateAll((images) =>
        Promise.all(images.map((image) => image.decode())),
      );
    await page.screenshot({ path: "test-results/preview-" + width + ".png" });
    await first.click();
    await expect(
      page.getByRole("dialog").locator("tbody tr").first(),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await page
      .getByRole("combobox", { name: "Mandi", exact: true })
      .selectOption({ index: 1 });
    await expect(page).toHaveURL(/market=/);
    await page.getByRole("button", { name: "₹/quintal" }).click();
    await page.getByRole("button", { name: "Table" }).click();
    await expect(page.locator("tbody tr").first()).toBeVisible();
    await page.getByRole("searchbox").fill("missing__invalid");
    await expect(
      page.getByText("No matching prices.", { exact: false }),
    ).toBeVisible();
    await page.getByText("Clear filters").click();
    await page.route("**/api/prices?*", (route) =>
      route.fulfill({ status: 503, body: "{}" }),
    );
    await page.getByText("Check live").click();
    await expect(page.getByRole("status")).toContainText(
      "Live prices unavailable",
    );
    await expect(page.locator("tbody tr").first()).toBeVisible();
  });
}
