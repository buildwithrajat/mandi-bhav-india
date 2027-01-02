import { test, expect } from "@playwright/test";
for (const width of [375, 1440]) {
  test("compare saved prices at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/mandi-bhav-india/");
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
    await page.route("**/data/districts/**", (route) =>
      route.fulfill({ status: 503, body: "{}" }),
    );
    await page.getByText("Refresh").click();
    await expect(page.getByRole("status")).toContainText("Refresh failed");
    await expect(page.locator("tbody tr").first()).toBeVisible();
  });
}

test("loading placeholders and incremental results", async ({ page }) => {
  let release;
  const ready = new Promise((resolve) => {
    release = resolve;
  });
  await page.route("**/data/districts/**", async (route) => {
    await ready;
    await route.continue();
  });
  await page.goto("/mandi-bhav-india/");
  await expect(page.locator(".skeleton-card")).toHaveCount(12);
  await page.getByRole("button", { name: "Table" }).click();
  await expect(page.locator(".skeleton-table")).toBeVisible();
  release();
  const more = page.getByRole("button", { name: "Load more" });
  await expect(page.locator("tbody tr")).toHaveCount(25);
  await more.click();
  await expect(page.locator("tbody tr")).toHaveCount(50);
  await page.getByRole("button", { name: "Gallery" }).click();
  const cards = page.locator(".card");
  await expect(cards).toHaveCount(12);
  await more.click();
  await expect(cards).toHaveCount(24);
  await page.getByRole("combobox", { name: "Sort prices" }).selectOption("asc");
  await expect(cards).toHaveCount(12);
  const total = Number(await page.locator(".title em").innerText());
  for (let i = 12; i < total; i += 12) await more.click();
  await expect(cards).toHaveCount(total);
  await expect(more).toHaveCount(0);
  const firstName = await cards.first().locator("h3").innerText();
  await page
    .getByRole("combobox", { name: "Commodity", exact: true })
    .selectOption({ label: firstName });
  await expect(cards).toHaveCount(1);
  await expect(more).toHaveCount(0);
});
