import { expect, test } from "@playwright/test";
import { testServices } from "./service";

for (const development of [false, true]) {
  test(`框架迁移：${development ? "开发" : "生产构建"}的根路由、数据请求和资源接口`, async ({
    page,
  }, info) => {
    test.setTimeout(60_000);
    const services = testServices(info.outputPath("service"));
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    try {
      const { url } = await services.start({}, { development });
      expect((await page.goto(url))?.status()).toBe(200);
      await expect(
        page.getByRole("heading", { name: "书架", exact: true }),
      ).toBeVisible();
      expect((await page.request.head(url)).status()).toBe(200);
      for (const path of ["/_.data", "/settings.data", "/settings/_.data"]) {
        const response = await page.request.get(url + path);
        expect(response.status(), path).toBe(200);
        expect(response.headers()["content-type"]).toContain("text/x-script");
      }
      const status = await page.request.get(`${url}/tasks/status`);
      expect(status.status()).toBe(200);
      expect(status.headers()["content-type"]).toContain("application/json");
      expect((await page.request.get(`${url}/no-such-route`)).status()).toBe(
        404,
      );
      // Verify hydration and client-side loader/action requests, not just SSR.
      await page.getByRole("link", { name: "设置", exact: true }).click();
      await expect(page).toHaveURL(`${url}/settings`);
      // A cold Vite dependency optimization can reload the page after SSR.
      // Wait for an interactive menu before submitting a language action.
      await expect(async () => {
        await page.getByRole("button", { name: "语言", exact: true }).click();
        await expect(
          page.getByRole("menuitem", { name: "English", exact: true }),
        ).toBeVisible({ timeout: 1_000 });
      }).toPass({ timeout: 15_000 });
      await page
        .getByRole("menuitem", { name: "English", exact: true })
        .click();
      await expect(page).toHaveTitle("Settings · comic-dl-web");
      await page.getByRole("link", { name: "Shelf", exact: true }).click();
      await expect(page).toHaveURL(`${url}/`);
      await expect(page).toHaveTitle("Shelf · comic-dl-web");
      expect(errors).toEqual([]);
    } finally {
      await services.stopServers();
    }
  });
}
