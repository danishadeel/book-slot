import { expect, test } from "@playwright/test";
import { addDays, clubToday } from "../../src/lib/dates";

test("a player books a court from a link, then cancels it", async ({ page }) => {
  const url = `/book?date=${addDays(clubToday(), 5)}&len=60`;
  await page.goto(url); // signed out: sign-in must bring us back to this link
  await page.locator("#email").fill("hira.shah@padel.test");
  await page.locator("#password").fill("padel-demo-123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  const cell = page.getByRole("button", { name: /^Court 2, 7:30 pm,/ });
  await cell.click();
  await expect(page).toHaveURL(/len=60&court=[0-9a-f-]{36}&start=19%3A30$/);
  await page.reload(); // the link alone restores the choice
  await expect(cell).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Your booking")).toContainText("7:30 pm – 8:30 pm");

  await page.getByRole("button", { name: "Confirm booking" }).click();
  await expect(page.getByText("Your court is booked")).toBeVisible();

  await page.goto(url);
  await expect(page.getByRole("button", { name: /^Court 1, 7:30 pm,/ })).toBeVisible();
  await expect(cell).toHaveCount(0); // taken

  await page.goto("/bookings");
  await page.getByRole("link", { name: /7:30 pm – 8:30 pm · Court 2/ }).click();
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await page.getByRole("button", { name: "Yes, cancel it" }).click();
  await expect(page.getByText("Cancelled", { exact: true })).toBeVisible();

  await page.goto(url);
  await expect(cell).toBeVisible(); // free again
});
