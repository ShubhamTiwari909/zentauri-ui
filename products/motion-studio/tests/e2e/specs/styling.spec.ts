import { expect, test, type Page } from "@playwright/test";

/** Schema v6 styling from the inspector: text style, effects, borders, and image fit. */

const inspector = (page: Page) => page.getByRole("complementary", { name: "Inspector" });
const canvasStyle = (page: Page, name: string, property: string) =>
  page
    .getByRole("button", { name: `Select ${name}` })
    .evaluate((node, property) => getComputedStyle(node).getPropertyValue(property), property);

async function blank(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "New" }).click();
}

test.describe("Styling", () => {
  test("text takes italic, case, its place in the box and padding", async ({ page }) => {
    await blank(page);
    await page.getByRole("button", { name: "Add text" }).click();
    const text = inspector(page);
    await text.getByRole("checkbox", { name: "Italic" }).check({ force: true });
    await text.getByRole("checkbox", { name: "Underline" }).check({ force: true });
    // Underline and strikethrough are one line at a time.
    await text.getByRole("checkbox", { name: "Strikethrough" }).check({ force: true });
    await expect(text.getByRole("checkbox", { name: "Underline" })).not.toBeChecked();
    await text.getByLabel("Case").selectOption("uppercase");
    await text.getByRole("radio", { name: "Text in the middle" }).check({ force: true });
    await text.getByLabel("Padding", { exact: true }).fill("12");

    expect(await canvasStyle(page, "Text 1", "font-style")).toBe("italic");
    expect(await canvasStyle(page, "Text 1", "text-decoration-line")).toBe("line-through");
    expect(await canvasStyle(page, "Text 1", "text-transform")).toBe("uppercase");
    expect(await canvasStyle(page, "Text 1", "justify-content")).toBe("center");
    expect(await canvasStyle(page, "Text 1", "padding-top")).toBe("12px");
  });

  test("a shape takes effects, a per-side border and an outline, and exports them", async ({
    page,
  }) => {
    await blank(page);
    await page.getByRole("button", { name: "Add rectangle" }).click();
    const panel = inspector(page);
    await panel.getByLabel("Blend").selectOption("multiply");
    await panel.getByLabel("Blur", { exact: true }).fill("4");
    await panel.getByLabel("Grayscale", { exact: true }).fill("50");

    await panel.getByRole("button", { name: "Per side", exact: true }).click();
    await panel.getByLabel("Left", { exact: true }).fill("8");
    await panel.getByRole("button", { name: "Add outline" }).click();

    expect(await canvasStyle(page, "Rectangle 1", "mix-blend-mode")).toBe("multiply");
    expect(await canvasStyle(page, "Rectangle 1", "filter")).toBe("blur(4px) grayscale(0.5)");
    expect(await canvasStyle(page, "Rectangle 1", "border-left-width")).toBe("8px");
    expect(await canvasStyle(page, "Rectangle 1", "border-top-width")).toBe("0px");
    expect(await canvasStyle(page, "Rectangle 1", "outline-offset")).toBe("4px");

    await page.getByRole("button", { name: "Export", exact: true }).click();
    const exported = page.getByRole("complementary", { name: /Export/ });
    await exported.getByRole("tab", { name: "styles.css" }).click();
    const code = exported.getByRole("tabpanel");
    await expect(code).toContainText("filter: blur(4px) grayscale(0.5);");
    await expect(code).toContainText("mix-blend-mode: multiply;");
    await expect(code).toContainText("border-width: 0 0 0 8px;");
    await expect(code).toContainText("outline-offset: 4px;");
  });

  test("an image fits its box and keeps its focal point in view", async ({ page }) => {
    await blank(page);
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Add image" }).click();
    await (
      await chooser
    ).setFiles({
      name: "wide.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="100"><rect width="400" height="100" fill="#2c5cff"/></svg>',
      ),
    });
    const panel = inspector(page);
    await panel.getByLabel("Fit").selectOption("contain");
    await panel.getByLabel("Down", { exact: true }).fill("0");

    const picture = page.getByRole("button", { name: /^Select / }).locator("img");
    await expect(picture).toHaveCSS("object-fit", "contain");
    await expect(picture).toHaveCSS("object-position", "50% 0%");
  });

  test("blur and filters animate, and the canvas plays them", async ({ page }) => {
    await blank(page);
    await page.getByRole("button", { name: "Add rectangle" }).click();
    await inspector(page).getByRole("button", { name: "Blur in" }).click();
    await expect(page.getByRole("button", { name: /Blur keyframe at frame/ })).toHaveCount(2);

    // At the start of the track the rectangle is blurred 16 px; at its end, sharp.
    const slider = page.getByRole("slider", { name: "Playhead" });
    await slider.focus();
    await page.keyboard.press("Home");
    expect(await canvasStyle(page, "Rectangle 1", "filter")).toBe("blur(16px)");
    await page.keyboard.press("End");
    expect(await canvasStyle(page, "Rectangle 1", "filter")).toBe("blur(0px)");

    // Grayscale from the Animate menu starts at the layer's own value.
    await inspector(page).getByLabel("Animate").selectOption("grayscale");
    await expect(inspector(page).getByLabel("Value", { exact: true })).toHaveValue("0");

    await page.getByRole("button", { name: "Export", exact: true }).click();
    const exported = page.getByRole("complementary", { name: /Export/ });
    await exported.getByRole("tab", { name: "styles.css" }).click();
    await expect(exported.getByRole("tabpanel")).toContainText(
      "filter: blur(calc(var(--ms-blur, 0) * 1px)) grayscale(var(--ms-grayscale, 0));",
    );
  });
});
