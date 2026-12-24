// Models for the planet. Psychoscript for Baku: see README.md for the command. Z is up; 1 unit = 1 metre.
for (const ob of [...D.objects]) D.objects.remove(ob, { do_unlink: true });

const smooth = (ob) => { for (const p of ob.data.polygons) p.use_smooth = true; return ob; };

/** A closed body of revolution around Z from [radius, height] pairs; the ends sit on the axis. */
async function lathe(name, profile, { sides = 24, wobble = 0, flat = 1 } = {}) {
  const positions = [], indices = [];
  profile.forEach(([r, z], ring) => {
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const k = 1 + wobble * Math.sin(a * 3 + ring * 0.9) + wobble * 0.6 * Math.sin(a * 5 - ring);
      positions.push(Math.cos(a) * r * k, Math.sin(a) * r * k * flat, z);
    }
  });
  for (let ring = 0; ring < profile.length - 1; ring++) for (let i = 0; i < sides; i++) {
    const a = ring * sides + i, b = ring * sides + ((i + 1) % sides), c = a + sides, d = b + sides;
    indices.push(a, b, d, a, d, c);
  }
  await ba.mesh.from_buffers({ name, positions, indices });
  return smooth(D.objects.get(name));
}

/** Overlapping balls fused into one soft, closed skin. */
async function blob(name, balls, voxel, triangles) {
  const parts = [];
  for (const [x, y, z, r] of balls) {
    bpy.ops.mesh.primitive_uv_sphere_add({ segments: 32, ring_count: 20, radius: r, location: [x, y, z] });
    parts.push(C.object);
  }
  bpy.ops.object.select_all({ action: 'DESELECT' });
  for (const part of parts) part.select_set(true);
  C.view_layer.objects.active = parts[0];
  bpy.ops.object.join();
  const ob = C.object;
  ob.name = name; ob.data.name = name;
  bpy.ops.object.transform_apply({ location: true, rotation: true, scale: true });
  await ba.mesh.remesh({ object: name, voxel_size_mm: voxel, preserve_sharp: false });
  const soften = ob.modifiers.new('soften', 'SMOOTH');
  soften.factor = 0.5; soften.iterations = 14;
  bpy.ops.object.modifier_apply({ modifier: 'soften' });
  const now = ob.data.polygons.length;
  if (now > triangles / 2) await ba.mesh.decimate({ object: name, ratio: triangles / 2 / now });
  return smooth(ob);
}

/** Stretches a finished model about its origin and lifts it. */
function reshape(name, scale, lift = 0) {
  const ob = D.objects.get(name);
  bpy.ops.object.select_all({ action: 'DESELECT' });
  ob.select_set(true);
  C.view_layer.objects.active = ob;
  ob.scale = scale; ob.location = [0, 0, lift];
  bpy.ops.object.transform_apply({ location: true, rotation: true, scale: true });
}

// The traveller is Leo: messy dark hair, white T-shirt, light jeans, white trainers, black watch. Natural
// proportions, with a slightly large head so that he reads from above. Each piece of a limb has its origin at the joint it turns on.
await blob('Head', [[0, 0, 0.93, 0.128], [0, 0.03, 0.89, 0.108], [0, 0.045, 0.85, 0.07], [0.128, -0.01, 0.91, 0.028], [-0.128, -0.01, 0.91, 0.028], [0, 0.135, 0.905, 0.02], [0, 0, 0.79, 0.045], [0, 0, 0.76, 0.045]], 9, 1500);
// Hair: a smooth cap plus pointed locks, swept forwards at the fringe and down at the sides and back.
await blob('Hair', [[0, -0.03, 0.965, 0.136], [0, -0.052, 0.9, 0.112], [0, 0, 1.02, 0.108], [0, 0.03, 1.02, 0.095]], 10, 800);
const locks = [D.objects.get('Hair')];
const lock = (angle, height, sweep, length, width) => {
  const flat = Math.cos(height), out = [Math.sin(angle) * flat, Math.cos(angle) * flat, Math.sin(height)];
  const dir = new Vector([out[0] * 0.45 + sweep[0], out[1] * 0.45 + sweep[1], out[2] * 0.45 + sweep[2]]).normalized();
  const at = [out[0] * 0.112 + dir.x * length * 0.32, out[1] * 0.118 - 0.012 + dir.y * length * 0.32, 0.985 + out[2] * 0.112 + dir.z * length * 0.32];
  bpy.ops.mesh.primitive_cone_add({ vertices: 6, radius1: width, radius2: 0, depth: length, location: at, rotation: dir.to_track_quat('Z', 'Y').to_euler() });
  locks.push(C.object);
};
for (let i = 0; i < 7; i++) lock((i - 3) * 0.3, 0.72 + 0.08 * (i % 2), [0.14, 0.6, -0.4], 0.08 + 0.015 * (i % 3), 0.036); // fringe
for (let i = 0; i < 9; i++) lock(i * 0.7, 1.0 + 0.12 * (i % 2), [0.35 * Math.sin(i * 2), 0.6, 0.02], 0.085 + 0.02 * (i % 3), 0.042); // crown
for (let i = 0; i < 11; i++) lock(1.15 + i * 0.4, 0.55 - 0.1 * (i % 2), [0, 0.1, -0.6], 0.085 + 0.012 * (i % 3), 0.042); // around
for (let i = 0; i < 9; i++) lock(1.5 + i * 0.41, 0.02 - 0.1 * (i % 2), [0, 0, -1.1], 0.1, 0.04); // sides and nape
bpy.ops.object.select_all({ action: 'DESELECT' });
for (const part of locks) part.select_set(true);
C.view_layer.objects.active = locks[0];
bpy.ops.object.join();
for (const name of ['Head', 'Hair']) await reshape(name, [0.92, 0.92, 0.92], 0.232);
await lathe('Shirt', [[0, 0.52], [0.148, 0.52], [0.156, 0.54], [0.15, 0.66], [0.165, 0.81], [0.158, 0.885], [0.11, 0.94], [0.058, 0.965], [0, 0.96]], { wobble: 0.012, flat: 0.72 });
await lathe('Sleeve', [[0, -0.135], [0.056, -0.138], [0.06, -0.125], [0.054, -0.03], [0.042, 0.03], [0, 0.05]], { sides: 16 });
await blob('Forearm', [[0, 0, -0.12, 0.034], [0, 0, -0.16, 0.034], [0, 0, -0.2, 0.031], [0, 0, -0.24, 0.028], [0, 0.004, -0.285, 0.037], [0, 0.03, -0.275, 0.018]], 7, 320);
await lathe('Watch', [[0, -0.252], [0.034, -0.252], [0.037, -0.247], [0.037, -0.226], [0.034, -0.221], [0, -0.221]], { sides: 14 });
for (const name of ['Sleeve', 'Forearm', 'Watch']) await reshape(name, [1, 1, 1.2], name === 'Sleeve' ? 0 : 0.17); // The forearm turns at the elbow.
await lathe('Thigh', [[0, -0.31], [0.05, -0.3], [0.07, -0.25], [0.075, -0.15], [0.082, -0.03], [0.072, 0.04], [0, 0.05]], { sides: 14, wobble: 0.02 });
await lathe('Shin', [[0, -0.232], [0.074, -0.235], [0.078, -0.215], [0.066, -0.1], [0.07, 0], [0.052, 0.05], [0, 0.06]], { sides: 14, wobble: 0.02 });
await blob('Trainer', [[0, -0.018, -0.008, 0.052], [0, 0.03, -0.012, 0.05], [0, 0.08, -0.02, 0.042]], 8, 320);

// The lantern hangs from its ring, so its origin is the handle.
await lathe('LanternFrame', [[0, -0.02], [0.018, -0.025], [0.03, -0.05], [0.075, -0.07], [0.075, -0.082], [0, -0.084]], { sides: 12 });
await lathe('LanternBase', [[0, -0.2], [0.07, -0.2], [0.075, -0.215], [0.06, -0.23], [0, -0.23]], { sides: 12 });
await lathe('LanternGlow', [[0, -0.084], [0.05, -0.086], [0.062, -0.14], [0.05, -0.198], [0, -0.2]], { sides: 12 });

// Clouds: Nubi's outline (three bumps, flat belly), blown as one piece of glass.
await blob('CloudMain', [[-0.95, 0, 0.62, 0.62], [-0.25, 0.05, 1.05, 0.88], [0.7, 0, 0.8, 0.74], [1.25, 0, 0.5, 0.48], [0.1, 0, 0.5, 0.62], [-0.2, 0.42, 0.62, 0.5], [0.35, -0.4, 0.6, 0.5]], 55, 3600);
await blob('CloudSmallA', [[-0.42, 0, 0.3, 0.3], [0, 0.04, 0.46, 0.4], [0.42, 0, 0.32, 0.3], [0.1, 0, 0.22, 0.28]], 35, 1000);
await blob('CloudSmallB', [[-0.3, 0, 0.26, 0.27], [0.12, 0, 0.36, 0.34], [0.5, 0.05, 0.24, 0.22]], 30, 800);

// The bucket that appears inside the main cloud.
await lathe('Bucket', [[0, 0], [0.24, 0], [0.26, 0.02], [0.36, 0.52], [0.395, 0.53], [0.395, 0.57], [0.35, 0.57], [0.335, 0.53], [0.245, 0.05], [0, 0.05]], { sides: 28 });

/** Boxes ([x, y, z, width, depth, height, turn]) joined into one hard-edged piece. */
function boxes(name, list) {
  const parts = list.map(([x, y, z, w, d, h, turn = 0]) => {
    bpy.ops.mesh.primitive_cube_add({ size: 1, location: [x, y, z], rotation: [turn, 0, 0] });
    C.object.scale = [w, d, h];
    return C.object;
  });
  bpy.ops.object.select_all({ action: 'DESELECT' });
  for (const part of parts) part.select_set(true);
  C.view_layer.objects.active = parts[0];
  bpy.ops.object.join();
  C.object.name = name; C.object.data.name = name;
  bpy.ops.object.transform_apply({ location: true, rotation: true, scale: true });
}

// Round trees, bushes, tufts and rocks. Roots and walls start below zero because the ground curves away.
await lathe('Trunk', [[0, -0.12], [0.2, -0.12], [0.13, 0.02], [0.085, 0.14], [0.072, 0.35], [0.08, 0.6], [0, 0.62]], { sides: 12, wobble: 0.16 });
await blob('Crown', [[0, 0, 0.92, 0.42], [0.2, 0.08, 0.84, 0.3], [-0.2, 0.05, 0.86, 0.3], [0.02, -0.2, 0.86, 0.3], [0.04, 0.05, 1.12, 0.28]], 40, 700);
await blob('Bush', [[0, 0, 0.12, 0.24], [0.24, 0.02, 0.08, 0.18], [-0.22, 0.04, 0.08, 0.18], [0.04, 0.12, 0.1, 0.18]], 32, 420);
await blob('Rock', [[0, 0, 0.03, 0.13], [0.08, 0.03, 0.02, 0.1]], 24, 120);
{
  const positions = [], indices = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + 0.3, lean = 0.05 + 0.03 * (i % 2), h = 0.15 + 0.05 * (i % 3), c = Math.cos(a), s = Math.sin(a), n = positions.length / 3;
    positions.push(c * 0.015 - s * 0.022, s * 0.015 + c * 0.022, -0.02, c * 0.015 + s * 0.022, s * 0.015 - c * 0.022, -0.02, c * (lean + 0.03), s * (lean + 0.03), h, c * -0.01, s * -0.01, -0.02);
    indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 3, n, n + 2);
  }
  await ba.mesh.from_buffers({ name: 'Tuft', positions, indices });
}

// The cottage. Its door faces +Y.
const W = 0.52, DEEP = 0.42, EAVE = 0.72, RIDGE = 1.2;
await ba.mesh.from_buffers({
  name: 'HouseWall',
  positions: [-W, DEEP, -0.15, W, DEEP, -0.15, W, DEEP, EAVE, 0, DEEP, RIDGE, -W, DEEP, EAVE, -W, -DEEP, -0.15, W, -DEEP, -0.15, W, -DEEP, EAVE, 0, -DEEP, RIDGE, -W, -DEEP, EAVE],
  indices: [0, 2, 1, 0, 4, 2, 4, 3, 2, 5, 6, 7, 5, 7, 9, 9, 7, 8, 1, 2, 7, 1, 7, 6, 0, 5, 9, 0, 9, 4],
});
for (const p of D.objects.get('HouseWall').data.polygons) p.use_smooth = false;
const slope = Math.hypot(W, RIDGE - EAVE), pitch = Math.atan2(RIDGE - EAVE, W);
{
  // Two slabs that overhang the walls, meeting at the ridge.
  const slabs = [1, -1].map((sign) => {
    bpy.ops.mesh.primitive_cube_add({ size: 1, location: [sign * (W / 2 + 0.045), 0, (EAVE + RIDGE) / 2 + 0.0], rotation: [0, sign * pitch, 0] });
    C.object.scale = [slope + 0.17, DEEP * 2 + 0.2, 0.075];
    return C.object;
  });
  bpy.ops.object.select_all({ action: 'DESELECT' });
  for (const slab of slabs) slab.select_set(true);
  C.view_layer.objects.active = slabs[0];
  bpy.ops.object.join();
  C.object.name = 'HouseRoof'; C.object.data.name = 'HouseRoof';
  bpy.ops.object.transform_apply({ location: true, rotation: true, scale: true });
}
const beam = 0.07;
boxes('HouseWood', [
  [-W, DEEP, 0.28, beam, beam, 0.88], [W, DEEP, 0.28, beam, beam, 0.88], [-W, -DEEP, 0.28, beam, beam, 0.88], [W, -DEEP, 0.28, beam, beam, 0.88],
  [0, DEEP, EAVE, W * 2, beam, beam], [0, -DEEP, EAVE, W * 2, beam, beam],
  [-0.19, DEEP + 0.01, 0.22, 0.05, 0.06, 0.66], [0.19, DEEP + 0.01, 0.22, 0.05, 0.06, 0.66], [0, DEEP + 0.01, 0.55, 0.43, 0.06, 0.05],
]);
boxes('HouseDoor', [[0, DEEP + 0.005, 0.2, 0.33, 0.03, 0.66]]);
boxes('HouseDark', [[W, 0, 0.4, 0.03, 0.26, 0.24], [-W, 0, 0.4, 0.03, 0.26, 0.24], [0, DEEP + 0.005, 0.92, 0.14, 0.03, 0.13]]);
boxes('HouseStone', [[0.26, -0.18, 1.16, 0.18, 0.18, 0.42], [0.26, -0.18, 1.38, 0.23, 0.23, 0.06]]);

// The market stall.
boxes('StallWood', [
  [-0.34, 0.24, 0.35, 0.06, 0.06, 0.95], [0.34, 0.24, 0.35, 0.06, 0.06, 0.95], [-0.34, -0.24, 0.4, 0.06, 0.06, 1.05], [0.34, -0.24, 0.4, 0.06, 0.06, 1.05],
  [0, 0.24, 0.12, 0.7, 0.05, 0.4], [-0.34, 0, 0.12, 0.05, 0.5, 0.4], [0.34, 0, 0.12, 0.05, 0.5, 0.4], [0, 0.22, 0.34, 0.8, 0.2, 0.05],
]);
boxes('StallCloth', [[0, 0, 0.9, 0.88, 0.72, 0.06, -0.2], [0, 0.35, 0.79, 0.88, 0.03, 0.12]]);

/** Upright or lying cylinders ([x, y, z, radius, length, axis]) joined into one piece. */
function rods(name, list, sides = 12) {
  const turns = { x: [0, Math.PI / 2, 0], y: [Math.PI / 2, 0, 0], z: [0, 0, 0] };
  const parts = list.map(([x, y, z, radius, depth, axis = 'z']) => {
    bpy.ops.mesh.primitive_cylinder_add({ vertices: sides, radius, depth, location: [x, y, z], rotation: turns[axis] });
    return C.object;
  });
  bpy.ops.object.select_all({ action: 'DESELECT' });
  for (const part of parts) part.select_set(true);
  C.view_layer.objects.active = parts[0];
  bpy.ops.object.join();
  C.object.name = name; C.object.data.name = name;
  bpy.ops.object.transform_apply({ location: true, rotation: true, scale: true });
}

// The bank (Finanzas): steps, four columns and a pediment with a coin. Its door faces +Y.
boxes('BankStone', [[0, 0, -0.03, 1.56, 1.2, 0.26], [0, 0.66, -0.07, 0.8, 0.22, 0.2], [0, -0.1, 0.46, 1.24, 0.8, 0.76], [0, 0, 0.9, 1.46, 1.08, 0.13]]);
rods('BankColumns', [-0.58, -0.22, 0.22, 0.58].flatMap((x) => [[x, 0.43, 0.47, 0.062, 0.74], [x, 0.43, 0.13, 0.085, 0.06], [x, 0.43, 0.81, 0.085, 0.06]]));
await ba.mesh.from_buffers({
  name: 'BankRoof',
  positions: [-0.79, 0.6, 0.96, 0.79, 0.6, 0.96, 0, 0.6, 1.38, -0.79, -0.6, 0.96, 0.79, -0.6, 0.96, 0, -0.6, 1.38],
  indices: [0, 2, 1, 3, 4, 5, 1, 2, 5, 1, 5, 4, 0, 3, 5, 0, 5, 2, 0, 1, 4, 0, 4, 3],
});
for (const p of D.objects.get('BankRoof').data.polygons) p.use_smooth = false;
boxes('BankDoor', [[0, 0.305, 0.38, 0.27, 0.03, 0.6]]);
boxes('BankWindows', [[-0.4, 0.305, 0.48, 0.17, 0.03, 0.3], [0.4, 0.305, 0.48, 0.17, 0.03, 0.3], [-0.625, -0.1, 0.48, 0.03, 0.3, 0.3], [0.625, -0.1, 0.48, 0.03, 0.3, 0.3]]);
rods('Coin', [[0, 0, 0, 0.13, 0.05, 'y']], 16);

// The gym (Sistema de Disciplina): a brick box with a barbell for a sign.
boxes('GymWall', [[0, 0, 0.41, 1.36, 1, 1.12]]);
boxes('GymTrim', [
  [0, 0, 0.99, 1.46, 1.1, 0.1], [0, 0.52, 0.62, 0.74, 0.07, 0.07], [-0.35, 0.52, 0.24, 0.06, 0.07, 0.76], [0.35, 0.52, 0.24, 0.06, 0.07, 0.76],
  [-0.42, 0, 1.12, 0.07, 0.07, 0.22], [0.42, 0, 1.12, 0.07, 0.07, 0.22],
]);
boxes('GymDoor', [[0, 0.51, 0.22, 0.64, 0.03, 0.76]]);
boxes('GymWindows', [[-0.53, 0.51, 0.52, 0.2, 0.03, 0.26], [0.53, 0.51, 0.52, 0.2, 0.03, 0.26], [-0.69, 0, 0.52, 0.03, 0.5, 0.26], [0.69, 0, 0.52, 0.03, 0.5, 0.26]]);
rods('BarbellBar', [[0, 0, 0, 0.028, 1.56, 'x']], 8);
rods('BarbellPlates', [-1, 1].flatMap((side) => [[side * 0.6, 0, 0, 0.23, 0.08, 'x'], [side * 0.69, 0, 0, 0.16, 0.07, 'x']]), 14);

// The laboratory (Pulse): a round white building with a dome, a mast and a light that turns.
await lathe('LabWall', [[0, -0.15], [0.62, -0.15], [0.62, 0.62], [0.67, 0.64], [0.67, 0.72], [0, 0.72]], { sides: 18 });
await lathe('LabDome', [[0, 0.7], [0.56, 0.7], [0.53, 0.86], [0.43, 1.02], [0.27, 1.13], [0.1, 1.175], [0, 1.18]], { sides: 18 });
boxes('LabTrim', [[0, 0.6, 0.2, 0.5, 0.2, 0.74], [0, 0.66, 0.6, 0.6, 0.3, 0.07], [0, 0, 1.24, 0.12, 0.12, 0.14]]);
boxes('LabDoor', [[0, 0.705, 0.18, 0.32, 0.03, 0.66]]);
boxes('LabWindows', [[0.605, 0.2, 0.36, 0.06, 0.24, 0.24], [-0.605, 0.2, 0.36, 0.06, 0.24, 0.24], [0.43, -0.44, 0.36, 0.24, 0.1, 0.24], [-0.43, -0.44, 0.36, 0.24, 0.1, 0.24]]);
rods('LabMast', [[0, 0, 1.45, 0.022, 0.4], [0, 0, 1.42, 0.02, 0.44, 'x'], [0, 0, 1.55, 0.02, 0.28, 'x']], 8);
await lathe('LabLight', [[0, -0.1], [0.07, -0.07], [0.1, 0], [0.07, 0.07], [0, 0.1]], { sides: 10 });

// The mailbox: its flag has the origin at the hinge.
rods('MailPost', [[0, 0, 0.24, 0.045, 0.78]], 8);
boxes('MailBody', [[0, 0, 0.72, 0.3, 0.5, 0.22]]);
rods('MailTop', [[0, 0, 0.82, 0.15, 0.5, 'y']], 14);
boxes('MailDoor', [[0, 0.255, 0.74, 0.22, 0.02, 0.2], [0, 0.275, 0.8, 0.07, 0.03, 0.03]]);
boxes('MailFlag', [[0, 0, 0.1, 0.025, 0.035, 0.24], [0, 0.055, 0.19, 0.025, 0.13, 0.09]]);

return D.objects.map((ob) => ({ name: ob.name, faces: ob.data.polygons.length }));
