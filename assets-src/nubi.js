// Models for the Nubi planet. Psychoscript for Baku: see README.md for the command. Z is up; 1 unit = 1 metre.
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
  if (now > triangles) await ba.mesh.decimate({ object: name, ratio: triangles / now });
  return smooth(ob);
}

// The traveller is Leo: messy dark hair, white T-shirt, light jeans, white trainers, black watch. A big head on a short
// body, so he reads from above. Legs hang from the hip and arms from the shoulder, so each origin is the joint.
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
for (let i = 0; i < 7; i++) lock((i - 3) * 0.3, 0.5 + 0.08 * (i % 2), [0.12, 0.45, -0.75], 0.1 + 0.02 * (i % 3), 0.036); // fringe
for (let i = 0; i < 9; i++) lock(i * 0.7, 1.0 + 0.12 * (i % 2), [0.35 * Math.sin(i * 2), 0.6, 0.02], 0.085 + 0.02 * (i % 3), 0.042); // crown
for (let i = 0; i < 11; i++) lock(1.15 + i * 0.4, 0.55 - 0.1 * (i % 2), [0, 0.1, -0.6], 0.085 + 0.012 * (i % 3), 0.042); // around
for (let i = 0; i < 9; i++) lock(1.5 + i * 0.41, 0.02 - 0.1 * (i % 2), [0, 0, -1.1], 0.1, 0.04); // sides and nape
bpy.ops.object.select_all({ action: 'DESELECT' });
for (const part of locks) part.select_set(true);
C.view_layer.objects.active = locks[0];
bpy.ops.object.join();
await lathe('Shirt', [[0, 0.37], [0.148, 0.37], [0.156, 0.385], [0.15, 0.5], [0.16, 0.63], [0.155, 0.7], [0.11, 0.752], [0.058, 0.775], [0, 0.77]], { wobble: 0.012, flat: 0.72 });
await lathe('Sleeve', [[0, -0.135], [0.056, -0.138], [0.06, -0.125], [0.054, -0.03], [0.042, 0.03], [0, 0.05]], { sides: 16 });
await blob('Forearm', [[0, 0, -0.12, 0.034], [0, 0, -0.16, 0.034], [0, 0, -0.2, 0.031], [0, 0, -0.24, 0.028], [0, 0.004, -0.285, 0.037], [0, 0.03, -0.275, 0.018]], 7, 320);
await lathe('Watch', [[0, -0.252], [0.034, -0.252], [0.037, -0.247], [0.037, -0.226], [0.034, -0.221], [0, -0.221]], { sides: 14 });
await lathe('Trouser', [[0, -0.36], [0.066, -0.362], [0.07, -0.35], [0.064, -0.28], [0.069, -0.17], [0.078, -0.03], [0.07, 0.03], [0, 0.04]], { sides: 16, wobble: 0.02 });
await blob('Trainer', [[0, -0.018, -0.388, 0.05], [0, 0.03, -0.392, 0.048], [0, 0.075, -0.4, 0.04]], 8, 320);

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

// Ground dressing: a rock, a blade of glass grass and a lamp post.
await blob('Rock', [[0, 0, 0.06, 0.24], [0.16, 0.06, 0.04, 0.17], [-0.12, 0.1, 0.02, 0.15]], 40, 220);
await lathe('Reed', [[0, 0], [0.013, 0], [0.021, 0.16], [0.019, 0.34], [0.011, 0.52], [0, 0.66]], { sides: 6 });
await lathe('Post', [[0, 0], [0.09, 0], [0.09, 0.04], [0.035, 0.08], [0.028, 0.9], [0.05, 0.93], [0.05, 0.96], [0, 0.97]], { sides: 12 });
await lathe('Bulb', [[0, 0.96], [0.05, 0.965], [0.1, 1.04], [0.105, 1.12], [0.07, 1.2], [0, 1.23]], { sides: 16 });

return D.objects.map((ob) => ({ name: ob.name, faces: ob.data.polygons.length }));
