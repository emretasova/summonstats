import { expect, test } from "@playwright/test";

test("English search reaches the fictional player profile", async ({
  page,
}) => {
  await page.goto("/en");

  await expect(page.locator(".ss-disclosure")).toContainText("DEMO DATA");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Read the game",
  );

  const primarySearch = page.locator("#player-search");
  await primarySearch.getByLabel("Region").selectOption("EUW1");
  await primarySearch.getByLabel("GameName#TagLine").fill("Atlas Seven#EUW");
  await primarySearch.getByRole("button", { name: "Analyze player" }).click();

  await expect(page).toHaveURL(/\/en\/player\/atlas-7$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Atlas Seven#EUW",
  );
  await expect(page.getByText(/Specialist Score/).first()).toBeVisible();
});

test("Turkish search keeps locale and the demo disclosure", async ({
  page,
}) => {
  await page.goto("/tr");

  await expect(page.locator("html")).toHaveAttribute("lang", "tr");
  await expect(page.locator(".ss-disclosure")).toContainText("DEMO VERİ");
  const primarySearch = page.locator("#player-search");
  await primarySearch.getByLabel("GameName#TagLine").fill("Atlas Seven#EUW");
  await primarySearch
    .getByRole("button", { name: "Oyuncuyu analiz et" })
    .click();

  await expect(page).toHaveURL(/\/tr\/player\/atlas-7$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Atlas Seven#EUW",
  );
});

test("mobile shell exposes localized navigation without changing the URL", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tr/player/atlas-7");

  await page.locator('summary[aria-label="Menüyü aç"]').click();
  const mobileNavigation = page.getByRole("navigation", {
    name: "Mobil navigasyon",
  });
  await expect(mobileNavigation).toBeVisible();
  await expect(
    mobileNavigation.getByRole("link", { name: "Uzmanlar" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/tr\/player\/atlas-7$/);
});

test("local real-data shell remains explicit and locale-correct", async ({
  page,
}) => {
  const response = await page.goto("/local/tr");

  expect(response?.status()).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("lang", "tr");
  await expect(page.getByRole("status").first()).toContainText(
    "YEREL GELİŞTİRME",
  );
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Yerel oyuncu analizi",
  );
});

test("local semantic analytics routes never fall back to demo data", async ({
  page,
}) => {
  for (const route of [
    "/local/en/champions",
    "/local/en/champions/ahri",
    "/local/en/matchups",
  ]) {
    const response = await page.goto(route);
    expect(response?.status(), route).toBe(200);
    await expect(page.locator(".ss-disclosure"), route).toContainText(
      "LOCAL DEVELOPMENT",
    );
    await expect(page.locator(".ss-disclosure"), route).not.toContainText(
      "DEMO DATA",
    );
  }

  for (const route of [
    "/local/en/champions/ahri/middle",
    "/local/en/matchups/ahri/middle/syndra",
    "/local/en/specialists",
  ]) {
    const response = await page.goto(route);
    expect(response?.status(), route).toBe(200);
    await expect(page.getByRole("status").last(), route).toContainText(
      "Local analytics data is unavailable",
    );
    await expect(page.getByRole("status").last(), route).toContainText(
      "local_data_unavailable",
    );
  }
});

test("local matchup finder preserves the local provider boundary", async ({
  page,
}) => {
  await page.goto("/local/en/matchups");
  await page.getByRole("button", { name: "Open matchup" }).click();

  await expect(page).toHaveURL(/\/local\/en\/matchups\/ahri\/middle\/syndra$/);
  await expect(page.getByRole("status").last()).toContainText(
    "never falls back to fixtures",
  );
});

test("the primary demo analysis routes render auditable content", async ({
  page,
}) => {
  const routes = [
    "/en/match/EUW1_DEMO_001",
    "/en/player/atlas-7/matches",
    "/en/champions",
    "/en/champions/ahri",
    "/en/champions/ahri/middle",
    "/en/matchups",
    "/en/matchups/ahri/middle/syndra",
    "/en/specialists",
    "/en/specialists/solara",
    "/en/matchups/ahri-vs-syndra",
    "/en/methodology",
    "/en/legal",
    "/en/legal/privacy",
    "/en/sign-in",
    "/en/maintenance",
    "/en/suppressed",
    "/en/policy-disabled",
  ];

  for (const route of routes) {
    const response = await page.goto(route);
    expect(response?.status(), route).toBe(200);
    await expect(page.locator(".ss-disclosure"), route).toContainText(
      "DEMO DATA",
    );
    await expect(page.locator("h1"), route).toBeVisible();
  }
});

test("localized system states preserve Turkish copy and safe codes", async ({
  page,
}) => {
  for (const [route, heading, code] of [
    [
      "/tr/maintenance",
      "Analiz geçici olarak duraklatıldı",
      "maintenance_active",
    ],
    ["/tr/suppressed", "Bu kayıt kullanılamıyor", "deleted_or_suppressed"],
    ["/tr/policy-disabled", "Bu yetenek devre dışı", "policy_disabled"],
  ] as const) {
    const response = await page.goto(route);
    expect(response?.status(), route).toBe(200);
    await expect(page.getByRole("heading", { level: 1 }), route).toHaveText(
      heading,
    );
    await expect(page.getByText(code, { exact: true }), route).toBeVisible();
  }

  const missing = await page.goto("/tr/olmayan-sayfa");
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Analiz yüzeyi bulunamadı",
  );
});

test("critical public layouts reflow without horizontal document overflow", async ({
  page,
}) => {
  for (const width of [360, 390, 640, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/tr/player/atlas-7");
    await expect(page.locator("main:not([aria-busy='true'])")).toBeVisible();
    const fits = await page.evaluate(
      () =>
        Math.ceil(document.documentElement.scrollWidth) <=
        Math.ceil(document.documentElement.clientWidth),
    );
    expect(fits, `${width}px viewport`).toBe(true);
  }
});

test("legacy matchup URL redirects to its semantic canonical route", async ({
  page,
}) => {
  const response = await page.goto("/en/matchups/ahri-vs-syndra");

  expect(response?.status()).toBe(200);
  await expect(page).toHaveURL(/\/en\/matchups\/ahri\/middle\/syndra$/);
});

test("development Design Lab is absent from the production route table", async ({
  page,
}) => {
  const response = await page.goto("/__design");

  expect(response?.status()).toBe(404);
});

test("invalid Riot ID input reports an accessible error", async ({ page }) => {
  await page.goto("/en");
  const primarySearch = page.locator("#player-search");
  await primarySearch.getByLabel("GameName#TagLine").fill("invalid");
  await primarySearch.getByRole("button", { name: "Analyze player" }).click();

  await expect(primarySearch.locator(".ss-form-error")).toHaveText(
    "Use the GameName#TagLine format.",
  );
  await expect(primarySearch.getByLabel("GameName#TagLine")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
});

test("disabled account services fail closed without fictional private data", async ({
  page,
}) => {
  const response = await page.goto("/en/account");

  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { level: 1, name: "Your SummonStats account" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Account services are not enabled",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("No fictional account data is shown."),
  ).toBeVisible();
  await expect(page.locator('input[type="email"]')).toHaveCount(0);
});

test("Turkish account state remains localized and fail closed", async ({
  page,
}) => {
  const response = await page.goto("/tr/account");

  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { level: 1, name: "SummonStats hesabın" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Hesap servisleri etkin değil",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Kurgusal hesap verisi gösterilmez."),
  ).toBeVisible();
  await expect(page.locator('input[type="email"]')).toHaveCount(0);
});

test("account-ready presentation uses a mocked network contract only", async ({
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

  await expect(
    page.getByRole("heading", { level: 2, name: "Account summary" }),
  ).toBeVisible();
  await expect(page.getByText("review@example.invalid")).toBeVisible();
  await expect(page.getByText(/No fictional account data/u)).toHaveCount(0);
});

test("disabled account BFF rejects session and device operations", async ({
  request,
}) => {
  const devices = await request.get("/api/account/devices");
  const logout = await request.post("/api/account/logout", { data: {} });

  expect(devices.status()).toBe(503);
  expect(await devices.json()).toMatchObject({ code: "account_unavailable" });
  expect(logout.status()).toBe(503);
  expect(await logout.json()).toMatchObject({ code: "account_unavailable" });
  expect(logout.headers()["set-cookie"]).toBeUndefined();
});
