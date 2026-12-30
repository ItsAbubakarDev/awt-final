import { test, expect, type Page } from "@playwright/test";

async function login(page: Page, username: string, password = "pass1234") {
  await page.goto("/login");
  await page.getByLabel("Username or email").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL(/\/dashboard$/);
}

test("a new student signs up, borrows, staff confirm it, and the student can cancel another", async ({ browser }) => {
  const id = Date.now().toString().slice(-6);
  const username = `e2e${id}`;
  const student = await (await browser.newContext()).newPage();

  // Sign up -> signed in straight away
  await student.goto("/register");
  await student.getByLabel("Full name").fill("E2E Student");
  await student.getByLabel("Username").fill(username);
  await student.getByLabel("Registration number").fill("FA23-BCS-777");
  await student.getByLabel("University email").fill(`${username}@cui.edu.pk`);
  await student.getByLabel("Password", { exact: true }).fill("secret123");
  await student.getByLabel("Repeat password").fill("secret123");
  await student.getByRole("button", { name: "Create account" }).click();
  await expect(student).toHaveURL(/\/dashboard$/);
  await expect(student.getByText("Signed in as E2E Student")).toBeVisible();

  // Two loans: one to be confirmed by staff, one to cancel
  const equipment = student.getByLabel("Equipment");
  await expect(equipment.locator("option", { hasText: "Basys 3 FPGA Board" })).toHaveCount(1);
  for (const [label, purpose] of [["Basys 3 FPGA Board (8 available)", "FPGA lab"], ["ESP32 DevKit (15 available)", "to cancel"]]) {
    await equipment.selectOption({ label });
    await student.getByLabel("Quantity").fill("2");
    await student.getByLabel(/Purpose/).fill(purpose);
    await student.getByRole("button", { name: "Request loan" }).click();
    await expect(student.getByRole("listitem").filter({ hasText: purpose })).toContainText(/#\d+/);
  }

  // Cancel the second loan (optimistic, then confirmed)
  student.once("dialog", (d) => d.accept());
  await student.getByRole("listitem").filter({ hasText: "to cancel" }).getByRole("button", { name: /Cancel loan/ }).click();
  await expect(student.getByRole("status").filter({ hasText: "cancelled" })).toBeVisible();
  await student.getByRole("tab", { name: /History/ }).click();
  await expect(student.getByRole("listitem").filter({ hasText: "to cancel" })).toContainText("Cancelled");

  // Students are kept out of the staff area
  await student.goto("/staff");
  await expect(student).toHaveURL(/\/forbidden$/);

  // Staff confirm the FPGA loan
  const staff = await (await browser.newContext()).newPage();
  await login(staff, "staff1");
  await staff.goto("/staff?status=pending");
  const row = staff.getByRole("row").filter({ hasText: "E2E Student" }).filter({ hasText: "Basys 3" });
  await row.getByRole("button", { name: "Confirm" }).click();
  await expect(staff.getByRole("row").filter({ hasText: "E2E Student" }).filter({ hasText: "Basys 3" })).toHaveCount(0);
  await staff.goto("/staff?status=confirmed");
  await expect(staff.getByRole("row").filter({ hasText: "E2E Student" })).toContainText("Ready to collect");

  // The student sees the new status
  await student.goto("/dashboard");
  await expect(student.getByRole("listitem").filter({ hasText: "FPGA lab" })).toContainText("Ready to collect");

  // Staff add a new item to the inventory, then remove it
  await staff.goto("/staff/equipment");
  await staff.getByText("Add equipment").click();
  const add = staff.getByRole("form", { name: "Add equipment" });
  await add.getByLabel("Name").fill(`E2E Probe ${id}`);
  await add.getByLabel("Category").fill("Tools");
  await add.getByLabel("Lab").fill("Electronics Lab");
  await add.getByLabel("Total units").fill("3");
  await add.getByRole("button", { name: "Add to catalogue" }).click();
  const item = staff.getByRole("listitem").filter({ hasText: `E2E Probe ${id}` });
  await expect(item).toContainText("3/3 on the shelf");
  staff.once("dialog", (d) => d.accept());
  await item.getByRole("button", { name: `Remove E2E Probe ${id}` }).click();
  await expect(staff.getByRole("listitem").filter({ hasText: `E2E Probe ${id}` })).toHaveCount(0);
});
