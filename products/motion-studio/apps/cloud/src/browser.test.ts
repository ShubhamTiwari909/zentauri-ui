import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { expect, it } from "vitest";
import { fixture } from "./fixture";

it.skipIf(process.env.CLOUD_BROWSER !== "1")(
  "signs in fresh profiles, manages grants and detects concurrent saves",
  async () => {
    const { origin, host, guest, close } = await fixture("http://127.0.0.1:5287");
    const vite = spawn(
      process.execPath,
      [
        resolve("../editor/node_modules/vite/bin/vite.js"),
        "--host",
        "127.0.0.1",
        "--port",
        "5287",
        "--strictPort",
      ],
      {
        cwd: resolve("../editor"),
        env: { ...process.env, VITE_STUDIO_CLOUD: "true", STUDIO_DEV_PROXY: host },
        stdio: "inherit",
      },
    );
    try {
      for (let i = 0; i < 100; i++) {
        if (vite.exitCode !== null) throw Error("Vite exited");
        if (
          await fetch(origin).then(
            (r) => r.ok,
            () => false,
          )
        )
          break;
        await new Promise((r) => setTimeout(r, 150));
      }
      const browser = await chromium.launch({ channel: "chromium" });
      try {
        async function start(code?: string) {
          const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
          page.setDefaultTimeout(10000);

          await page.goto(origin);
          await page.getByRole("link", { name: "Sign in" }).click();
          if (code) {
            await page.getByLabel("Invitation code").fill(code);
            await page.getByText("Accept invitation", { exact: true }).click();
          }
          await page.getByRole("button", { name: "Projects", exact: true }).click();
          return page;
        }
        const page = await start();
        await page.getByText("Save to cloud", { exact: true }).click();
        await page.getByText("Saved cloud revision 0").waitFor();
        await page.getByLabel("Email", { exact: true }).fill("guest@example.org");
        await page.getByRole("combobox", { name: "Role" }).selectOption("editor");
        await page.getByText("Create invitation").click();
        page.on("dialog", (d) => void d.accept());
        const code = await page.getByLabel("Cloud projects").locator("code").innerText();
        guest();
        const other = await start(code);
        await other.getByText(/Open .* · r0/).click();
        await other.getByRole("button", { name: "Projects", exact: true }).click();
        await other.getByText("Save revision", { exact: true }).click();
        await other.getByText("Saved cloud revision 1").waitFor();
        await page.getByText("Save revision", { exact: true }).click();
        await page.getByText(/Revision changed/).waitFor();
        await page.getByText(/Revoke guest/).click();
        await page.getByText(/Revoke guest/).waitFor({ state: "detached" });
        await other.getByText("Save revision", { exact: true }).click();
        await other.getByText(/Access denied/).waitFor();
        await other.reload();
        await other.getByText(/An invitation is required/).waitFor();
        expect(await page.evaluate(() => indexedDB.databases())).toEqual([]);
        await page.getByText("Sign out", { exact: true }).click();
        await page.getByRole("link", { name: "Sign in" }).waitFor();
      } finally {
        await browser.close();
      }
    } finally {
      vite.kill();
      close();
    }
  },
  90000,
);
