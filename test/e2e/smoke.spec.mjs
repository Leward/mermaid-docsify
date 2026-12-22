import { test, expect } from '@playwright/test';

// Smoke test in a real browser: real docsify + real mermaid (served by
// ./serve.mjs). Verifies diagrams render.
test('renders diagrams', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.mermaid svg').first()).toBeVisible();
});
