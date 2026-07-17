import { expect, test, type Page } from "@playwright/test";

const deterministicArt = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#37f2ae"/><stop offset="1" stop-color="#291044"/>
    </linearGradient></defs>
    <rect width="64" height="64" fill="#0b1218"/>
    <path d="M8 52 26 12l12 20 8-10 10 30Z" fill="url(#g)"/>
  </svg>`;

test.beforeEach(async ({ page }) => {
  await page.route("https://ddragon.leagueoflegends.com/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "image/svg+xml",
      body: deterministicArt,
    }),
  );
});

async function waitForStablePage(page: Page) {
  await expect(page.locator(".ss-loading-stack")).toHaveCount(0);
  await expect(page.locator("main")).toBeVisible();
}

test("English overview desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/en");
  await waitForStablePage(page);
  await expect(page).toHaveScreenshot("overview-en-desktop.png", {
    fullPage: true,
  });
});

test("Turkish overview mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tr");
  await waitForStablePage(page);
  await expect(page).toHaveScreenshot("overview-tr-mobile.png", {
    fullPage: true,
  });
});

test("player profile tablet", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/en/player/atlas-7");
  await waitForStablePage(page);
  await expect(page).toHaveScreenshot("player-en-tablet.png", {
    fullPage: true,
  });
});

test("champion role analytics desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/en/champions/ahri/middle");
  await waitForStablePage(page);
  await expect(page).toHaveScreenshot("champion-role-en-desktop.png", {
    fullPage: true,
  });
});

test("matchup analytics desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/en/matchups/ahri/middle/syndra");
  await waitForStablePage(page);
  await expect(page).toHaveScreenshot("matchup-en-desktop.png", {
    fullPage: true,
  });
});

test("account disabled state desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/en/account");
  await waitForStablePage(page);
  await expect(page).toHaveScreenshot("account-disabled-en-desktop.png", {
    fullPage: true,
  });
});

test("match detail evidence desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/en/match/EUW1_DEMO_001?playerId=atlas-7");
  await waitForStablePage(page);
  await expect(page).toHaveScreenshot("match-detail-en-desktop.png", {
    fullPage: true,
  });
});

test("specialist board desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/en/specialists");
  await waitForStablePage(page);
  await expect(page).toHaveScreenshot("specialists-en-desktop.png", {
    fullPage: true,
  });
});

test("local mode gate desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/local/en");
  await waitForStablePage(page);
  await expect(page).toHaveScreenshot("local-en-desktop.png", {
    fullPage: true,
  });
});

test("policy-disabled system state desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/en/policy-disabled");
  await waitForStablePage(page);
  await expect(page).toHaveScreenshot("policy-disabled-en-desktop.png", {
    fullPage: true,
  });
});

test("champion directory remains usable when Data Dragon art fails", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/en/champions");
  await waitForStablePage(page);
  await page.locator(".ss-game-asset").evaluateAll((images) => {
    for (const image of images) {
      if (image instanceof HTMLImageElement) {
        image.src = `/__missing-game-art-${crypto.randomUUID()}.png`;
      }
    }
  });
  await expect(
    page.locator('img[data-fallback-applied="true"]').first(),
  ).toBeVisible();
  await expect(page).toHaveScreenshot("champions-missing-art-en-desktop.png", {
    fullPage: true,
  });
});

test("account ready contract desktop", async ({ page }) => {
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
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/en/account");
  await expect(page.getByText("review@example.invalid")).toBeVisible();
  await waitForStablePage(page);
  await expect(page).toHaveScreenshot("account-ready-en-desktop.png", {
    fullPage: true,
  });
});
