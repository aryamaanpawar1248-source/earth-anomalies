const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('loads the atlas and renders the complete record set', async ({ page }) => {
  await expect(page).toHaveTitle(/Earth Anomalies/);
  await expect(page.locator('#globeView')).toBeVisible();
  await expect(page.locator('#resultCount')).toContainText('111 of 111 records');
  await expect(page.locator('#cards .card')).toHaveCount(111);
});

test('search filters records and clearing search restores them', async ({ page }) => {
  const search = page.locator('#search');
  await search.fill('Nazca Lines');
  await expect(page.locator('#cards .card')).toHaveCount(1);
  await expect(page.locator('#cards .card h3')).toHaveText('Nazca Lines');
  await search.fill('');
  await expect(page.locator('#cards .card')).toHaveCount(111);
});

test('category filters can be selected and cleared', async ({ page }) => {
  await page.locator('.chip[data-cat="Ocean & underwater"]').click();
  await expect(page.locator('#cards .card').first()).toBeVisible();
  await expect(page.locator('#resultCount')).not.toContainText('111 of 111');
  await page.locator('.chip[data-cat="All"]').click();
  await expect(page.locator('#cards .card')).toHaveCount(111);
});

test('discovery archive opens and shows the full register', async ({ page }) => {
  await page.locator('#archiveNav').click();
  await expect(page.locator('#archiveView')).toBeVisible();
  await expect(page.locator('#archiveTotal')).toHaveText('111');
  await expect(page.locator('#archiveCards .archive-card')).toHaveCount(111);
});

test('archive search returns a matching discovery', async ({ page }) => {
  await page.locator('#archiveNav').click();
  await page.locator('#archiveSearch').fill('Nazca Lines');
  await expect(page.locator('#archiveCards .archive-card')).toHaveCount(1);
  await expect(page.locator('#archiveCards .archive-card h3')).toHaveText('Nazca Lines');
});

test('a discovery can be saved and remains saved after reload', async ({ page }) => {
  await page.locator('#archiveNav').click();
  const card = page.locator('#archiveCards .archive-card').filter({ has: page.getByRole('heading', { name: 'Nazca Lines' }) });
  await card.getByRole('button', { name: /SAVE/ }).click();
  await expect(page.locator('#savedCount')).toContainText('1');

  await page.locator('#savedNav').click();
  await expect(page.locator('#archiveCards .archive-card')).toHaveCount(1);
  await expect(page.locator('#archiveCards .archive-card h3')).toHaveText('Nazca Lines');

  await page.reload();
  await page.locator('#savedNav').click();
  await expect(page.locator('#archiveCards .archive-card')).toHaveCount(1);
  await expect(page.locator('#archiveCards .archive-card h3')).toHaveText('Nazca Lines');
});

test('saved view is empty when there are no bookmarks', async ({ page }) => {
  await page.locator('#savedNav').click();
  await expect(page.locator('#archiveView')).toBeVisible();
  await expect(page.locator('#archiveCards .archive-card')).toHaveCount(0);
});

test('archive can return to the globe view', async ({ page }) => {
  await page.locator('#archiveNav').click();
  await page.locator('#globeNav').click();
  await expect(page.locator('#globeView')).toBeVisible();
  await expect(page.locator('#archiveView')).toBeHidden();
});

test('mobile viewport does not create horizontal page overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  const dimensions = await page.evaluate(() => ({
    pageWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth
  }));
  expect(dimensions.pageWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
});
