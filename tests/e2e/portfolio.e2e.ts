import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const start = (page: Page) => page.getByRole('dialog', { name: "Interactive Portfolio" });
const ready = (page: Page) => page.getByRole('region', { name: 'Serial monitor content' });
const connector = (page: Page, id: string) => page.locator(`[data-connection="${id}"]`);
const toggle = (page: Page, id: string) => connector(page, id).getByRole('button').click();

async function quick(page: Page, hash = '') {
  await page.goto('/' + hash);
  await start(page).getByRole('button', { name: 'Quick Connect', exact: false }).click();
  await expect(start(page)).toHaveCount(0);
  await expect(ready(page).getByRole('heading', { level: 1 })).toBeVisible();
}

test('fresh workspace is disconnected, Quick Connect powers last and honors the section hash', async ({ page }) => {
  await page.goto('/#projects');
  await expect(start(page)).toBeVisible();
  await expect(start(page).getByRole('button', { name: 'Quick Connect', exact: false })).toBeFocused();
  await expect(page.locator('[data-connection][data-connected="false"]')).toHaveCount(11);
  await expect(page.locator('[data-display]')).toHaveAttribute('data-display', '');
  await expect(page.getByText('NO POWER', { exact: false })).toBeVisible();
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      if (document.querySelector('[data-connection]:not([data-connection="usb"])[data-connected="true"]') &&
          document.querySelector('[data-connection="usb"][data-connected="false"]')) {
        document.documentElement.dataset.leadsBeforeUsb = 'true';
        observer.disconnect();
      }
    });
    observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-connected'] });
  });
  await start(page).getByRole('button', { name: 'Quick Connect', exact: false }).click();
  await expect(ready(page).getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-leads-before-usb', 'true');
  await expect(page.locator('[data-connection][data-connected="true"]')).toHaveCount(11);
  await expect(page.locator('[data-display]')).toHaveAttribute('data-display', '00');
  await ready(page).getByRole('heading', { name: 'Projects', exact: true }).focus();
  await page.getByRole('radio', { name: 'Projects' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Open Source Contributions' })).toBeChecked();
  await page.goBack();
  await expect(page.getByRole('radio', { name: 'Projects' })).toBeChecked();
});

test('legacy Hobbies URLs open Contributions and keep the fourth lever connected', async ({ page }) => {
  await quick(page, '#hobbies');
  await expect(page).toHaveURL(/#contributions$/);
  await expect(ready(page).getByRole('heading', { name: 'Open Source Contributions' })).toBeVisible();
  const lever = page.getByRole('radio', { name: 'Open Source Contributions' });
  await expect(lever).toBeChecked();
  await expect(lever.locator('..').locator('svg text')).toHaveText('CONTRIBUTIONS');
  await expect(connector(page, 'contributions')).toHaveAttribute('data-connected', 'true');
  await page.getByRole('radio', { name: 'Projects' }).click();
  await page.goBack();
  await expect(lever).toBeChecked();
});

test('manual connection supports keyboard, valid drag, invalid drop, partial restore and monitor recovery', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Escape');
  await expect(start(page)).toHaveCount(0);
  const usbButton = connector(page, 'usb').getByRole('button');
  await expect(usbButton).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('NO SIGNAL', { exact: false })).toBeVisible();
  const monitor = connector(page, 'monitor');
  const drag = async (valid: boolean) => {
    const from = (await monitor.getByRole('button').boundingBox())!;
    const goal = (await monitor.locator('span').boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(goal.x + (valid ? goal.width / 2 : 85), goal.y + goal.height / 2, { steps: 6 });
    await page.mouse.up();
  };
  await drag(false);
  await expect(monitor).toHaveAttribute('data-connected', 'false');
  await expect(page.getByText('The monitor wire needs clear space', { exact: false })).toBeVisible();
  await drag(true);
  await expect(monitor).toHaveAttribute('data-connected', 'true');
  await expect(ready(page).getByRole('heading', { level: 1 })).toBeVisible();
  await page.reload();
  await expect(start(page)).toHaveCount(0);
  await expect(ready(page).getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('[data-connection][data-connected="true"]')).toHaveCount(2);
  await toggle(page, 'monitor');
  await expect(page.getByText('NO SIGNAL', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Workspace settings', exact: true }).click();
  await page.getByRole('dialog', { name: 'Workspace settings' }).getByRole('button', { name: 'Restore connections', exact: true }).click();
  await expect(ready(page).getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('[data-connection][data-connected="true"]')).toHaveCount(11);
});

test('mouse drags unplug and reseat every detachable lead, including USB', async ({ page }) => {
  await quick(page);
  for (const id of ['heartbeat', 'mystery', 'dip', 'sevenSegment', 'about', 'experience', 'projects', 'contributions', 'resume', 'monitor', 'usb']) {
    const endpoint = connector(page, id);
    const plug = endpoint.getByRole('button');
    await plug.scrollIntoViewIfNeeded();
    const bounds = (await plug.boundingBox())!;
    const x = bounds.x + bounds.width / 2;
    const y = bounds.y + bounds.height / 2;
    const away = x + (x > 1000 ? -60 : 60);

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(away, y, { steps: 4 });
    await expect.poll(async () => (await plug.boundingBox())!.x).toBeCloseTo(away - bounds.width / 2, 0);
    await expect(endpoint).toHaveAttribute('data-connected', 'true');
    await page.mouse.move(x, y, { steps: 4 });
    await page.mouse.up();
    await expect(endpoint).toHaveAttribute('data-connected', 'true');

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(away, y, { steps: 4 });
    await page.mouse.up();
    await expect(endpoint).toHaveAttribute('data-connected', 'false');

    const loose = (await plug.boundingBox())!;
    const landed = { x: loose.x + loose.width / 2, y: loose.y + loose.height / 2 };
    if (id !== 'usb') {
      const end = await page.locator(`[data-wire-path="${id}"] path`).first().evaluate((path: SVGPathElement) => {
        const length = ['heartbeat', 'mystery', 'dip', 'sevenSegment'].includes(path.parentElement!.dataset.wirePath!) ? 0 : path.getTotalLength();
        const point = path.getPointAtLength(length).matrixTransform(path.getScreenCTM()!);
        return { x: point.x, y: point.y };
      });
      expect(end.x).toBeCloseTo(landed.x, 0);
      expect(end.y).toBeCloseTo(landed.y, 0);
    }
    const socket = (await endpoint.locator('span').boundingBox())!;
    await page.mouse.move(loose.x + loose.width / 2, loose.y + loose.height / 2);
    await page.mouse.down();
    await page.mouse.move(socket.x + socket.width / 2, socket.y + socket.height / 2, { steps: 4 });
    await page.mouse.up();
    await expect(endpoint).toHaveAttribute('data-connected', 'true');
  }
  await expect(ready(page).getByRole('heading', { name: /Ibrahim/ })).toBeVisible();
});

test('loose plugs can be repositioned repeatedly and clear their position on reconnect', async ({ page }) => {
  await quick(page);
  const endpoint = connector(page, 'heartbeat');
  const plug = endpoint.getByRole('button');
  const seat = (await plug.boundingBox())!;
  const x = seat.x + seat.width / 2;
  const y = seat.y + seat.height / 2;
  let from = { x, y };
  for (const to of [{ x: 25, y: 80 }, { x: 25, y: 140 }, { x: 25, y: 200 }]) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 4 });
    await page.mouse.up();
    await expect(endpoint).toHaveAttribute('data-connected', 'false');
    await expect.poll(async () => {
      const box = (await plug.boundingBox())!;
      return Math.hypot(box.x + seat.width / 2 - to.x, box.y + seat.height / 2 - to.y);
    }).toBeLessThan(.5);
    from = to;
  }
  await plug.click();
  await expect(endpoint).toHaveAttribute('data-connected', 'true');
  await plug.click();
  await expect(endpoint).toHaveAttribute('data-connected', 'false');
  await expect.poll(async () => (await plug.boundingBox())!.x + seat.width / 2).toBeCloseTo(x + 24, 0);
});

test('unplugging peripherals changes their effective behavior without losing portfolio content', async ({ page }) => {
  await quick(page, '#projects');
  for (const id of ['about', 'experience', 'contributions', 'resume']) {
    await toggle(page, id);
    await expect(connector(page, id)).toHaveAttribute('data-connected', 'false');
    await expect(page.getByRole('radio', { name: id === 'contributions' ? 'Open Source Contributions' : id, exact: false })).toBeDisabled();
    await toggle(page, id);
  }
  await toggle(page, 'projects');
  await expect(page.getByRole('radio', { name: 'Projects' })).toBeChecked();
  await expect(ready(page).getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
  await expect(page.locator('[data-display]')).toHaveAttribute('data-display', '00');
  await toggle(page, 'projects');
  await toggle(page, 'contributions');
  await page.getByRole('radio', { name: 'Projects' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Resume' })).toBeChecked();
  await toggle(page, 'contributions');
  await toggle(page, 'heartbeat');
  await expect(page.getByRole('img', { name: 'Heartbeat LED off' })).toBeVisible();
  await toggle(page, 'heartbeat');
  await expect(page.locator('[data-heartbeat="true"]')).toBeVisible();
  await expect(page.locator('[data-heartbeat="false"]')).toBeVisible();
  await toggle(page, 'mystery');
  await expect(page.getByRole('button', { name: 'Mystery', exact: true })).toHaveAttribute('aria-disabled', 'true');
  await toggle(page, 'mystery');
  await page.getByRole('button', { name: 'Mystery', exact: true }).click();
  await expect(ready(page).getByText('No action for this configuration', { exact: false })).toBeVisible();
  await toggle(page, 'dip');
  await page.getByRole('checkbox', { name: 'DIP bit 8' }).check();
  await expect(page.locator('[data-display]')).toHaveAttribute('data-display', '--');
  await expect(page.getByRole('img', { name: 'Config value: DIP unavailable' }).locator('path[fill="#ec7978"]')).toHaveCount(2);
  await toggle(page, 'dip');
  await page.getByRole('checkbox', { name: 'DIP bit 1' }).check();
  await expect(page.locator('[data-display]')).toHaveAttribute('data-display', '09');
  await toggle(page, 'sevenSegment');
  await expect(page.locator('[data-display]')).toHaveAttribute('data-display', '');
  await toggle(page, 'usb');
  await expect(page.getByText('NO POWER', { exact: false })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'DIP bit 8' })).toBeChecked();
  await toggle(page, 'usb');
  await expect(page.getByRole('radio', { name: 'About' })).toBeChecked();
  await expect(connector(page, 'sevenSegment')).toHaveAttribute('data-connected', 'false');
});

test('workspace reset cancels assembly and direct portfolio and resume work', async ({ page, context, request }) => {
  await page.goto('/');
  await start(page).getByRole('button', { name: 'Quick Connect', exact: false }).click();
  await page.getByRole('button', { name: 'Workspace settings', exact: true }).click();
  await page.getByRole('dialog', { name: 'Workspace settings' }).getByRole('button', { name: 'Reset workspace', exact: true }).click();
  await expect(start(page)).toBeVisible();
  await expect(page.locator('[data-connection][data-connected="false"]')).toHaveCount(11);
  await start(page).getByRole('link', { name: 'View resume' }).getAttribute('href').then(href => expect(href).toBe('/resume.pdf'));
  await expect(start(page).getByRole('button', { name: 'View portfolio' })).toHaveCount(0);
  await expect(start(page)).toContainText("Choose how you'd like to explore.");
  await expect(start(page)).toContainText('Connect everything and explore.');
  await expect(start(page)).toContainText('Connect the wires yourself.');
  await expect(page.getByRole('img', { name: /Resume preview/ })).toHaveCount(0);
  await start(page).getByRole('button', { name: 'Quick Connect', exact: false }).click();
  await expect(ready(page).getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByRole('radio', { name: 'Resume' }).click();
  await expect(ready(page).getByRole('img', { name: /Resume preview/ })).toBeVisible();
  await expect(context.pages()).toHaveLength(1);
  const [popup] = await Promise.all([
    context.waitForEvent('page'), ready(page).getByRole('link', { name: 'Open PDF in new tab' }).click(),
  ]);
  await expect.poll(() => popup.url()).toMatch(/\/resume\.pdf$/);
  expect((await request.get('/resume.pdf')).headers()['content-type']).toContain('application/pdf');
});

test('resume preview fits, scrolls with the monitor, and links to the original PDF', async ({ page, context }, info) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await quick(page);
  await page.getByRole('radio', { name: 'Resume' }).click();
  const screen = ready(page);
  const image = screen.getByRole('img', { name: /Resume preview/ });
  await expect.poll(() => image.evaluate((node: HTMLImageElement) => node.naturalWidth)).toBe(1836);
  await expect(screen.locator('object, iframe, embed')).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('resume-preview.png') });
  const dimensions = await image.evaluate((node: HTMLImageElement) => {
    const styles = getComputedStyle(node);
    return { aspect: parseFloat(styles.width) / parseFloat(styles.height), sourceAspect: node.naturalWidth / node.naturalHeight };
  });
  expect(dimensions.aspect).toBeCloseTo(dimensions.sourceAspect, 2);
  const scroll = await screen.evaluate(element => {
    element.scrollTop = element.scrollHeight;
    return { top: element.scrollTop, pageHeight: document.documentElement.scrollHeight };
  });
  expect(scroll.top).toBeGreaterThan(0);
  expect(scroll.pageHeight).toBe(768);
  const previewLink = screen.getByRole('link', { name: /Resume preview/ });
  // Native PDF handlers can leave the automation page URL empty even after fetching the PDF.
  const [popup, pdf] = await Promise.all([
    context.waitForEvent('page'),
    context.waitForEvent('response', response => new URL(response.url()).pathname === '/resume.pdf'),
    previewLink.click(),
  ]);
  expect(pdf.ok()).toBe(true);
  expect(pdf.headers()['content-type']).toContain('application/pdf');
  await popup.close();

  await page.setViewportSize({ width: 320, height: 800 });
  await expect(image).toBeVisible();
  await expect(screen).toHaveCSS('overflow-y', 'visible');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await image.scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
});

test('desktop and narrow layouts show both assembly states', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const checkEndpoints = () => expect.poll(() => page.evaluate(() => {
    const wires = [...document.querySelectorAll<SVGGElement>('[data-wire-path]')];
    if (wires.length !== 10) return Infinity;
    return Math.max(...wires.map(wire => {
      const plug = document.querySelector(`[data-connection="${wire.dataset.wirePath}"] button`);
      const path = wire.querySelector('path');
      const transform = path?.getScreenCTM();
      if (!plug || !path || !transform) return Infinity;
      const bounds = plug.getBoundingClientRect();
      const distance = (length: number) => {
        const point = path.getPointAtLength(length).matrixTransform(transform);
        return Math.hypot(point.x - bounds.left - bounds.width / 2, point.y - bounds.top - bounds.height / 2);
      };
      return Math.min(distance(0), distance(path.getTotalLength()));
    }));
  })).toBeLessThan(1.5);
  for (const [width, height] of [[320, 800], [375, 812], [390, 844], [768, 550], [1024, 600], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(start(page)).toBeVisible();
    if ([390, 1440].includes(width)) await page.screenshot({ path: info.outputPath(`welcome-${width}.png`), fullPage: true });
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-wire-path]')).toHaveCount(10);
    await checkEndpoints();
    if ([390, 1440].includes(width)) await page.screenshot({ path: info.outputPath(`disconnected-${width}.png`), fullPage: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.getByRole('button', { name: 'Workspace settings', exact: true }).click();
    await page.getByRole('dialog', { name: 'Workspace settings' }).getByRole('button', { name: 'Quick Connect', exact: true }).click();
    await expect(ready(page).getByRole('heading', { level: 1 })).toBeVisible();
    await checkEndpoints();
    if ([390, 1440].includes(width)) await page.screenshot({ path: info.outputPath(`connected-${width}.png`), fullPage: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width >= 1024) expect((await ready(page).boundingBox())!.height).toBeGreaterThan(300);
    await page.getByRole('button', { name: 'Workspace settings', exact: true }).click();
    await page.getByRole('dialog', { name: 'Workspace settings' }).getByRole('button', { name: 'Reset workspace', exact: true }).click();
    await expect(start(page)).toBeVisible();
  }
});

test('welcome and connected workspace pass automated accessibility checks', async ({ page }) => {
  await page.goto('/');
  for (const connected of [false, true]) {
    if (connected) {
      await start(page).getByRole('button', { name: 'Quick Connect', exact: false }).click();
      await expect(ready(page).getByRole('heading', { level: 1 })).toBeVisible();
    }
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(result.violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(node => node.target) }))).toEqual([]);
  }
});

test('connector hitboxes stay separate from component controls at desktop and phone widths', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.keyboard.press('Escape');

  async function checkHitboxes() {
    return page.evaluate(() => {
      const plugs = [...document.querySelectorAll('[data-connection] button')];
      const controls = [...document.querySelectorAll('input[type="radio"], input[type="checkbox"], button[aria-label="Mystery"], button[aria-label="Reset board"]')];
      return plugs.flatMap(plug => {
        const a = plug.getBoundingClientRect();
        return controls.filter(control => {
          const b = control.getBoundingClientRect();
          return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
        }).map(control => [plug.getAttribute('aria-label'), control.getAttribute('aria-label')]);
      });
    });
  }

  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(checkHitboxes).toEqual([]);
  }
  await page.getByRole('button', { name: 'Workspace settings', exact: true }).click();
  await page.getByRole('dialog', { name: 'Workspace settings' }).getByRole('button', { name: 'Quick Connect', exact: true }).click();
  await expect(ready(page).getByRole('heading', { level: 1 })).toBeVisible();
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(checkHitboxes).toEqual([]);
  }
  await expect(page.locator('[data-wire-path="mystery"] path').first()).toHaveCSS('pointer-events', 'none');
});

test('operating hardware near its connectors preserves all wire connections', async ({ page }) => {
  await quick(page);
  const mystery = page.getByRole('button', { name: 'Mystery', exact: true });
  await mystery.scrollIntoViewIfNeeded();
  const box = (await mystery.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height - 5;
  for (let index = 0; index < 5; index++) await page.mouse.click(x, y);
  await expect(ready(page)).toContainText('No action for this configuration');
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.waitForTimeout(3100);
  await page.mouse.up();
  await expect(ready(page)).toContainText('Press RESET within 5 s');
  for (const bit of [8, 4, 2, 1]) await page.getByRole('checkbox', { name: `DIP bit ${bit}` }).check();
  const lever = page.getByRole('radio', { name: 'Experience' });
  await lever.scrollIntoViewIfNeeded();
  const leverBox = (await lever.boundingBox())!;
  await page.mouse.click(leverBox.x + 20, leverBox.y + 8);
  await expect(lever).toBeChecked();
  await page.getByRole('button', { name: 'Reset board' }).click();
  await expect(ready(page).getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'About' })).toBeChecked();
  await expect(page.locator('[data-connection][data-connected="true"]')).toHaveCount(11);
});

test.describe('phone assembly', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test('touch connects a loose plug and selects a connected switch', async ({ page }) => {
    await page.goto('/');
    await start(page).getByRole('button', { name: 'Manual Connect', exact: false }).tap();
    await connector(page, 'usb').getByRole('button').tap();
    await connector(page, 'monitor').getByRole('button').tap();
    await connector(page, 'resume').getByRole('button').tap();
    await expect(ready(page).getByRole('heading', { level: 1 })).toBeVisible();
    await page.getByRole('radio', { name: 'Resume' }).tap();
    await expect(ready(page).getByRole('heading', { name: 'Resume', exact: true })).toBeInViewport();
  });

  test('touch drags disconnect and reconnect a jumper and USB', async ({ page, context }) => {
    await quick(page);
    const client = await context.newCDPSession(page);
    const heartbeat = connector(page, 'heartbeat').getByRole('button');
    const original = (await heartbeat.boundingBox())!;
    const point = { x: original.x + original.width / 2, y: original.y + original.height / 2 };
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...point, x: point.x + 9 }] });
    expect((await heartbeat.boundingBox())!.x).toBe(original.x);
    await client.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    await expect(connector(page, 'heartbeat')).toHaveAttribute('data-connected', 'true');

    for (const id of ['heartbeat', 'usb']) {
      const endpoint = connector(page, id);
      const plug = endpoint.getByRole('button');
      await plug.scrollIntoViewIfNeeded();
      async function drag(toX: number, toY: number) {
        const bounds = (await plug.boundingBox())!;
        const x = Math.max(1, bounds.x + bounds.width / 2);
        const y = bounds.y + bounds.height / 2;
        await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: toX, y: toY }] });
        await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      }
      const socket = (await endpoint.locator('span').boundingBox())!;
      const x = socket.x + socket.width / 2;
      const y = socket.y + socket.height / 2;
      await drag(x + 60, y);
      await expect(endpoint).toHaveAttribute('data-connected', 'false');
      await expect(plug).toBeVisible();
      await drag(x, y);
      await expect(endpoint).toHaveAttribute('data-connected', 'true');
    }
    await client.detach();
  });

  test('touch operates the mystery button and DIP without unplugging either lead', async ({ page }) => {
    await quick(page);
    await page.getByRole('button', { name: 'Mystery', exact: true }).tap();
    await expect(ready(page).getByText('No action for this configuration', { exact: false })).toBeVisible();
    await page.getByRole('checkbox', { name: 'DIP bit 1' }).tap();
    await expect(page.getByRole('checkbox', { name: 'DIP bit 1' })).toBeChecked();
    await expect(connector(page, 'mystery')).toHaveAttribute('data-connected', 'true');
    await expect(connector(page, 'dip')).toHaveAttribute('data-connected', 'true');
  });
});

test('final content scrolls inside the desktop monitor and reflows on mobile', async ({ page }, info) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await quick(page);
  const monitor = ready(page);
  await expect(monitor.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('target', '_blank');
  await page.getByRole('radio', { name: 'Experience' }).click();
  await page.screenshot({ path: info.outputPath('experience.png') });
  const desktop = await monitor.evaluate(element => {
    element.scrollTop = element.scrollHeight;
    return { scrollTop: element.scrollTop, pageHeight: document.documentElement.scrollHeight };
  });
  expect(desktop.scrollTop).toBeGreaterThan(0);
  expect(desktop.pageHeight).toBeLessThanOrEqual(768);
  await expect(monitor.getByRole('heading', { name: 'Topline Sports and Events' })).toBeInViewport();

  await page.getByRole('radio', { name: 'Projects' }).click();
  await page.screenshot({ path: info.outputPath('projects.png') });
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(monitor.getByRole('heading', { name: 'Wordle+' })).toBeVisible();
  await expect(monitor.getByRole('link', { name: 'GitHub' }).last()).toHaveAttribute('target', '_blank');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('radio', { name: 'Open Source Contributions' }).click();
  await expect(monitor.getByText('Coming soon.', { exact: true })).toBeVisible();
});

test.describe('mobile tap targets', () => {
  test.use({ hasTouch: true, isMobile: true });
  test('pointer release alone leaves the switch under the finger until native activation', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 740 });
    await quick(page);
    const projects = page.getByRole('radio', { name: 'Projects' });
    await projects.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => scrollY);
    await projects.dispatchEvent('pointerup', { pointerType: 'touch', isPrimary: true, bubbles: true });
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    expect(await page.evaluate(() => scrollY)).toBe(before);
    await expect(projects).not.toBeChecked();
    await projects.tap();
    await expect(projects).toBeChecked();
    await expect(ready(page).getByRole('heading', { name: 'Projects' })).toBeInViewport();
  });

  test('touch activates reset and workspace dialogs without changing any connection', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 740 });
    await quick(page, '#projects');
    await page.getByRole('button', { name: 'Reset board' }).tap();
    await expect(page.getByRole('radio', { name: 'About' })).toBeChecked();
    await expect(ready(page).getByRole('heading', { name: /Ibrahim/ })).toBeVisible();
    for (const name of ['Field Manual', 'Workspace settings']) {
      const trigger = page.getByRole('button', { name, exact: true });
      await trigger.tap();
      const panel = page.getByRole('dialog', { name });
      await expect(panel).toBeVisible();
      await panel.getByRole('button', { name: 'Close' }).tap();
      await expect(panel).toBeHidden();
    }
    await expect(page.locator('[data-connection][data-connected="true"]')).toHaveCount(11);
  });

  test('a plug dropped over a switch moves clear and cannot steal its tap', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 740 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await quick(page);
    const projects = page.getByRole('radio', { name: 'Projects' });
    await projects.scrollIntoViewIfNeeded();
    const endpoint = connector(page, 'projects');
    const plug = (await endpoint.getByRole('button').boundingBox())!;
    const target = (await projects.boundingBox())!;
    await page.mouse.move(plug.x + plug.width / 2, plug.y + plug.height / 2);
    await page.mouse.down();
    await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 5 });
    await page.mouse.up();
    await expect(endpoint).toHaveAttribute('data-connected', 'false');
    // Reconnect the relocated plug by keyboard.
    await endpoint.getByRole('button').focus();
    await page.keyboard.press('Enter');
    await expect(endpoint).toHaveAttribute('data-connected', 'true');
    const experience = page.getByRole('radio', { name: 'Experience' });
    await experience.scrollIntoViewIfNeeded();
    const seat = (await endpoint.getByRole('button').boundingBox())!;
    const other = (await experience.boundingBox())!;
    await page.mouse.move(seat.x + seat.width / 2, seat.y + seat.height / 2);
    await page.mouse.down();
    await page.mouse.move(other.x + other.width / 2, other.y + other.height / 2, { steps: 5 });
    await expect(endpoint.getByRole('button')).toHaveAttribute('data-invalid-drop', 'true');
    await page.mouse.up();
    const landed = (await endpoint.getByRole('button').boundingBox())!;
    expect(landed.x + landed.width <= other.x || landed.x >= other.x + other.width ||
      landed.y + landed.height <= other.y || landed.y >= other.y + other.height).toBe(true);
    await experience.tap();
    await expect(experience).toBeChecked();
    await expect(endpoint).toHaveAttribute('data-connected', 'false');
    await expect(connector(page, 'experience')).toHaveAttribute('data-connected', 'true');
  });

  for (const width of [320, 390, 430]) {
    test(`housing, lever and label respond to touch at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 740 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await quick(page);
      const radios = page.getByRole('radio');
      for (const fraction of [.29, .57, .83]) {
        for (let index = 1; index <= 5; index++) {
          const radio = radios.nth(index % 5);
          await radio.scrollIntoViewIfNeeded();
          const bounds = (await radio.boundingBox())!;
          expect(bounds.width).toBeGreaterThanOrEqual(44);
          expect(bounds.height).toBeGreaterThanOrEqual(44);
          await radio.tap({ position: { x: Math.round(bounds.width * (fraction === .57 ? .36 : .5)), y: Math.round(bounds.height * fraction) } });
          await expect(radio).toBeChecked();
          await expect(page.getByRole('radio', { checked: true })).toHaveCount(1);
          await expect(page.locator('[data-connection][data-connected="true"]')).toHaveCount(11);
        }
      }
      await page.getByRole('button', { name: 'Workspace settings' }).tap();
      await page.getByRole('button', { name: 'Diagnostics' }).tap();
      await expect(ready(page).locator('dt:has-text("Accepted navigation events") + dd')).toHaveText('15');
    });
  }
});
