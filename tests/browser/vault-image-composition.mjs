import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const studio = new URL(process.env.STUDIO_URL || 'http://localhost:4739/studio/');
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(studio.hostname) && !studio.hash);
const browser = await chromium.launch(process.env.CHROMIUM_EXECUTABLE
  ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {});
try {
  for (const width of [1440, 390]) {
    const surfaces = [];
    for (const reference of [
      { name: 'quiet-light.png', background: '#f3ebcf', accent: '#a53a25', ink: '#1a2825', scheme: 'light' },
      { name: 'dense-night.png', background: '#101d27', accent: '#64dbbb', ink: '#eff2dc', scheme: 'dark' },
    ]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      page.setDefaultTimeout(12000);
      const external = [];
      try {
        await page.route('**/*', route => {
          const target = new URL(route.request().url());
          if (target.origin === studio.origin || ['data:', 'blob:'].includes(target.protocol)) return route.continue();
          external.push(target.origin + target.pathname);
          return route.abort();
        });
        await page.goto(studio.href);
        // Generate the independent fixtures here. They are not source screenshots.
        const encoded = await page.evaluate(({ background, accent, ink, scheme }) => {
          const canvas = document.createElement('canvas');
          [canvas.width, canvas.height] = scheme === 'light' ? [400, 260] : [260, 400];
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = background;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          if (scheme === 'light') {
            ctx.fillStyle = accent;
            ctx.fillRect(44, 65, 156, 130);
            ctx.fillStyle = ink;
            ctx.beginPath();
            ctx.ellipse(277, 130, 75, 43, 0, 0, 2 * Math.PI);
            ctx.fill();
          } else {
            for (let y = 12; y < 388; y += 14) {
              ctx.fillStyle = y % 3 === 0 ? accent : ink;
              ctx.fillRect(15, y, 231, 4);
            }
            ctx.fillStyle = accent;
            ctx.fillRect(87, 133, 86, 134);
          }
          return canvas.toDataURL().split(',')[1];
        }, reference);
        const image = Buffer.from(encoded, 'base64');
        await page.locator('#library input[type=file][accept]').setInputFiles({
          name: reference.name, mimeType: 'image/png', buffer: image,
        });
        await page.getByRole('checkbox', { name: 'Select ' + reference.name, exact: true }).check();
        const button = name => page.getByRole('button', { name, exact: true });
        await button('Write a brief').click();
        await button('Build end-to-end').click();
        await page.getByLabel('Design brief or change').fill('Build a landing page named "Common Ground" for a creative studio.');
        await button('Send').click();
        const preview = page.frameLocator('iframe[title="Delivered interface"]');
        const body = preview.locator('body');
        await expect(preview.getByRole('heading', { name: 'Common Ground', exact: true })).toBeVisible();
        await expect(body).toHaveAttribute('data-scheme', reference.scheme);
        await expect(preview.locator('img')).toHaveCount(0);
        assert.deepEqual(external, []);
        surfaces.push(await body.evaluate(el => [
          getComputedStyle(el).backgroundColor,
          getComputedStyle(el).getPropertyValue('--accent').trim(),
        ]));
      } finally {
        await page.close();
      }
    }
    assert.notEqual(surfaces[0][0], surfaces[1][0], 'Pinned image pixels change the generated surface');
    assert.notEqual(surfaces[0][1], surfaces[1][1], 'Pinned image pixels change the accent');
    console.log('PASS: Same brief, different image-only reference (' + width + 'px)');
  }
} finally {
  await browser.close();
}
