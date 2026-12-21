import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const monitor = (page: Page) => page.getByRole('region', { name: 'Serial monitor content' });
const mystery = (page: Page) => page.getByRole('button', { name: 'Mystery', exact: true });

async function start(page: Page) {
  await page.goto('/');
  await page.getByRole('dialog').getByRole('button', { name: 'Quick Connect', exact: false }).click();
  await expect(monitor(page).getByRole('heading', { name: /Ibrahim/ })).toBeVisible();
}

async function diagnostics(page: Page) {
  await page.getByRole('button', { name: 'Workspace settings' }).click();
  await page.getByRole('dialog', { name: 'Workspace settings' }).getByRole('button', { name: 'Diagnostics' }).click();
  await expect(monitor(page).getByRole('heading', { name: 'System diagnostics' })).toBeVisible();
}

async function dip(page: Page, value: number) {
  for (const bit of [8, 4, 2, 1]) await page.getByRole('checkbox', { name: `DIP bit ${bit}` }).setChecked(Boolean(bit & value));
}

async function activate(page: Page, value: number) {
  await dip(page, value);
  await mystery(page).click();
}

test('read-only output keeps the DIP readout independent of all five modules and elapsed time', async ({ page }) => {
  await start(page);
  await expect(monitor(page).getByRole('textbox')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^(Send|Log)$/ })).toHaveCount(0);
  const display = page.locator('[data-display]');
  for (let value = 0; value < 16; value++) {
    await dip(page, value);
    await expect(display).toHaveAttribute('data-display', String(value).padStart(2, '0'));
    await expect(monitor(page).getByRole('heading', { name: /Ibrahim/ })).toBeVisible();
  }
  await activate(page, 3);
  await expect(monitor(page)).toContainText('There are 10 types of people');
  for (const section of ['Experience', 'Projects', 'Open Source Contributions', 'Resume', 'About']) {
    await page.getByRole('radio', { name: section, exact: true }).click();
    await expect(page.getByRole('radio', { name: section, exact: true })).toBeChecked();
    await expect(display).toHaveAttribute('data-display', '03');
  }
  await page.getByRole('button', { name: 'Disconnect Heartbeat wire' }).click();
  await expect(monitor(page)).toContainText('Heartbeat wire disconnected');
  await expect(monitor(page)).not.toContainText('Heartbeat wire disconnected', { timeout: 5000 });
  await expect(display).toHaveAttribute('data-display', '03');
});

test('cancelled connector drags and mystery presses do not issue hardware actions', async ({ page }) => {
  await start(page);
  const plug = page.getByRole('button', { name: 'Disconnect Heartbeat wire', exact: true });
  const button = mystery(page);
  for (const control of [plug, button]) {
    await control.scrollIntoViewIfNeeded();
    const rect = (await control.boundingBox())!;
    const x = rect.x + rect.width / 2;
    const y = rect.y + rect.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 24, y, { steps: 4 });
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await page.mouse.up();
  }
  await expect(plug).toBeVisible();
  await diagnostics(page);
  await expect(monitor(page).locator('dt:has-text("Accepted mystery interrupts") + dd')).toHaveText('0');
});

test('phone text enlargement keeps recovery and the monitor usable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Connect USB', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Workspace settings', exact: true }).click();
  await page.getByRole('dialog', { name: 'Workspace settings' }).getByRole('button', { name: 'View portfolio' }).click();
  await expect(monitor(page).getByRole('heading', { name: /Ibrahim/ })).toBeVisible();
  const dimensions = await monitor(page).evaluate(element => {
    const box = element.getBoundingClientRect();
    return { width: box.width, left: box.left, right: box.right, pageWidth: document.documentElement.scrollWidth };
  });
  expect(dimensions.width).toBeGreaterThan(48);
  expect(dimensions.left).toBeGreaterThanOrEqual(0);
  expect(dimensions.right).toBeLessThanOrEqual(320);
  expect(dimensions.pageWidth).toBeLessThanOrEqual(320);
});

test('capture shows actual channel activity, freezes, and resumes from a fresh window', async ({ page }, info) => {
  await start(page);
  await page.getByRole('radio', { name: 'Projects' }).click();
  await mystery(page).click();
  await activate(page, 12);
  const expanded = monitor(page);
  const trace = (channel: string) => expanded.locator(`[data-trace="${channel}"]`);
  for (const channel of ['gpio', 'heartbeat', 'tx', 'irq']) await expect(trace(channel)).toHaveAttribute('d', /V/);
  const wirePath = page.locator('[data-wire-path="monitor"] path').first();
  const geometry = await wirePath.getAttribute('d');
  const initialTrace = await trace('heartbeat').getAttribute('d');
  await expect(trace('heartbeat')).not.toHaveAttribute('d', initialTrace!);
  await expect(wirePath).toHaveAttribute('d', geometry!);
  await expect(page.locator('[data-heartbeat="true"]')).toBeVisible();
  await expect(page.locator('[data-heartbeat="false"]')).toBeVisible();
  await expanded.getByRole('button', { name: 'Pause capture' }).click();
  await expect(expanded.getByText('Capture PAUSED.', { exact: false })).toBeVisible();
  await expanded.evaluate(element => { element.scrollTop = 0; });
  await page.screenshot({ path: info.outputPath('expanded-capture.png'), fullPage: true });
  const frozen = await trace('heartbeat').getAttribute('d');
  await expect(trace('heartbeat')).toHaveAttribute('d', frozen!);
  await page.getByRole('button', { name: 'Disconnect Monitor wire', exact: true }).click();
  await expect(expanded).toContainText('NO SIGNAL');
  await page.getByRole('button', { name: 'Connect Monitor wire', exact: true }).click();
  await expect(trace('heartbeat')).toHaveAttribute('d', frozen!);
  await expanded.getByRole('button', { name: 'Run capture' }).click();
  await expect(expanded).toContainText('Rolling 10-second window');
  await expect(trace('gpio')).toHaveAttribute('d', /^[^V]+$/);
  await page.getByRole('button', { name: 'Disconnect Monitor wire', exact: true }).click();
  await expect(expanded).toContainText('NO SIGNAL');
  await expect(page.locator('[data-heartbeat="false"]')).toBeVisible();
  await page.getByRole('button', { name: 'Connect Monitor wire', exact: true }).click();
  await expect(trace('heartbeat')).toBeVisible();
});

test('analyser batches redraws and stops while the document is hidden', async ({ page }) => {
  await start(page);
  await activate(page, 12);
  const trace = monitor(page).locator('[data-trace="heartbeat"]');
  const samples = await trace.evaluate(async node => {
    let count = 0;
    const observer = new MutationObserver(records => { count += records.length; });
    const wait = (ms: number) => new Promise(resolve => window.setTimeout(resolve, ms));
    observer.observe(node, { attributes: true, attributeFilter: ['d'] });
    try {
      await wait(1050);
      const visible = count;
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
      // A snapshot queued while visible can still commit at the visibility boundary.
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const atHide = count;
      await wait(750);
      return { visible, hidden: count - atHide };
    } finally {
      observer.disconnect();
      Reflect.deleteProperty(document, 'hidden');
      document.dispatchEvent(new Event('visibilitychange'));
    }
  });
  expect(samples.visible).toBeGreaterThan(1);
  expect(samples.visible).toBeLessThanOrEqual(8);
  expect(samples.hidden).toBe(0);
});

test('a held Mystery plus Reset consumes the press and leaves wiring intact', async ({ page }) => {
  await start(page);
  const button = mystery(page);
  const bounds = (await button.boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.down();
  const reset = page.getByRole('button', { name: 'Reset board' });
  // A second pointer's Reset event while the mouse pointer remains held.
  await reset.dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 42 });
  await reset.evaluate((element: HTMLButtonElement) => element.click());
  await page.mouse.up();
  await expect(monitor(page).getByRole('heading', { name: 'BOOTLOADER MODE' })).toBeVisible();
  await expect(page.locator('[data-connection][data-connected="true"]')).toHaveCount(11);
  await monitor(page).getByRole('button', { name: 'Reboot firmware' }).click();
  await expect(monitor(page).getByRole('heading', { name: /Ibrahim/ })).toBeVisible();
  await diagnostics(page);
  await expect(monitor(page).locator('dt:has-text("Accepted mystery interrupts") + dd')).toHaveText('0');
});

test('binary joke lasts ten seconds, restarts, and cancels on navigation, reset and power loss', async ({ page }) => {
  await start(page);
  await page.clock.install();
  const screen = monitor(page);
  const joke = screen.getByText('There are 10 types of people', { exact: false });
  const projects = page.getByRole('radio', { name: 'Projects' });
  await projects.click();
  await activate(page, 3);
  await expect(joke).toBeVisible();
  await page.clock.fastForward(8000);
  await expect(joke).toBeVisible();
  await mystery(page).click();
  await page.clock.fastForward(8000);
  await expect(joke).toBeVisible();
  await page.clock.fastForward(2100);
  await expect(joke).toHaveCount(0);
  await expect(projects).toBeChecked();
  await expect(screen.getByRole('heading', { name: 'Projects' })).toBeVisible();

  await mystery(page).click();
  await screen.getByRole('button', { name: 'Dismiss' }).click();
  await expect(joke).toHaveCount(0);
  await expect(projects).toBeChecked();
  await expect(screen.getByRole('heading', { name: 'Projects' })).toBeVisible();
  await mystery(page).click();
  await projects.click();
  await expect(joke).toHaveCount(0);
  await mystery(page).click();
  await page.getByRole('radio', { name: 'Experience' }).click();
  await expect(joke).toHaveCount(0);
  await expect(screen.getByRole('heading', { name: 'Experience', exact: true })).toBeVisible();
  await mystery(page).click();
  await page.getByRole('button', { name: 'Disconnect Monitor wire' }).click();
  await page.getByRole('button', { name: 'Connect Monitor wire' }).click();
  await expect(joke).toHaveCount(0);
  await mystery(page).click();
  await page.getByRole('button', { name: 'Reset board' }).click();
  await expect(joke).toHaveCount(0);
  await expect(screen.getByRole('heading', { name: /Ibrahim/ })).toBeVisible();
  await mystery(page).click();
  await page.getByRole('button', { name: 'Disconnect USB' }).click();
  await expect(joke).toHaveCount(0);
  await expect(screen).toContainText('NO POWER');
});

test('bootloader works through sequential and untimed alternatives', async ({ page }) => {
  await start(page);
  await dip(page, 3);
  const button = mystery(page);
  const bounds = (await button.boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(3050);
  await page.mouse.up();
  const screen = monitor(page);
  await expect(screen).toContainText('Press RESET within 5 s');
  await expect(screen).not.toContainText('There are 10 types');
  const reset = page.getByRole('button', { name: 'Reset board' });
  await reset.click();
  await expect(screen.getByRole('heading', { name: 'BOOTLOADER MODE' })).toBeVisible();
  await expect(page.locator('[data-display]')).toHaveAttribute('data-display', 'bL');
  await reset.click();
  await expect(screen.getByRole('heading', { name: /Ibrahim/ })).toBeVisible();
  await expect(page.locator('[data-display]')).toHaveAttribute('data-display', '03');
  await diagnostics(page);
  await screen.getByRole('button', { name: 'Arm alternate boot' }).click();
  await reset.focus();
  await page.keyboard.press('Enter');
  await expect(screen.getByRole('heading', { name: 'BOOTLOADER MODE' })).toBeVisible();
  await page.getByRole('button', { name: 'Workspace settings' }).click();
  await page.getByRole('button', { name: 'Restore connections' }).click();
  await expect(screen.getByRole('heading', { name: /Ibrahim/ })).toBeVisible();
  await expect(page.locator('[data-display]')).toHaveAttribute('data-display', '00');
});
