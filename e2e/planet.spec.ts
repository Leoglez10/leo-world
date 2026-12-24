import { expect, test } from '@playwright/test';

test('walk to the cloud, create a bucket and wake the planet', async ({ page, isMobile }, info) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    // The first two come from inside React Three Fiber 9; the others say that a browser without WebGPU gets WebGL2.
    const known = /THREE.Clock: This module|PCFSoftShadowMap has been removed|running under WebGL2 backend|WebGPU is disabled/;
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
  await page.getByRole('button', { name: 'Nubi', exact: true }).click();
  const open = page.getByRole('button', { name: /Abrir la terminal de Nubi/ });
  await expect(open).toBeVisible({ timeout: 20_000 });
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

  // Touching the world puts the terminal down, however near the spot is.
  await page.getByRole('button', { name: /Abrir la terminal de Nubi/ }).click();
  await expect(command).toBeVisible();
  await expect(page.getByRole('log')).toHaveText('En la nube: mi-primer-bucket');
  const { width, height } = page.viewportSize()!;
  if (isMobile) await page.touchscreen.tap(40, height * 0.47);
  else await page.mouse.click(width * 0.2, height * 0.8);
  await page.waitForTimeout(700);
  await shot('7-away');
  await expect(command).toBeHidden({ timeout: 1000 });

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
  await expect(page.getByRole('heading', { name: 'Sobre mí', exact: true })).toBeInViewport();
  for (const project of ['Finanzas', 'Sistema de Disciplina', 'Nubi', 'Pulse']) {
    await expect(page.getByRole('link', { name: `Ver el código de ${project}`, exact: true })).toBeVisible();
  }
  await page.screenshot({ fullPage: true, path: info.outputPath('text.png') });
  expect(problems).toEqual([]);
});

test('visit every building', async ({ page, isMobile }, info) => {
  test.setTimeout(90_000);
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  const shot = (name: string) => page.screenshot({ path: info.outputPath(`${name}.png`) });
  const go = async (place: string) => {
    await page.getByRole('navigation', { name: 'Lugares del planeta' }).getByRole('button', { name: new RegExp(`^${place}`) }).click();
    await page.getByRole('button', { name: `Entrar: ${place}` }).click({ timeout: 20_000 });
    await page.waitForTimeout(1200);
  };

  await page.goto(isMobile ? '/?backend=webgl2' : '/');
  await expect(page.locator('.stage')).toHaveAttribute('data-ready', 'true', { timeout: 30_000 });
  await page.waitForTimeout(300);
  await shot('0-opening');
  await page.waitForTimeout(2500);

  await go('Casa');
  await expect(page.getByRole('region', { name: 'Sobre mí' })).toBeFocused();
  await shot('1-casa');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Entrar: Casa' })).toBeFocused();

  await go('Banco');
  const line = page.getByLabel('Registra un gasto en una línea');
  await expect(line).toBeFocused();
  await line.fill('super');
  await line.press('Enter');
  await expect(page.getByRole('alert')).toContainText('Falta el monto');
  await line.fill('super 450.50 tarjeta');
  await line.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'Libre este mes' })).toContainText('$4,549.50');
  await expect(page.getByRole('list', { name: 'Movimientos' })).toContainText('Super tarjeta');
  await page.waitForTimeout(700);
  await shot('2-banco');
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await page.waitForTimeout(1500);
  await shot('2-outside');

  await go('Gym');
  await page.getByRole('button', { name: 'Descanso' }).click();
  await page.getByRole('button', { name: 'No', exact: true }).click();
  await page.getByRole('button', { name: 'Sí', exact: true }).click();
  await expect(page.getByText('El día cuenta. Faltan 3 para GUERRERO.')).toBeVisible();
  await page.waitForTimeout(800);
  await shot('3-gym');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1200);
  await shot('4-outside');

  await go('Laboratorio');
  await page.getByLabel('Escribe algo y luego cambia el backend').fill('a medias');
  await page.getByRole('button', { name: 'Cambiar el backend' }).click();
  await page.getByRole('button', { name: 'Cambiar por uno roto' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Responde el backend' })).toHaveText('Responde el backend versión 2. La nueva versión falló y no entró. Tu texto sigue ahí.');
  await expect(page.getByLabel('Escribe algo y luego cambia el backend')).toHaveValue('a medias');
  await page.waitForTimeout(500);
  await shot('5-lab');
  await page.getByRole('button', { name: 'Cerrar' }).click();

  await go('Buzón');
  await expect(page.getByRole('region', { name: 'Contacto' }).getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/leonardo-glez-dev/');
  await page.waitForTimeout(500);
  await shot('6-mailbox');
  expect(problems).toEqual([]);
});
