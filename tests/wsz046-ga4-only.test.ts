// WSZ-046 (D-45): Google Analytics counts visits. Vercel Web Analytics was never switched on in the Vercel project, so
// its script is gone from the site and its item from the privacy notice; Speed Insights stays.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const repoRoot = join(import.meta.dirname, '..');
const read = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

describe('Vercel Web Analytics stays off', () => {
  it('no file under src imports @vercel/analytics, and package.json does not list it', () => {
    const files = filesUnder(join(repoRoot, 'src'))
      .filter((file) => readFileSync(file, 'utf8').includes('@vercel/analytics'))
      .map((file) => relative(repoRoot, file));
    assert.deepEqual(files, []);
    const pkg = JSON.parse(read('package.json')) as { dependencies?: Record<string, string> };
    assert.equal(pkg.dependencies?.['@vercel/analytics'], undefined);
  });

  it('the privacy notice lists Speed Insights and no Vercel Web Analytics', () => {
    const privacy = read('src/app/privacy/page.tsx');
    assert.equal(privacy.includes('Web Analytics'), false);
    assert.ok(privacy.includes('Vercel Speed Insights'));
    assert.ok(read('src/app/layout.tsx').includes('<SpeedInsights />'));
  });
});
