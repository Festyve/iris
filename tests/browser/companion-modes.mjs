import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const studioUrl = new URL(process.env.STUDIO_URL || 'http://localhost:4739/studio/');
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(studioUrl.hostname), 'Use a dedicated local studio');
const staleUrl = new URL(studioUrl);
staleUrl.hash = '#key=companion-modes-expired-local-session';
assert.ok(!studioUrl.hash, 'The normal studio URL must not contain a session key');

const executablePath = process.env.CHROMIUM_EXECUTABLE;
const browser = await chromium.launch(executablePath ? { executablePath } : {});
const layouts = [1440, 390];

async function scenario(name, width, url, check) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(7000);
  const remote = [];
  await page.route('**/*', route => {
    const request = new URL(route.request().url());
    if (request.origin === studioUrl.origin || ['data:', 'blob:'].includes(request.protocol)) return route.continue();
    remote.push(request.origin + request.pathname);
    return route.abort();
  });
  const button = name => page.getByRole('button', { name, exact: true });
  const preview = page.frameLocator('iframe[title="Delivered interface"]');
  const delivery = page.getByLabel('Delivered design');
  const responds = pathname => page.waitForResponse(res => new URL(res.url()).pathname === pathname);
  const send = async text => {
    await page.getByLabel('Design brief or change').fill(text);
    await button('Send').click();
  };
  try {
    const expired = url.hash ? responds('/studio-status') : null;
    await page.goto(url.toString());
    if (expired) assert.equal((await expired).status(), 401, 'The real studio must reject the stale credential');
    await button('Write a brief').click();
    await expect(button('Guide me')).toHaveAttribute('aria-pressed', 'true');
    await check({ page, button, preview, delivery, responds, send });
    assert.deepEqual(remote, [], 'Local-only design flows must not request external resources');
    console.log('PASS: ' + name + ' (' + width + 'px)');
  } catch (error) {
    const diagnostic = await page.getByLabel('Design conversation').innerText({timeout:1000}).catch(() => '');
    throw new Error(name + ' (' + width + 'px): ' + error.message + '\n' + diagnostic.slice(-1500), { cause: error });
  } finally {
    await page.close();
  }
}

try {
  for (const width of layouts) {
    await scenario('clarify, auto-build, guide a revision, and restore', width, studioUrl,
      async ({ page, button, preview, delivery, send }) => {
        await button('Build end-to-end').click();
        await send('A record shelf for vinyl collectors');
        await expect(page.getByText(/Should this be a landing page/)).toBeVisible();
        await expect(delivery).toHaveCount(0);
        await send('A landing page called Side B');
        await expect(delivery.getByText('Side B · v1', { exact: true })).toBeVisible();
        await expect(preview.getByRole('heading', { name: 'Side B', exact: true })).toBeVisible();
        await button('Guide me').click();
        await send('Set title to Sleeve Notes');
        await button('Apply plan').click();
        await expect(preview.getByRole('heading', { name: 'Sleeve Notes', exact: true })).toBeVisible();
        await button('Dismiss companion').click();
        if (width > 700) {
          await preview.getByRole('link', { name: 'Opening bars' }).click();
        } else {
          await preview.locator('[data-primary]').click();
          await preview.locator('#entry-0').click();
        }
        assert.equal(await preview.locator('.entry details[open] p').evaluate(p => getComputedStyle(p).animationName), 'none');
        await page.getByLabel('Restore saved version').selectOption('1');
        await expect(preview.getByRole('heading', { name: 'Side B', exact: true })).toBeVisible();
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      });
    await scenario('build a working app and guide changes to its controls', width, studioUrl,
      async ({ page, button, preview, delivery, send }) => {
        await button('Build end-to-end').click();
        await send('A project tracker app named Library Desk');
        await expect(delivery.getByText('Library Desk · v1', { exact: true })).toBeVisible();
        await expect(preview.getByRole('heading', { name: 'Library Desk', exact: true })).toBeVisible();
        await button('Guide me').click();
        await send('Add search');
        await expect(preview.getByRole('searchbox')).toHaveCount(0);
        await page.getByRole('button', { name:'Apply plan', exact:true }).and(page.locator('button:enabled')).click();
        await expect(delivery.getByText('Library Desk · v2', { exact: true })).toBeVisible();
        await send('Add filter');
        await page.getByRole('button', { name:'Apply plan', exact:true }).and(page.locator('button:enabled')).click();
        await expect(delivery.getByText('Library Desk · v3', { exact: true })).toBeVisible();
        await button('Dismiss companion').click();
        await preview.getByText('Add an entry', {exact:true}).click();
        const input = preview.locator('#new-entry');
        await input.fill('Reshelve new arrivals');
        await input.press('Enter');
        const row = preview.locator('.entry', { hasText: 'Reshelve new arrivals' });
        await expect(row).toBeVisible();
        await row.getByRole('button').click();
        await preview.getByLabel('Shortlisted only').check();
        await expect(row).toBeVisible();
        await preview.getByRole('searchbox').fill('Something not in the list');
        await expect(row).toBeHidden();
        await expect(preview.locator('#result')).toContainText('No matching entries');
        await preview.getByRole('searchbox').fill('new arrivals');
        await expect(row).toBeVisible();
        const download = page.waitForEvent('download');
        await page.getByRole('button', { name: /Download HTML/ }).click();
        assert.equal((await download).suggestedFilename(), 'Library-Desk-v3.html');
      });
    await scenario('finish a new design with an expired studio session', width, staleUrl,
      async ({ page, button, preview, delivery, responds, send }) => {
        if (width < 700) await button('Build end-to-end').click();
        const artifact = responds('/artifact-build');
        await send('A landing page called Needle Drop');
        if (width > 700) {
          await expect(page.getByLabel('Proposed plan').getByText('Needle Drop', { exact: true })).toBeVisible();
          await expect(delivery).toHaveCount(0);
          await button('Build plan').click();
        }
        assert.equal((await artifact).status(), 401, 'The server must reject the stale credential for compilation too');
        await expect(delivery.getByText('Needle Drop · v1', { exact: true })).toBeVisible();
        await expect(preview.getByRole('heading', { name: 'Needle Drop', exact: true })).toBeVisible();
        await page.reload();
        await expect(preview.getByRole('heading', { name: 'Needle Drop', exact: true })).toBeVisible();
      });
  }

  await scenario('report failed verification and retry the approved alternate direction', 1440, studioUrl,
    async ({ page, button, preview, delivery, send }) => {
      // Damage only the first disposable verification frame. No app state or
      // delivered HTML is changed, and retry uses the real renderer.
      await page.evaluate(() => {
        const append = document.body.append;
        document.body.append = function (...children) {
          const frame = children.find(el => el instanceof HTMLIFrameElement
            && el.title === 'Checking generated preview');
          if (frame) {
            document.body.append = append;
            frame.srcdoc = frame.srcdoc.replace(/<h1(?=[\s>])/gi, '<p').replace(/<\/h1>/gi, '</p>');
          }
          return append.apply(this, children);
        };
      });
      await send('A landing page called Record Rescue');
      await page.getByLabel('Layout direction').selectOption('index');
      await button('Build plan').click();
      await expect(page.getByLabel('Execution record').getByRole('alert')).toHaveText('Missing page heading');
      await expect(delivery).toHaveCount(0);
      await button('Retry build').click();
      await expect(preview.getByRole('heading', { name: 'Record Rescue', exact: true })).toBeVisible();
      await expect(delivery.getByText('Record Rescue · v1', { exact: true })).toHaveCount(1);
      await expect(preview.locator('body')).toHaveClass('index');
    });

  await scenario('keep a pending guide plan after a rejected repo request', 1440, staleUrl,
    async ({ page, button, preview, delivery, responds, send }) => {
      await send('A landing page called Record Room');
      await expect(button('Build plan')).toBeEnabled();
      await expect(delivery).toHaveCount(0);
      const repo = responds('/repo/question');
      await send('/repo What powers the studio?');
      assert.equal((await repo).status(), 401, 'Protected repository data must not fall back to local design tooling');
      await expect(page.getByRole('button', { name: 'Send', exact: true })).toBeDisabled();
      await expect(button('Build plan')).toBeEnabled();
      await button('Build plan').click();
      await expect(preview.getByRole('heading', { name: 'Record Room', exact: true })).toBeVisible();
    });
} finally {
  await browser.close();
}
