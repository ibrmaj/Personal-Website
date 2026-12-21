import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

function endpoint(page: Page, id: string) {
  return page.locator(`[data-connection="${id}"]`);
}

async function drag(page: Page, plug: Locator, destination: () => Promise<{ x: number; y: number }>) {
  await plug.scrollIntoViewIfNeeded();
  const from = (await plug.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  const { x, y } = await destination();
  await page.mouse.move(x, y);
  await page.mouse.up();
}

async function assertAccessible(page: Page) {
  await expect.poll(() => page.evaluate(() => {
    const workspace = document.querySelector('main')!.getBoundingClientRect();
    const obstacles = [...document.querySelectorAll('[data-wire-obstacle]')];
    const plugs = [...document.querySelectorAll('[data-connection] button')];
    return plugs.filter(plug => plug.parentElement?.dataset.connected === 'false').flatMap(plug => {
      const rect = plug.getBoundingClientRect();
      const outside = rect.left < workspace.left - .1 || rect.right > workspace.right + .1 ||
        rect.top < workspace.top - .1 || rect.bottom > workspace.bottom + .1;
      const overlap = [...obstacles, ...plugs].some(other => {
        if (other === plug) return false;
        const box = other.getBoundingClientRect();
        return Math.min(rect.right, box.right) - Math.max(rect.left, box.left) > .1 &&
          Math.min(rect.bottom, box.bottom) - Math.max(rect.top, box.top) > .1;
      });
      return outside || overlap ? [plug.getAttribute('aria-label')] : [];
    });
  })).toEqual([]);
}

for (const mobile of [false, true]) {
  test.describe(mobile ? 'mobile placement' : 'desktop placement', () => {
    test.use({ hasTouch: mobile, isMobile: mobile });
    test('every detachable plug stays accessible after drops over hardware, near edges and after resize', async ({ page }) => {
      test.setTimeout(150_000);
      await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      await page.getByRole('button', { name: 'Quick Connect', exact: false }).click();
      await expect(page.locator('[data-connection][data-connected="true"]')).toHaveCount(11);

      const obstacles = page.locator('[data-wire-obstacle]');
      const count = await obstacles.count();
      const ids = await page.locator('[data-connection]').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-connection')!));
      for (const id of ids) {
        const target = endpoint(page, id);
        const plug = target.getByRole('button');
        for (let index = 0; index < count; index++) {
          await drag(page, plug, async () => {
            const obstacle = obstacles.nth(index);
            await obstacle.scrollIntoViewIfNeeded();
            const rect = (await obstacle.boundingBox())!;
            return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
          });
          await expect(target).toHaveAttribute('data-connected', 'false');
          await assertAccessible(page);
        }
        const socket = target.locator('span');
        await drag(page, plug, async () => {
          await socket.scrollIntoViewIfNeeded();
          const bounds = (await socket.boundingBox())!;
          return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
        });
        await expect(target).toHaveAttribute('data-connected', 'true');
      }

      await page.evaluate(() => scrollTo(0, 0));
      for (const [id, side] of [['heartbeat', 1], ['mystery', -1]] as const) {
        const target = endpoint(page, id);
        await drag(page, target.getByRole('button'), async () => ({
          x: side === 1 ? 1 : page.viewportSize()!.width - 1, y: 1,
        }));
        await expect(target).toHaveAttribute('data-connected', 'false');
        await assertAccessible(page);
      }
      await page.setViewportSize(mobile ? { width: 844, height: 390 } : { width: 1024, height: 650 });
      await assertAccessible(page);
      await page.setViewportSize({ width: 320, height: 740 });
      await assertAccessible(page);
    });
  });
}
