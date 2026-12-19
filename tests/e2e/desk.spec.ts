import { expect, test, type Page } from "@playwright/test";
import { addDays, clubToday } from "../../src/lib/dates";

const date = addDays(clubToday(), 6);

async function choose(page: Page, label: string, option: string | RegExp) {
  await page.getByLabel(label, { exact: true }).press("ArrowDown"); // react-select hides its real input
  await page.getByRole("option", { name: option }).click();
}

test("the desk books a walk-in, moves it, takes the money, then closes the court", async ({ page }) => {
  await page.goto(`/desk?date=${date}`);
  await page.locator("#email").fill("desk@padel.test");
  await page.locator("#password").fill("padel-demo-123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  await page.getByRole("button", { name: "Court 1, 6 pm, free" }).click();
  await page.getByRole("button", { name: "Walk-in" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Usman");
  await page.getByLabel("Phone (optional)").fill("0300 999 8877");
  await page.getByRole("button", { name: /^Book for/ }).click();
  await expect(page).toHaveURL(/booking=[0-9a-f-]{36}$/);
  await page.reload(); // the link alone opens the panel
  const panel = page.getByRole("complementary", { name: "Usman" });
  await expect(panel).toContainText("6 pm – 7:30 pm");

  await panel.getByRole("button", { name: "Move", exact: true }).click();
  await choose(page, "Court", "Court 3");
  await choose(page, "Start", "8 pm");
  await panel.getByRole("button", { name: "Move booking" }).click();
  await expect(panel).toContainText("8 pm – 9:30 pm");
  await panel.getByRole("button", { name: "Cash" }).click();
  await expect(panel.getByText("Paid: cash")).toBeVisible();
  await expect(panel.getByRole("region", { name: "History" })).toContainText(/Booked.*Moved: Court 1.*→ Court 3.*Paid/);
  await expect(page.getByRole("button", { name: "Court 1, 6 pm, free" })).toBeVisible();

  await page.getByRole("button", { name: "Close a court" }).click();
  await choose(page, "What to close", "Court 3");
  await page.getByLabel("From", { exact: true }).fill(`${date}T20:30`);
  await page.getByLabel("To", { exact: true }).fill(`${date}T22:00`);
  await page.getByLabel(/^Reason/).fill("New net");
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.getByText("1 booking is in the way")).toBeVisible();
  await expect(page.getByRole("link", { name: "0300 999 8877" })).toBeVisible();
  await page.getByRole("button", { name: "Close and cancel this booking" }).click();
  await expect(page.getByText("please call the players")).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("button", { name: /Closed\s*New net/ })).toBeVisible();

  // The list finds it by phone number, whatever its spacing.
  await page.goto("/bookings?status=cancelled&pay=paid");
  await page.getByLabel("Name or phone").fill("03009998877");
  await expect(page).toHaveURL(/q=03009998877/);
  await page.getByRole("link", { name: /Usman/ }).click();
  await expect(page.getByText("Court closed: New net").first()).toBeVisible();
  await expect(page.getByText(/^Refund/)).toBeVisible();
});

test("a player can't open the desk and only gets their own bookings page", async ({ page }) => {
  await page.goto("/desk");
  await page.locator("#email").fill("hira.shah@padel.test");
  await page.locator("#password").fill("padel-demo-123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/book$/);
  await page.goto("/bookings");
  await expect(page.getByRole("heading", { name: "My bookings" })).toBeVisible();
});
