import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('index.html mounts the app through a single Vite module entry', () => {
  assert.equal((html.match(/\bid=["']root["']/g) ?? []).length, 1);
  const scripts = html.match(/<script\b[^>]*>/gi) ?? [];
  const modules = scripts.filter(script =>
    /\btype=["']module["']/i.test(script) &&
    /\bsrc=["']\/?(?:\.\/)?index\.tsx["']/i.test(script)
  );
  assert.equal(modules.length, 1);
  assert.ok(html.indexOf('id="root"') < html.indexOf(modules[0]));
  assert.match(
    readFileSync(new URL('../index.tsx', import.meta.url), 'utf8'),
    /createRoot\(rootElement\)/,
  );
});
