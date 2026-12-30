import { test, expect } from "@playwright/test";

test("student1 logs in, requests a loan, and sees it in the list", async ({ page }) => {
  const purpose = `E2E loan ${Date.now()}`;

  // Protected route -> redirected to the login page
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fdashboard/);

  await page.getByLabel("Username or email").fill("student1");
  await page.getByLabel("Password").fill("pass1234");
  await page.getByRole("button", { name: "Log in" }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "My loans" })).toBeVisible();

  // Create a booking (loan)
  const equipment = page.getByLabel("Equipment");
  await expect(equipment.locator("option", { hasText: "Arduino Uno R3 Kit" })).toHaveCount(1);
  await equipment.selectOption({ label: "Arduino Uno R3 Kit (12 available)" });
  await page.getByLabel("Quantity").fill("1");
  await page.getByLabel(/Purpose/).fill(purpose);
  await page.getByRole("button", { name: "Request loan" }).click();

  // It appears in the list (optimistically first, then confirmed by the server with a real id)
  const row = page.getByRole("list", { name: "My loans" }).getByRole("listitem").filter({ hasText: purpose });
  await expect(row).toBeVisible();
  await expect(row).toContainText("Arduino Uno R3 Kit");
  await expect(row).toContainText(/#\d+/);
  await expect(row).toContainText("Awaiting staff");
  await expect(page.getByRole("status").filter({ hasText: "Loan requested" })).toBeVisible();

  // 409: asking for more units than exist shows the API's message next to the form, and is rolled back
  await equipment.selectOption({ label: "Arduino Uno R3 Kit (11 available)" });
  await page.getByLabel("Quantity").fill("50");
  await page.getByLabel(/Purpose/).fill("too many");
  await page.getByRole("button", { name: "Request loan" }).click();
  const form = page.getByRole("form", { name: "New loan" });
  await expect(form.getByRole("alert")).toContainText("Not enough units left: requested 50");
  await expect(page.getByRole("listitem").filter({ hasText: "too many" })).toHaveCount(0);

  // Footer on the page
  await expect(page.getByTestId("student-credit")).toContainText("FA23-BCS-054");
});
