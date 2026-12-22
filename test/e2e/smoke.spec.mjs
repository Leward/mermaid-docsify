import { test, expect } from '@playwright/test';

// Smoke test in a real browser: real docsify + real mermaid (served by
// ./serve.mjs). Verifies diagrams render and follow the
// docsify-darklight-theme toggle (light default theme, dark theme
// after clicking the toggle).
const nodeFill = (page) => page.locator('.mermaid svg .node rect').first()
  .evaluate((el) => getComputedStyle(el).fill);

test('renders diagrams and re-renders with the dark theme on toggle click', async ({ page }) => {
  await page.goto('/');
  const svg = page.locator('.mermaid svg').first();
  await expect(svg).toBeVisible();

  const lightFill = await nodeFill(page);
  await page.locator('#docsify-darklight-theme').click();
  await expect.poll(() => nodeFill(page)).not.toBe(lightFill);
  await expect(svg).toBeVisible();
});
