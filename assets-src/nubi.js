// Models for the Nubi planet. Psychoscript for Baku: see README.md for the command. Z is up; 1 unit = 1 metre.
for (const ob of [...D.objects]) D.objects.remove(ob, { do_unlink: true });

const smooth = (ob) => { for (const p of ob.data.polygons) p.use_smooth = true; return ob; };

/** A closed body of revolution around Z from [radius, height] pairs; the ends sit on the axis. */
async function lathe(name, profile, { sides = 24, wobble = 0 } = {}) {
  const positions = [], indices = [];
  profile.forEach(([r, z], ring) => {
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const k = 1 + wobble * Math.sin(a * 3 + ring * 0.9) + wobble * 0.6 * Math.sin(a * 5 - ring);
      positions.push(Math.cos(a) * r * k, Math.sin(a) * r * k, z);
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

// The walker: a hooded traveller. A silhouette first, so every part is a simple closed shape.
await lathe('Coat', [[0, 0.2], [0.24, 0.2], [0.27, 0.23], [0.25, 0.34], [0.2, 0.5], [0.155, 0.64], [0.11, 0.72], [0, 0.74]], { wobble: 0.03 });
// The hood tapers to a tip that droops behind, so the direction reads from above. "Face" is the dark opening.
await blob('Hood', [[0, 0, 0.84, 0.17], [0, -0.07, 0.9, 0.135], [0, -0.14, 0.94, 0.095], [0, -0.21, 0.95, 0.062], [0, -0.27, 0.93, 0.04], [0, 0, 0.73, 0.13]], 12, 1100);
await blob('Face', [[0, 0.075, 0.83, 0.118]], 12, 300);
await lathe('Leg', [[0, -0.22], [0.055, -0.22], [0.062, -0.19], [0.045, -0.12], [0.045, 0.04], [0, 0.05]], { sides: 12 });
await lathe('Arm', [[0, -0.27], [0.035, -0.26], [0.042, -0.2], [0.05, -0.02], [0.035, 0.03], [0, 0.04]], { sides: 12 });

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

// Ground dressing: a rock, a glass reed and a lamp post.
await blob('Rock', [[0, 0, 0.06, 0.24], [0.16, 0.06, 0.04, 0.17], [-0.12, 0.1, 0.02, 0.15]], 40, 220);
await lathe('Reed', [[0, 0], [0.016, 0], [0.02, 0.2], [0.014, 0.42], [0.034, 0.5], [0.04, 0.56], [0.022, 0.63], [0, 0.65]], { sides: 7 });
await lathe('Post', [[0, 0], [0.09, 0], [0.09, 0.04], [0.035, 0.08], [0.028, 0.9], [0.05, 0.93], [0.05, 0.96], [0, 0.97]], { sides: 12 });
await lathe('Bulb', [[0, 0.96], [0.05, 0.965], [0.1, 1.04], [0.105, 1.12], [0.07, 1.2], [0, 1.23]], { sides: 16 });

return D.objects.map((ob) => ({ name: ob.name, faces: ob.data.polygons.length }));
