import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const criticalRoutes = [
  "/en",
  "/tr",
  "/en/player/atlas-7",
  "/en/player/atlas-7/matches",
  "/en/match/EUW1_DEMO_001",
  "/en/champions",
  "/en/champions/ahri/middle",
  "/en/matchups/ahri/middle/syndra",
  "/en/specialists",
  "/en/methodology",
  "/en/legal/privacy",
  "/en/account",
  "/tr/account",
  "/tr/legal",
  "/local/en",
  "/local/en/champions",
  "/local/en/matchups",
  "/local/en/matchups/ahri/middle/syndra",
  "/local/tr/specialists",
  "/tr/maintenance",
  "/tr/suppressed",
  "/tr/policy-disabled",
];

for (const route of criticalRoutes) {
  test(`${route} has no automatically detectable WCAG A/AA violations`, async ({
    page,
  }) => {
    await page.goto(route);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(results.violations).toEqual([]);
  });
}

test("the main flow is keyboard reachable", async ({ page }) => {
  await page.goto("/en");
  const primarySearch = page.locator("#player-search");
  await primarySearch.getByLabel("GameName#TagLine").focus();
  await primarySearch.getByLabel("GameName#TagLine").fill("Atlas Seven#EUW");
  await page.keyboard.press("Tab");
  await expect(
    primarySearch.getByRole("button", { name: "Analyze player" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/en\/player\/atlas-7$/);
});

test("mocked account-ready contract has no automatic A/AA violations", async ({
  page,
}) => {
  await page.route("**/api/account", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        userId: "usr_review0001",
        email: "review@example.invalid",
        emailVerified: true,
        lifecycleState: "active",
        preferences: {
          locale: "en",
          timezone: "Europe/Istanbul",
          analyticsConsent: false,
          productEmailConsent: false,
        },
        capabilities: {
          savedContent: true,
          privacyExport: true,
          accountDeletion: true,
          riotOwnership: "disabled_pending_riot_approval",
        },
      }),
    }),
  );
  await page.goto("/en/account");
  await expect(page.getByText("review@example.invalid")).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});
