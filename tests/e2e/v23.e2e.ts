import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function expectWorkspaceFits(page: Page) {
  const layout = await page.getByRole('radiogroup').locator('svg text').evaluateAll(labels => ({
    labels: labels.map(label => label.getBoundingClientRect().bottom),
    height: innerHeight,
    scrollHeight: document.documentElement.scrollHeight,
  }));
  expect(layout.labels).toHaveLength(5);
  expect(Math.max(...layout.labels)).toBeLessThanOrEqual(layout.height);
  expect(layout.scrollHeight).toBeLessThanOrEqual(layout.height);
}

for (const [width, height] of [[1366, 720], [1366, 768], [1440, 900], [1920, 1080], [390, 844]]) {
  test(`V2.3 workspace, manual and capture at ${width}x${height}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto('/');
    await page.keyboard.press('Escape');
    const settings = page.getByRole('button', { name: 'Workspace settings', exact: true });
    const manual = page.getByRole('button', { name: 'Field Manual', exact: true });
    const screen = page.getByRole('region', { name: 'Serial monitor content' });
    await expect(page.locator('[data-connection="analyser"]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Restore connections', exact: true })).toHaveCount(0);
    if (width > 959) await expectWorkspaceFits(page);
    await page.screenshot({ path: info.outputPath('disconnected.png'), fullPage: true });
    await manual.click();
    const guide = page.getByRole('dialog', { name: 'Field Manual' });
    await expect(guide.getByRole('heading', { name: 'Easter egg hints' })).toBeVisible();
    await expect(guide.locator('details > summary').filter({ hasText: /^(Binary joke|Logic Analyser|Secret bootloader)$/ })).toHaveCount(3);
    const hint = guide.locator('details').filter({ hasText: 'Logic Analyser' }).first();
    await expect(hint.getByText('Set DIP to 1100 (12)', { exact: false })).toBeHidden();
    await hint.getByText('Logic Analyser', { exact: true }).click();
    await hint.getByText('Stronger hint', { exact: true }).click();
    await expect(hint.getByText('Set DIP to 1100 (12)', { exact: false })).toBeHidden();
    await hint.getByText('Exact solution', { exact: true }).click();
    await expect(hint.getByText('Set DIP to 1100 (12)', { exact: false })).toBeVisible();
    await guide.getByText('Secret bootloader', { exact: true }).scrollIntoViewIfNeeded();
    await expect(guide.getByRole('button', { name: 'Close', exact: true })).toBeInViewport();
    await page.screenshot({ path: info.outputPath('field-manual.png'), fullPage: true });
    await page.mouse.click(2, 2);
    await expect(guide).toBeHidden();
    await expect(manual).toBeFocused();
    await manual.click();
    await expect(hint.getByText('Set DIP to 1100 (12)', { exact: false })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(manual).toBeFocused();
    await page.reload();
    await manual.click();
    await expect(hint.getByText('Set DIP to 1100 (12)', { exact: false })).toBeVisible();
    await page.keyboard.press('Escape');

    const menu = page.getByRole('dialog', { name: 'Workspace settings' });
    await settings.click();
    await page.mouse.click(2, 2);
    await expect(menu).toBeHidden();
    await expect(settings).toBeFocused();
    await settings.click();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(settings).toBeFocused();
    await settings.click();
    await expect(menu.getByRole('link', { name: /resume/i })).toHaveAttribute('target', '_blank');
    await menu.getByRole('button', { name: 'View portfolio' }).click();
    await expect(screen.getByRole('heading', { name: /Ibrahim/ })).toBeVisible();
    const portfolioHeight = (await screen.boundingBox())!.height;
    await page.screenshot({ path: info.outputPath('about.png'), fullPage: true });
    if (width > 959) await expectWorkspaceFits(page);
    await page.getByRole('checkbox', { name: 'DIP bit 8' }).check();
    await page.getByRole('checkbox', { name: 'DIP bit 4' }).check();
    const mystery = page.getByRole('button', { name: 'Mystery', exact: true });
    await mystery.click();
    await expect(screen.getByRole('heading', { name: 'Logic analyser' })).toBeVisible();
    await mystery.click();
    await screen.getByRole('button', { name: 'Refresh trace' }).click();
    await expect(screen.locator('[data-trace="irq"]')).toHaveAttribute('d', /V/);
    if (width > 959) expect((await screen.boundingBox())!.height).toBeCloseTo(portfolioHeight, 0);
    await page.screenshot({ path: info.outputPath('analyser.png'), fullPage: true });
    await expect(page.locator('[data-connection][data-connected="true"]')).toHaveCount(11);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(errors).toEqual([]);
  });
}

test.describe('workspace dialogs on touch', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test('a backdrop tap closes either panel and restores focus', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Manual Connect', exact: false }).tap();
    for (const name of ['Field Manual', 'Workspace settings']) {
      const trigger = page.getByRole('button', { name, exact: true });
      await trigger.tap();
      const dialog = page.getByRole('dialog', { name });
      await expect(dialog).toBeVisible();
      await page.touchscreen.tap(2, 2);
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    }
  });
});
