import { expect, test } from '@playwright/test';

test('walk to the cloud, create a bucket and wake the planet', async ({ page, isMobile }, info) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    const known = /THREE.Clock: This module|PCFSoftShadowMap has been removed/; // Both come from inside React Three Fiber 9.
    if (['error', 'warning'].includes(message.type()) && !known.test(message.text())) problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  const shot = (name: string) => page.screenshot({ path: info.outputPath(`${name}.png`) });

  await page.goto(isMobile ? '/?backend=webgl2' : '/');
  await expect(page.locator('.stage')).toHaveAttribute('data-ready', 'true', { timeout: 30_000 });
  await page.waitForTimeout(2500);
  await shot('1-start');

  if (isMobile) await page.touchscreen.tap(200, 380);
  else {
    await page.keyboard.down('ArrowUp');
    await page.waitForTimeout(900);
    await shot('2-walking');
    await page.keyboard.up('ArrowUp');
  }
  await page.getByRole('button', { name: 'Ir a la nube' }).click();
  const open = page.getByRole('button', { name: /Abrir la terminal/ });
  await expect(open).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(800);
  await shot('3-cloud');

  if (isMobile) await open.tap();
  else await page.keyboard.press('e');
  const command = page.getByLabel('Comando');
  await expect(command).toBeFocused();
  await expect(command).toHaveValue('');
  await command.fill('aws s3 mb s3://Mal_Nombre');
  await command.press('Enter');
  await expect(page.getByRole('log')).toContainText('InvalidBucketName');
  await shot('4-error');
  await page.getByRole('button', { name: 'Escribir el ejemplo' }).click();
  await page.getByRole('button', { name: 'Ejecutar' }).click();
  await expect(page.getByRole('log')).toContainText('make_bucket: mi-primer-bucket');
  await page.waitForTimeout(3200);
  await shot('5-waking');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(6000);
  await shot('6-awake');

  // Walking away puts the terminal down.
  await page.getByRole('button', { name: /Volver a la terminal/ }).click();
  await expect(command).toBeVisible();
  await expect(page.getByRole('log')).toHaveText('En la nube: mi-primer-bucket');
  const { width, height } = page.viewportSize()!;
  if (isMobile) await page.touchscreen.tap(40, height * 0.6);
  else await page.mouse.click(width * 0.2, height * 0.8);
  await page.waitForTimeout(700);
  await shot('7-away');
  await expect(command).toBeHidden({ timeout: 8000 });

  const canvas = page.locator('canvas');
  info.annotations.push({ type: 'render', description: `${await canvas.getAttribute('data-backend')}, ${await canvas.getAttribute('data-ms')} ms a frame, ${await canvas.getAttribute('width')}x${await canvas.getAttribute('height')}` });
  console.log(info.project.name, info.annotations.at(-1)!.description);
  expect(problems).toEqual([]);
});

test('with reduced motion: walk to the far side, then read the page instead', async ({ page, isMobile }, info) => {
  test.skip(isMobile, 'Keyboard walk');
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?backend=webgl2');
  await expect(page.locator('.stage')).toHaveAttribute('data-ready', 'true', { timeout: 30_000 });
  await expect(page.locator('canvas')).toHaveAttribute('data-backend', 'webgl2');
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(9000);
  await page.keyboard.up('KeyD');
  const stick = page.locator('.stick');
  await page.mouse.move(640, 500);
  await page.mouse.down();
  await page.mouse.move(690, 460, { steps: 4 });
  await expect(stick).toHaveAttribute('data-on', '');
  await page.mouse.up();
  await expect(stick).not.toHaveAttribute('data-on');
  await page.screenshot({ path: info.outputPath('far-side.png') });
  await page.keyboard.down('KeyS');
  await page.waitForTimeout(900);
  await page.screenshot({ path: info.outputPath('facing.png') });
  await page.keyboard.up('KeyS');
  await page.getByRole('link', { name: 'Leer sin jugar' }).click();
  await expect(page.getByRole('heading', { name: 'Nubi', exact: true })).toBeInViewport();
  await page.screenshot({ path: info.outputPath('text.png') });
  expect(problems).toEqual([]);
});
