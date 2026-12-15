import { expect, test } from '@playwright/test';

/**
 * Headless smoke test on the production build (`vite preview`): every preview URL must boot with a
 * real WebGL2 context and no console.error / pageerror. three.js reports shader compile and link
 * failures through console.error, so a broken shader fails here.
 */
const urls: string[] = [
  ...Array.from({ length: 8 }, (_, era) => `/?era=${era}&p=0.5`),
  '/?finale=0.6',
  '/?epilogue=1',
  '/?advanced=1',
  '/?era=7&beat=20&autoplay=1'
];

for (const url of urls) {
  test(`boots without errors: ${url}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

    await page.goto(url);
    await page.waitForTimeout(2500);

    // Not vacuous: the game canvas must hold a live WebGL2 context (getContext('webgl2') returns
    // the existing context, or null if the renderer fell back to WebGL1 / failed).
    const hasWebGL2 = await page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
      return !!canvas && canvas.getContext('webgl2') !== null;
    });
    expect(hasWebGL2, 'game canvas has a webgl2 context').toBe(true);
    expect(errors).toEqual([]);
  });
}
