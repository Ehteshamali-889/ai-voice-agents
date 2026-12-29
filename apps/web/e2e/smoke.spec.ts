/** Browser smoke test (no LiveKit needed): pnpm build && pnpm e2e */
import { expect, test } from "@playwright/test";

test("visitor can read the demo and test a routing rule", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Talk to an AI phone desk" })).toBeVisible();
  await page.getByRole("link", { name: "Routing rules" }).click();
  await page.getByLabel("Test sentence").fill("where is my order");
  await page.getByRole("button", { name: "Test" }).click();
  await expect(page.getByRole("status")).toContainText("order_status");
  await expect(page.getByRole("button", { name: "Save rules" })).toHaveCount(0);
});

test("admin signs in and reaches the call logs", async ({ page }) => {
  await page.goto("/logs");
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  await page.getByRole("link", { name: "Sign in" }).click();
  await page.getByLabel("Password").fill("e2e-only-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("status")).toHaveText("Signed in.");
  await page.getByRole("link", { name: "Routing rules" }).click();
  await expect(page.getByRole("button", { name: "Save rules" })).toBeVisible();
});

test("call page explains itself when LiveKit is not configured", async ({ page }) => {
  await page.goto("/call");
  await page.getByRole("button", { name: "Start call" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "not fully configured" })).toBeVisible();
});
