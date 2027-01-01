import { expect, test } from "@playwright/test";

const VIEWPORT_WIDTHS = [320, 360, 375, 390, 430, 768, 1440] as const;

test.describe("Phase 2 Visual Foundation", () => {
  for (const width of VIEWPORT_WIDTHS) {
    test(`zero horizontal overflow at ${width}px on / and /dashboard`, async ({ page }) => {
      const consoleErrors: string[] = [];
      const failedUrls: string[] = [];
      page.on("pageerror", (err) => consoleErrors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });
      page.on("response", (res) => {
        if (res.status() >= 400) failedUrls.push(`${res.status()} ${res.url()}`);
      });

      await page.setViewportSize({ width, height: 844 });

      await page.goto("/");
      await expect(page.getByRole("heading", { name: /Every .*device already tagged/i })).toBeVisible();
      const homeOverflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(homeOverflow.scrollWidth).toBeLessThanOrEqual(homeOverflow.innerWidth);

      await page.goto("/dashboard");
      await expect(page.getByRole("heading", { name: "Operations Dashboard" })).toBeVisible();
      const dashOverflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(dashOverflow.scrollWidth).toBeLessThanOrEqual(dashOverflow.innerWidth);

      expect(failedUrls).toEqual([]);
      expect(consoleErrors).toEqual([]);
    });
  }

  test("landing page and /track rely on QR flow without ticket reference or tracking code inputs", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByLabel(/Ticket Reference/i)).toHaveCount(0);
    await expect(page.getByLabel(/Tracking Code/i)).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Operator Sign In", exact: true })).toBeVisible();

    await page.goto("/track");
    await expect(page.getByRole("heading", { name: /Scan Device QR to Track/i })).toBeVisible();
    await expect(page.getByLabel(/Ticket Reference/i)).toHaveCount(0);
    await expect(page.getByLabel(/Tracking Code/i)).toHaveCount(0);
  });

  test("dashboard dialogs, filters, mobile drawer, keyboard Escape, and theme toggle work", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/dashboard");

    // Inspect dialog + Escape close
    await page.getByRole("button", { name: "Inspect TKT-2026-000001" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();

    // Create Ticket dialog validation + GlassSelect frosted dropdown inside dialog
    await page.getByRole("button", { name: "Create Ticket" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Submit Preview" }).click();
    await expect(page.getByRole("alert")).toContainText(/Select a department/i);
    await page.getByRole("dialog").getByRole("combobox", { name: /Department/i }).click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await page.getByRole("option", { name: "OPD", exact: true }).click();
    await expect(page.getByRole("dialog").getByRole("combobox", { name: /Department/i })).toContainText("OPD");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();

    // Filter empty state + Reset Filters
    await page.getByLabel("Search tickets").fill("NON-EXISTENT-QUERY");
    await expect(page.getByText("No matching preview tickets")).toBeVisible();
    await page.getByRole("button", { name: "Reset Filters" }).click();
    await expect(page.getByRole("button", { name: "Inspect TKT-2026-000001" })).toBeVisible();

    // Theme toggle switches class on <html>
    const themeBtn = page.getByRole("button", { name: /Switch to (dark|light) theme/i });
    await themeBtn.click();
    const hasThemeClass = await page.evaluate(
      () =>
        document.documentElement.classList.contains("dark") ||
        document.documentElement.classList.contains("light"),
    );
    expect(hasThemeClass).toBe(true);

    // Mobile drawer and bottom dock at 375px
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(page.getByRole("navigation", { name: "Mobile quick navigation" })).toBeVisible();
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("dialog").getByRole("button", { name: /Logout/i })).toBeVisible();
    await page.getByRole("button", { name: "Close navigation menu" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("login page validates inputs and /api/health reports database status safely", async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Operator Sign In" })).toBeVisible();
    await expect(page.getByPlaceholder("Username", { exact: true })).toBeVisible();
    await expect(page.getByPlaceholder("Password", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(
      page.getByText(/Enter both your username or email and password\./i),
    ).toBeVisible();

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

    const healthRes = await request.get("/api/health");
    expect([200, 503]).toContain(healthRes.status());
    const healthJson = await healthRes.json();
    expect(healthJson).toHaveProperty("status");
    expect(healthJson).toHaveProperty("database");
  });

  test("Phase 4 public scan, tracking, and module routes render cleanly without overflow", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 375, height: 812 });

    await page.goto("/scan/invalid-demo-qr");
    await expect(page.getByRole("heading", { name: /Invalid or Revoked QR Code/i })).toBeVisible();

    await page.goto("/track/TKT-2026-000001");
    await expect(page.getByRole("heading", { name: /Track TKT-2026-000001/i })).toBeVisible();

    for (const route of [
      "/departments",
      "/devices",
      "/qr-management",
      "/tickets",
      "/technicians",
      "/users",
      "/sla",
      "/reports",
      "/notifications",
      "/audit-logs",
      "/settings",
    ]) {
      await page.goto(route);
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
    }

    expect(consoleErrors).toEqual([]);
  });

  test("Phase 6 security endpoints, reduced motion, and keyboard focus checks", async ({
    page,
    request,
  }) => {
    // Unauthenticated protected API endpoints must reject without exposing stack traces
    const exportRes = await request.get("/api/reports/export?format=xlsx");
    expect(exportRes.status()).toBe(401);

    const qrRes = await request.get("/api/qr/00000000-0000-0000-0000-000000000000/svg");
    expect(qrRes.status()).toBe(401);

    // Reduced-motion media query renders static, animation-free landing layout
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Every device already tagged\. Now get it \(fixed\)\./i }),
    ).toBeVisible();

    // Keyboard Tab focuses interactive elements
    await page.keyboard.press("Tab");
    const focusedTag = await page.evaluate(() => document.activeElement?.tagName ?? "");
    expect(["A", "BUTTON", "INPUT"]).toContain(focusedTag);

    // Branding & developer attribution checks
    await expect(page.getByText(/Developed by Darshan Rao/i)).toBeVisible();
    const logoLoaded = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll("img"));
      return imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth > 0);
    });
    expect(logoLoaded).toBe(true);

    // IT asset cards render cleanly on the landing page
    await expect(page.getByText("Servers")).toBeVisible();
    await expect(page.getByText("Printers")).toBeVisible();
  });
});
