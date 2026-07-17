import { expect, test } from "@playwright/test";

for (const viewport of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1440, height: 1000 },
] as const) {
  test(`${viewport.name} homepage never requests the unoptimized video source`, async ({
    page,
  }) => {
    const videoRequests: string[] = [];
    page.on("request", (request) => {
      if (/\.(mp4|webm)(?:\?|$)/i.test(request.url()))
        videoRequests.push(request.url());
    });
    await page.setViewportSize(viewport);
    await page.goto("/en");

    expect(videoRequests).toEqual([]);
    await expect(page.locator("video")).toHaveCount(0);
  });
}
