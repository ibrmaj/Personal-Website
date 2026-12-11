import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('keyboard, deep links, rapid selection, and browser history stay synchronized', async ({ page }) => {
  await page.goto('/');
  const about = page.getByRole('radio', { name: 'About' });
  const experience = page.getByRole('radio', { name: 'Experience' });
  const projects = page.getByRole('radio', { name: 'Projects' });
  await expect(about).toBeChecked();
  await about.focus();
  await page.keyboard.press('ArrowRight');
  await expect(experience).toBeChecked();
  await expect(page.getByRole('heading', { name: 'Experience', exact: true })).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowLeft');
  await expect(projects).toBeChecked();
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
  const historyLength = await page.evaluate(() => history.length);
  await projects.click();
  expect(await page.evaluate(() => history.length)).toBe(historyLength);
  await page.goBack();
  await expect(page.getByRole('radio', { name: 'Hobbies' })).toBeChecked();
  await page.goForward();
  await expect(projects).toBeChecked();
  await page.goto('/#experience');
  await expect(experience).toBeChecked();
});

test('Resume selection opens the PDF only through its link', async ({ page, context, request }) => {
  await page.goto('/');
  await page.getByRole('radio', { name: 'Resume' }).click();
  const link = page.getByRole('link', { name: 'View resume' });
  await expect(link).toHaveAttribute('target', '_blank');
  expect(context.pages()).toHaveLength(1);
  const [popup] = await Promise.all([context.waitForEvent('page'), link.click()]);
  await expect.poll(() => popup.url()).toMatch(/\/resume\.pdf$/);
  const pdf = await request.get('/resume.pdf');
  expect(pdf.ok()).toBe(true);
  expect(pdf.headers()['content-type']).toContain('application/pdf');
  expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-');
});

test('peripherals work independently and reset keeps local preferences', async ({ page }) => {
  await page.goto('/#experience');
  const heartbeat = page.getByRole('button', { name: 'Heartbeat' });
  const brightness = page.getByRole('slider', { name: 'Monitor brightness' });
  const buzzer = page.getByRole('button', { name: 'Buzzer' });
  await expect(buzzer).toHaveAttribute('aria-pressed', 'false');
  await buzzer.click();
  await expect(buzzer).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Mystery' }).click();
  await expect(page.getByText('The mystery button is working.')).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Experience' })).toBeChecked();
  await heartbeat.click();
  await brightness.focus();
  await page.keyboard.press('End');
  await expect(brightness).toHaveValue('100');
  await page.getByRole('button', { name: 'Reset board' }).click();
  await expect(page.getByRole('radio', { name: 'About' })).toBeChecked();
  await expect(page.getByText('The mystery button is working.')).toHaveCount(0);
  await expect(brightness).toHaveValue('100');
  await expect(heartbeat).toHaveAttribute('aria-pressed', 'false');
  await expect(buzzer).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(brightness).toHaveValue('100');
  await expect(heartbeat).toHaveAttribute('aria-pressed', 'false');
  await expect(buzzer).toHaveAttribute('aria-pressed', 'false');
});

test('responsive layouts keep wires aligned and reduced motion suppresses feedback', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const sizes = [[320, 800], [375, 812], [390, 844], [768, 550], [1024, 600], [1440, 900], [1920, 1080]];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate(() => {
      const wire = document.querySelector<SVGPathElement>('main svg > g:nth-child(5) > path');
      const anchor = document.querySelector('[data-anchor="switch-about"]');
      const matrix = wire?.getScreenCTM();
      if (!wire || !anchor || !matrix) return Number.POSITIVE_INFINITY;
      const end = wire.getPointAtLength(wire.getTotalLength()).matrixTransform(matrix);
      const rect = anchor.getBoundingClientRect();
      return Math.hypot(end.x - rect.left - rect.width / 2, end.y - rect.top - rect.height / 2);
    })).toBeLessThan(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width >= 760) {
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height);
    }
    if (width === 390 || width === 1440) {
      await page.screenshot({ path: info.outputPath(`viewport-${width}.png`), fullPage: true });
    }
  }
  await page.getByRole('radio', { name: 'Projects' }).click();
  await expect(page.locator('g[transform^="rotate(-78.58"]')).toHaveCSS('transition-duration', '0s');
  await expect(page.getByText('[ BOOT ] ibrahim_fw v1.0.0')).toHaveCount(0);
});

test('the monitor and controls pass automated accessibility checks', async ({ page }) => {
  await page.goto('/#projects');
  const brightness = page.getByRole('slider', { name: 'Monitor brightness' });
  for (const key of ['Home', 'End']) {
    await brightness.focus();
    await page.keyboard.press(key);
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(result.violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(node => node.target) }))).toEqual([]);
  }
});

test('long modules scroll inside the desktop monitor and selection resets the scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.goto('/#experience');
  const screen = page.getByRole('region', { name: 'Serial monitor content' });
  expect(await screen.evaluate(element => {
    element.scrollTop = element.scrollHeight;
    return element.scrollTop;
  })).toBeGreaterThan(0);
  await page.getByRole('radio', { name: 'Projects' }).click();
  await expect.poll(() => screen.evaluate(element => element.scrollTop)).toBe(0);
});

test.describe('touch navigation', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('tapping a switch brings its module into view', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('radio', { name: 'Resume' }).tap();
    await expect(page.getByRole('radio', { name: 'Resume' })).toBeChecked();
    await expect(page.getByRole('heading', { name: 'Resume', exact: true })).toBeInViewport();
  });
});
