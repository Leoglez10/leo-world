import { expect, test, type Page, type TestInfo } from '@playwright/test';

/** Everything the page complains about, except what is known and harmless. */
function listen(page: Page) {
  const problems: string[] = [];
  page.on('console', (message) => {
    // The first two come from inside React Three Fiber 9; the others say that a browser without WebGPU gets WebGL2.
    const known = /THREE.Clock: This module|PCFSoftShadowMap has been removed|running under WebGL2 backend|WebGPU is disabled/;
    if (['error', 'warning'].includes(message.type()) && !known.test(message.text())) problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  return problems;
}
const shooter = (page: Page, info: TestInfo) => (name: string) => page.screenshot({ path: info.outputPath(`${name}.png`) });
const planet = (page: Page) => page.getByRole('navigation', { name: 'Lugares del planeta' });

async function open(page: Page, isMobile: boolean) {
  await page.goto(isMobile ? '/?backend=webgl2' : '/');
  await expect(page.locator('.stage')).toHaveAttribute('data-ready', 'true', { timeout: 30_000 });
}
async function goInside(page: Page, place: string) {
  await planet(page).getByRole('button', { name: new RegExp(`^${place}`) }).click();
  await expect(page.locator('.stage')).toHaveAttribute('data-room', /./, { timeout: 20_000 }); // Leo goes in on his own.
  await expect(page.locator('.curtain')).not.toHaveAttribute('data-on');
  await page.waitForTimeout(1500);
}

test('walk to the cloud, tour Nubi from the inside and come out to daylight', async ({ page, isMobile }, info) => {
  const problems = listen(page);
  const shot = shooter(page, info);
  await open(page, isMobile);
  await page.waitForTimeout(2500);
  await shot('1-start');
  if (isMobile) await page.touchscreen.tap(200, 380);
  else {
    await page.keyboard.down('ArrowUp');
    await page.waitForTimeout(900);
    await page.keyboard.up('ArrowUp');
    await page.keyboard.press('Escape'); // The street sign may have opened its panel on the way.
  }
  await planet(page).getByRole('button', { name: 'Nubi' }).click();
  await expect(page.locator('.stage')).toHaveAttribute('data-room', 'nubi', { timeout: 20_000 });
  await page.waitForTimeout(1800);
  await shot('2-inside');

  // The whole tour, stop by stop.
  await page.getByRole('button', { name: 'Empezar el recorrido' }).click();
  const titles = ['Primero, una idea a la vez', 'Después, equivocarse sin miedo', 'Al final, comandos de verdad', 'Cómo está hecha'];
  for (const [i, title] of titles.entries()) {
    const panel = page.getByRole('region', { name: `${title} Nubi · ${i + 1} de 4` });
    await expect(panel).toBeFocused();
    await page.waitForTimeout(2600);
    await expect(panel).toBeVisible(); // Still open after Leo has walked there.
    await shot(`3-stop-${i + 1}`);
    if (i < 3) {
      expect(await panel.getByRole('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
      if (isMobile) await panel.getByRole('button', { name: /^Siguiente/ }).tap();
      else await page.keyboard.press('e');
    }
  }
  await expect(page.locator('.panel').getByRole('link', { name: 'Ver el código' })).toHaveAttribute('href', 'https://github.com/Leoglez10/nubi');
  await page.getByRole('button', { name: /^Terminar/ }).click();
  await expect(page.getByRole('navigation', { name: 'Recorrido: Nubi' }).getByText('visitado')).toHaveCount(4);

  // Out, by Escape: the day has come.
  await page.keyboard.press('Escape');
  await expect(page.locator('.stage')).toHaveAttribute('data-awake', 'true');
  await expect(page.getByRole('button', { name: 'Entrar: Nubi' })).toBeVisible();
  await page.waitForTimeout(3000);
  await shot('4-waking');
  await page.waitForTimeout(5000);
  await shot('5-awake');

  const canvas = page.locator('canvas');
  console.log(info.project.name, await canvas.getAttribute('data-backend'), await canvas.getAttribute('data-ms'), 'ms a frame');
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
  await page.getByRole('link', { name: 'Leer sin jugar' }).click();
  await expect(page.getByRole('heading', { name: 'Sobre mí', exact: true })).toBeInViewport();
  for (const heading of ['Nexplea', 'Sitios públicos', 'Preparatoria 15 · Servicio social', 'Finanzas', 'Nubi', 'Code Kingdoms']) {
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  }
  for (const project of ['Finanzas', 'Nubi', 'App Préstamos P15', 'Code Kingdoms']) {
    await expect(page.getByRole('link', { name: `Ver el código de ${project}`, exact: true })).toBeVisible();
  }
  for (const site of ['Visitar nexplea.com', 'Visitar gonzaloalvarez.mx', 'Visitar guanajuatonosune.org']) {
    await expect(page.getByRole('link', { name: site, exact: true })).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'Sistema de Disciplina' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Pulse' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Que ningún pago tome por sorpresa' })).toBeVisible();
  await page.screenshot({ fullPage: true, path: info.outputPath('text.png') });
  expect(problems).toEqual([]);
});

test('a missing screenshot leaves an empty frame, and the day comes only once', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Same code on every screen');
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await page.route('**/projects/*.webp', (route) => route.abort());
  await page.emulateMedia({ reducedMotion: 'reduce' }); // Rooms change without a curtain.
  await open(page, isMobile);
  const stage = page.locator('.stage');
  await page.evaluate(() => {
    const seen: (string | null)[] = [];
    Object.assign(window, { seen });
    const element = document.querySelector('.stage')!;
    new MutationObserver(() => seen.push(element.getAttribute('data-awake'))).observe(element, { attributeFilter: ['data-awake'] });
  });
  for (const place of ['Nubi', 'Banco']) {
    await goInside(page, place);
    await expect(stage).toHaveAttribute('data-room', place.toLowerCase());
    await expect(page.locator('canvas')).toBeVisible();
    await page.keyboard.down('KeyS');
    await page.waitForFunction(() => !document.querySelector('.stage')!.hasAttribute('data-room'), null, { timeout: 6000 }); // Checked every frame: held any longer, the key walks Leo away from the door.
    await page.keyboard.up('KeyS');
    await expect(stage).toHaveAttribute('data-awake', 'true');
    await expect(page.getByRole('status')).toHaveText(place === 'Nubi' ? 'Se hizo de día en el planeta.' : 'Estás de vuelta en el planeta.');
  }
  expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toEqual(['true']);
  expect(problems).toEqual([]);
});

test('go inside every building and out again', async ({ page, isMobile }, info) => {
  test.setTimeout(150_000);
  const problems = listen(page);
  const shot = shooter(page, info);
  await open(page, isMobile);
  await page.waitForTimeout(2500);

  await goInside(page, 'Casa');
  await shot('1-casa');
  await page.getByRole('button', { name: 'Cómo trabajo' }).click();
  await expect(page.getByRole('region', { name: /Cómo trabajo/ })).toBeFocused();
  await page.waitForTimeout(3000);
  await shot('1-casa-stop');
  await page.keyboard.press('Escape'); // Closes the panel, not the visit.
  await expect(page.locator('.stage')).toHaveAttribute('data-room', 'casa');
  await expect(page.getByRole('button', { name: 'Ver: Cómo trabajo' })).toBeFocused();
  await page.getByRole('button', { name: 'Salir' }).click();
  await expect(page.getByRole('button', { name: 'Entrar: Casa' })).toBeVisible();
  await page.waitForTimeout(800);
  await shot('1-casa-outside');

  await goInside(page, 'Banco');
  await shot('2-banco');
  await page.getByRole('button', { name: 'Presupuesto' }).click();
  await page.waitForTimeout(3000);
  await shot('2-banco-stop');
  // Touching the floor closes the panel and walks there.
  const { width, height } = page.viewportSize()!;
  if (isMobile) await page.touchscreen.tap(width * 0.2, height * 0.44);
  else await page.mouse.click(width * 0.3, height * 0.85);
  await expect(page.locator('.panel')).toBeHidden();
  if (!isMobile) {
    // Walking out through the open front leaves the building.
    await page.keyboard.down('KeyS');
    await page.waitForFunction(() => !document.querySelector('.stage')!.hasAttribute('data-room'), null, { timeout: 6000 }); // Checked every frame: held any longer, the key walks Leo away from the door.
    await page.keyboard.up('KeyS');
  } else await page.getByRole('button', { name: 'Salir' }).click();
  await expect(page.getByRole('button', { name: 'Entrar: Banco' })).toBeVisible();
  await expect(page.locator('.curtain')).not.toHaveAttribute('data-on');

  for (const [i, place, stops] of [[3, 'Palacio', 2], [4, 'Oficina Nexplea', 3]] as const) {
    await goInside(page, place);
    await shot(`${i}-${place}`);
    await page.getByRole('button', { name: 'Empezar el recorrido' }).click();
    for (let stop = 1; stop <= stops; stop++) {
      await page.waitForTimeout(2200);
      await shot(`${i}-${place}-${stop}`);
      await page.getByRole('button', { name: stop < stops ? /^Siguiente/ : /^Terminar/ }).click();
    }
    await page.getByRole('button', { name: 'Salir' }).click();
    await expect(page.getByRole('button', { name: `Entrar: ${place}` })).toBeVisible();
    await expect(page.locator('.curtain')).not.toHaveAttribute('data-on');
  }

  await planet(page).getByRole('button', { name: 'Buzón' }).click();
  await expect(page.getByRole('region', { name: 'Contacto' }).getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/leonardo-glez-dev/', { timeout: 20_000 });
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(problems).toEqual([]);
});

test('touching a building goes there and inside, unless the walk is given up', async ({ page, isMobile }) => {
  const problems = listen(page);
  await open(page, isMobile);
  await page.waitForTimeout(3500);
  const stage = page.locator('.stage');
  const place = isMobile ? 'Nubi' : 'Casa'; // The house is off a phone's first view.
  const touch = (x: number, y: number) => (isMobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  const touchPlace = async () => {
    const box = (await page.locator('.labels span', { hasText: place }).boundingBox())!;
    await touch(box.x + box.width / 2, box.y + 70);
  };

  // Changing one's mind on the way: touching the ground nearby.
  await touchPlace();
  await page.waitForTimeout(300);
  const { width, height } = page.viewportSize()!;
  await touch(width * 0.4, height * 0.6);
  await page.waitForTimeout(5000);
  await expect(stage).not.toHaveAttribute('data-room');
  await page.keyboard.press('Escape'); // The street sign may have opened its panel on the way.

  await touchPlace();
  await expect(stage).toHaveAttribute('data-room', place.toLowerCase(), { timeout: 20_000 });
  await expect(page.locator('.curtain')).not.toHaveAttribute('data-on');
  await page.waitForTimeout(1500);

  // Touching a picture on the wall opens it, with no other step.
  const picture = (await page.locator('.labels span').nth(1).boundingBox())!;
  await touch(picture.x + picture.width / 2, picture.y + 70);
  await expect(page.locator('.panel')).toBeVisible();
  await page.waitForTimeout(2500);
  await expect(page.locator('.panel')).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('picture.png') });
  await page.keyboard.press('Escape');

  // Out again: he stays out at the door, and one more touch goes back in.
  await page.getByRole('button', { name: 'Salir' }).click();
  await expect(stage).not.toHaveAttribute('data-room');
  await page.waitForTimeout(isMobile ? 9000 : 2500);
  await expect(stage).not.toHaveAttribute('data-room');
  await touchPlace();
  await expect(stage).toHaveAttribute('data-room', place.toLowerCase());
  expect(problems).toEqual([]);
});

test('the planet starts downloading with the page, once, without waiting for the JavaScript', async ({ page, isMobile }) => {
  await open(page, isMobile);
  const models = await page.evaluate(() => performance.getEntriesByType('resource').filter(({ name }) => name.includes('.glb')).map((entry) => (entry as PerformanceResourceTiming).initiatorType));
  expect(models).toEqual(['link']);
});

test('search engines and shared links get what they need', async ({ page, request }) => {
  await page.goto('/#texto');
  const meta = (name: string) => page.locator(`meta[name="${name}"], meta[property="${name}"]`);
  await expect(page.locator('meta[name=robots][content*=noindex]')).toHaveCount(0);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://leoglez.com/');
  const person = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!).mainEntity;
  expect(person.name).toBe('Leonardo González');
  // The files that the page and robots.txt name are there.
  const picture = await meta('og:image').getAttribute('content');
  const icon = await page.locator('link[rel=icon]').getAttribute('href');
  for (const path of [new URL(picture!).pathname, icon!, '/robots.txt', '/sitemap.xml']) expect((await request.get(path)).status(), path).toBe(200);
});
