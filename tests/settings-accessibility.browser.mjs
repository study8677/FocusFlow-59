// Run after npm install and npx playwright install chromium:
// node --test tests/settings-accessibility.browser.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium } from 'playwright';
import { createServer } from 'vite';

test('settings switches have distinct names and independent keyboard-toggle states', async () => {
  const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
  let browser;
  try {
    await server.listen();
    const { port } = server.httpServer.address();
    browser = await chromium.launch({
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
      args: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? ['--no-sandbox'] : [],
    });
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${port}/tests/fixtures/settings.html`);
    await page.getByRole('heading', { name: '偏好设置' }).waitFor();
    const names = ['播放提示音', '自动开始休息', '自动开始专注'];
    assert.equal(await page.getByRole('switch').count(), names.length);
    const controls = names.map(name => page.getByRole('switch', { name, exact: true }));
    for (const control of controls) assert.equal(await control.count(), 1);
    const states = async () => Promise.all(controls.map(control => control.getAttribute('aria-checked')));
    assert.deepEqual(await states(), ['true', 'false', 'false']);

    await controls[0].press('Space');
    assert.deepEqual(await states(), ['false', 'false', 'false']);
    await controls[1].press('Enter');
    assert.deepEqual(await states(), ['false', 'true', 'false']);
    await controls[2].press('Space');
    assert.deepEqual(await states(), ['false', 'true', 'true']);
  } finally {
    await browser?.close();
    await server.close();
  }
});
