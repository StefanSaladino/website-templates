"""Render the saved highball dynamics in the original ARANCIA can studio."""

import sys, runpy, argparse, json
from pathlib import Path
from math import radians, sin
import numpy as np
import bpy
from mathutils import Matrix, Quaternion, Vector
from bpy_extras.object_utils import world_to_camera_view

lab = runpy.run_path(str(Path(__file__).with_name("pour-lab.py")))
ease = lab["ease"]
p = argparse.ArgumentParser()
p.add_argument("--out", type=Path, required=True)
p.add_argument("--frames", default="-23,10,18,61,108,116,120,122,130,168")
p.add_argument("--size", type=int, default=512)
p.add_argument("--samples", type=int, default=12)
p.add_argument("--take", default="frames")
p.add_argument(
    "--camera-only",
    action="store_true",
    help="Check camera framing, rim clearance and can alignment without rendering.",
)
args = p.parse_args(sys.argv[sys.argv.index("--") + 1 :])
out = args.out.resolve()
dest = out / args.take
dest.mkdir(exist_ok=True, parents=True)
scene = bpy.context.scene
ice, juice = lab["studio"](args.size, args.samples)
scene.cycles.adaptive_min_samples = 3
scene.cycles.adaptive_threshold = 0.105
scene.objects["Foot light"].data.energy = 0
back = scene.objects["Back transmission"]
back.visible_transmission = False
back.location = (0.145, 1.16, 0.57)
back.data.size = 0.79
back.data.size_y = 1.31
back.data.energy = 13
back.data.color = (1, 0.78, 0.59)
back.rotation_euler = (
    (Vector((0, 0, 0.65)) - back.location).to_track_quat("-Z", "Y").to_euler()
)
back.light_linking.receiver_collection = scene.objects[
    "Left edge"
].light_linking.receiver_collection
bs = juice.node_tree.nodes["Principled BSDF"]
bs.inputs["Transmission Weight"].default_value = 0.809
bs.inputs["Base Color"].default_value = (1, 0.235, 0.026, 1)
bs.inputs["Roughness"].default_value = 0.04
for node in juice.node_tree.nodes:
    if node.type == "VOLUME_ABSORPTION":
        node.inputs["Density"].default_value = 1.56
        node.inputs["Color"].default_value = (1, 0.36, 0.032, 1)
# Amber reflection card. Only refracted rays see the soft gradient.
gold = bpy.data.materials.new("Through the glass")
gold.use_nodes = True
nt = gold.node_tree
emit = nt.nodes.new("ShaderNodeEmission")
co = nt.nodes.new("ShaderNodeTexCoord")
dist = nt.nodes.new("ShaderNodeVectorMath")
dist.operation = "DISTANCE"
dist.inputs[1].default_value = (0.39, 0, 0.59)
nt.links.new(co.outputs["Generated"], dist.inputs[0])
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.interpolation = "EASE"
ramp.color_ramp.elements[0].color = (1.79, 0.685, 0.04, 1)
ramp.color_ramp.elements[1].position = 0.39
ramp.color_ramp.elements[1].color = (0.10, 0.017, 0.002, 1)
nt.links.new(dist.outputs["Value"], ramp.inputs[0])
nt.links.new(emit.outputs[0], nt.nodes.get("Material Output").inputs[0])
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.69, 0.53))
flag = bpy.context.object
flag.dimensions = (1.57, 0.003, 2.11)
flag.data.materials.append(gold)
flag.visible_camera = flag.visible_shadow = False
flag.visible_diffuse = flag.visible_glossy = False
# Shape the transmitted light. Keep an empty glass neutral.
path = nt.nodes.new("ShaderNodeLightPath")
select = nt.nodes.new("ShaderNodeMath")
select.operation = "GREATER_THAN"
select.inputs[1].default_value = 4
nt.links.new(path.outputs["Transmission Depth"], select.inputs[0])
shade = nt.nodes.new("ShaderNodeMixRGB")
shade.inputs[1].default_value = (0.168, 0.023, 0.011, 1)
nt.links.new(select.outputs[0], shade.inputs[0])
nt.links.new(ramp.outputs[0], shade.inputs[2])
nt.links.new(shade.outputs["Color"], emit.inputs["Color"])
scene.objects["Narrow key"].visible_glossy = False
floor = bpy.data.materials["Burgundy lacquer"].node_tree.nodes.get("Principled BSDF")
floor.inputs["Emission Strength"].default_value = 0.28
floor.inputs["Roughness"].default_value = 0.325
floor.inputs["Specular IOR Level"].default_value = 0.12
root = scene.objects["ARANCIA | rigid can rig"]
nozzle = next(o for o in root.children if o.type == "EMPTY" and "inlet" in o.name)
cam = scene.camera

glass = scene.objects["Highball hollow shell"]
# The mesh follows the same rounded shape and world transform used for
# displacement and collisions. Smooth the bevel but preserve planar faces.
pieces = []
for i, d in enumerate(np.load(out / "frame000.npz")["dims"]):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object
    o.name = f"Floating ice {i}"
    o.dimensions = Vector(d) * 0.01
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    m = o.modifiers.new("Melted edges", "BEVEL")
    m.width = 0.051
    m.segments = 9
    bpy.ops.object.modifier_apply(modifier=m.name)
    # Very small asymmetric melt and a shallow taper on each piece.
    for vert in o.data.vertices:
        pt = vert.co
        x, y, z = pt
        pt.x *= 0.987 + 0.035 * sin(24 * y + i * 1.55) * sin(15 * z - 3 * i)
        pt.y *= 0.986 + 0.042 * sin(29 * z + i) * sin(19 * x + 2 * i)
        pt.z *= 0.984 + 0.034 * sin(24 * x + i * 3) * sin(25 * y - i)
    o.data.update()
    for face in o.data.polygons:
        face.use_smooth = True
    mod = o.modifiers.new("Broad planes", "WEIGHTED_NORMAL")
    mod.weight = 45
    o.data.materials.append(ice)
    pieces.append(o)

air = bpy.data.materials.new("Air inclusions")
air.use_nodes = True
bs = air.node_tree.nodes.get("Principled BSDF")
bs.inputs["Transmission Weight"].default_value = 0.68
bs.inputs["IOR"].default_value = 0.75
bs.inputs["Roughness"].default_value = 0.06
bs.inputs["Base Color"].default_value = (1, 0.81, 0.50, 1)
bs.inputs["Emission Color"].default_value = (1, 0.575, 0.19, 1)
bs.inputs["Emission Strength"].default_value = 0.88
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1)
seed = bpy.context.object
sv = np.array([tuple(v.co) for v in seed.data.vertices])
st = np.array([tuple(face.vertices) for face in seed.data.polygons])
bpy.data.objects.remove(seed, do_unlink=True)


# Dome-shaped droplets follow the tapered glass wall and catch the strip lights.
def dew():
    rand = np.random.default_rng(331)
    wet = bpy.data.materials.new("Condensation")
    wet.use_nodes = True
    shader = wet.node_tree.nodes["Principled BSDF"]
    shader.inputs["Transmission Weight"].default_value = 0.985
    shader.inputs["Roughness"].default_value = 0.031
    shader.inputs["IOR"].default_value = 1.333
    count = 470
    a = rand.uniform(-1.57, 1.57, count)
    z = rand.uniform(11, 123, count)
    rad = np.interp(z, [9.5, 23, 62, 118, 129.5], [35.4, 36.1, 36.8, 37.1, 37])
    size = 0.14 + rand.random(count) ** 4 * 0.92
    size[:14] = rand.uniform(1.08, 1.54, 14)
    tang = np.stack((np.cos(a), np.sin(a), np.zeros_like(a)), axis=1)
    normal = np.stack((np.sin(a), -np.cos(a), np.zeros_like(a)), axis=1)
    center = normal * (rad - 0.02)[:, None]
    center[:, 2] = z
    dv = center[:, None, :] + size[:, None, None] * (
        tang[:, None, :] * sv[None, :, 0:1]
        + 0.72 * normal[:, None, :] * sv[None, :, 1:2]
        + (sv[None, :, 2:3] * rand.uniform(0.93, 1.34, count)[:, None, None])
        * np.array([0, 0, 1])
    )
    faces = (st + np.arange(count)[:, None, None] * len(sv)).reshape(-1, 3)
    obj = lab["solid"](dv.reshape(-1, 3), faces, wet)
    obj.name = "Dew on the outside of the highball"


dew()

# Pale air seams and clusters of trapped pin bubbles, in local ice space.
# Each gets its own orientation. The optical detail remains inside the ice.
frost = air.copy()
frost.name = "Ice fissures"
fs = frost.node_tree.nodes.get("Principled BSDF")
fs.inputs["Emission Color"].default_value = (0.78, 0.91, 1, 1)
fs.inputs["Emission Strength"].default_value = 0.26
fs.inputs["Base Color"].default_value = (0.78, 0.92, 1, 1)
fs.inputs["Transmission Weight"].default_value = 0.77
fs.inputs["Roughness"].default_value = 0.24
for i, piece in enumerate(pieces):
    rand = np.random.default_rng(84 + i)
    clouds = []
    for _ in range(3):
        pos = rand.uniform(-4, 4, 3)
        axis = rand.normal(size=3)
        axis /= np.linalg.norm(axis)
        basis = np.array(Vector(axis).to_track_quat("X", "Z").to_matrix())
        for j in range(3):
            width = rand.uniform(1.25, 4)
            shaped = sv * [width, 0.084, 0.27 * width]
            shaped[:, 1] += 0.16 * np.sin(shaped[:, 0] * 2.1)
            clouds.append(pos + shaped @ basis.T + rand.normal(0, 0.69, 3))
        for _ in range(12):
            clouds.append(
                pos
                + axis * rand.uniform(-3.8, 3.8)
                + rand.normal(0, 0.69, 3)
                + sv * rand.uniform(0.09, 0.38)
            )
    tri = (st + np.arange(len(clouds))[:, None, None] * len(sv)).reshape(-1, 3)
    crystal = lab["solid"](np.vstack(clouds), tri, frost)
    crystal.name = "Fissures in ice"
    crystal.parent = piece
    crystal.visible_shadow = False
# IOR at the wet side is much closer to the juice than to air. Blend the
# normals of the thin internal gap optically, using a liquid vertex mask.
it = ice.node_tree
ibs = it.nodes["Principled BSDF"]
pos = it.nodes.new("ShaderNodeNewGeometry")
split = it.nodes.new("ShaderNodeSeparateXYZ")
it.links.new(pos.outputs["Position"], split.inputs[0])
index = it.nodes.new("ShaderNodeMapRange")
index.inputs[3].default_value = 1.18
index.inputs[4].default_value = 1.31
it.links.new(split.outputs["Z"], index.inputs[0])
it.links.new(index.outputs[0], ibs.inputs["IOR"])
# The fluid mesh cannot resolve the very thin meniscus at glass/ice
# contacts. Warm the wet faces there to avoid a dry white patch.
tint = it.nodes.new("ShaderNodeMapRange")
tint.inputs[1].default_value = 1.18
tint.inputs[2].default_value = 1.31
it.links.new(index.outputs[0], tint.inputs[0])
dye = it.nodes.new("ShaderNodeMixRGB")
dye.inputs[1].default_value = (0.94, 0.31, 0.088, 1)
dye.inputs[2].default_value = (0.82, 0.91, 0.99, 1)
it.links.new(tint.outputs[0], dye.inputs[0])
it.links.new(dye.outputs[0], ibs.inputs["Base Color"])
ibs.inputs["Emission Color"].default_value = (0.71, 0.89, 1, 1)
ibs.inputs["Emission Strength"].default_value = 0.017
jt = juice.node_tree
contact = jt.nodes.new("ShaderNodeAttribute")
contact.attribute_name = "Contact"
jbs = jt.nodes["Principled BSDF"]
ji = jt.nodes.new("ShaderNodeMapRange")
ji.inputs[3].default_value = 1.34
ji.inputs[4].default_value = 1.136
jt.links.new(contact.outputs["Fac"], ji.inputs[0])
jt.links.new(ji.outputs[0], jbs.inputs["IOR"])


def wet_ice(data, liquid, points):
    dist = np.full(len(points), 10.0, dtype=np.float32)
    for d, R, c in zip(data["dims"], data["R"], data["p"]):
        q = np.abs((points - c) @ R) - d / 2 + 5.1
        dist = np.minimum(dist, np.linalg.norm(np.maximum(q, 0), axis=1) - 5.1)
    values = np.clip((1.25 - dist) * 1.25, 0, 1).astype(np.float32)
    liquid.data.attributes.new("Contact", "FLOAT", "POINT").data.foreach_set(
        "value", values
    )


# Broken, mobile pearls along the meniscus. Derive their height from
# the wave field and pin the angular positions to the wet wall.
def foam(data):
    level = float(data["level"])
    b = data["bubbles"].copy()
    if level > 21:
        b[:, 3] *= 1.11
        rand = np.random.default_rng(115)
        a = rand.uniform(-3.12, 3.12, 330)
        r = (
            np.interp(level, [11, 24, 64, 132], [28, 32.1, 33.5, 33.8])
            - 0.95
            - rand.random(len(a)) ** 3 * 2.1
        )
        x, y = r * np.cos(a), r * np.sin(a)
        u, v = 12 + x / 3, 12 + y / 3
        i, j = u.astype(int), v.astype(int)
        w = data["wave"]
        surf = sum(
            w[j + q, i + p] * (1 - abs(u - i - p)) * (1 - abs(v - j - q))
            for q in [0, 1]
            for p in [0, 1]
        )
        size = (
            rand.uniform(0.28, 0.86, len(a))
            * ease((level - 21) / 18)
            * (0.7 + 0.3 * np.sin(7 * a + level * 0.037))
        )
        b = np.vstack([b, np.c_[x, y, level + surf + 0.22, size, np.zeros_like(size)]])
    for dim, rot, c in zip(data["dims"], data["R"], data["p"]):
        q = np.abs((b[:, :3] - c) @ rot) - dim / 2 + 5.1
        b = b[np.linalg.norm(np.maximum(q, 0), axis=1) > 5.1 + b[:, 3]]
    if not len(b):
        return None
    v = (b[:, None, :3] + sv * b[:, 3, None, None]).reshape(-1, 3)
    tri = (st + np.arange(len(b))[:, None, None] * len(sv)).reshape(-1, 3)
    return lab["solid"](v, tri, air)


def camera(f, lip):
    lead = 1 - ease((f + 23) / 24)
    back = ease((f - 105) / 25)
    leave = ease((f - 123) / 26)
    push = ease((f - 126) / 27)
    advance = ease((f + 23) / 117)
    angle = (
        99
        + 13.4 * ease(f / 100)
        - lead * 50
        + 0.97 * sin(f * 0.106)
        + 0.32 * sin(f * 0.25)
        - back * 37
        - leave * 29
    )
    root.rotation_quaternion = Quaternion(
        (0, 0, 1), radians(-4.2 * lead + 1.1 * sin(f * 0.088) + 7 * leave)
    ) @ Quaternion((0, 1, 0), radians(angle))
    inlet = Vector(lip) * 0.01
    root.location = (
        inlet
        - root.rotation_quaternion @ nozzle.location
        + Vector(
            (
                -0.147 * lead - 0.22 * sin(lead * 3.14159) - 2.58 * leave,
                0.27 * lead + 0.53 * leave,
                0.57 * lead + 1.48 * leave,
            )
        )
    )
    focus = Vector((-0.567 + 0.04 * advance, 0, 1.32)).lerp(Vector((0, 0, 0.69)), push)
    cam.location = Vector(
        (-0.61 + 0.18 * advance, -6.3 + 0.52 * advance, 2.27 + 0.13 * advance)
    ).lerp(Vector((0.08, -3.42, 1.48)), push)
    cam.rotation_euler = (focus - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 67
    bpy.context.view_layer.update()
    minz = min(
        (ch.matrix_world @ v.co).z
        for ch in root.children
        if ch.type == "MESH"
        for v in ch.data.vertices
    )
    gap = (minz - 1.325) * 100
    error = (
        (nozzle.matrix_world.translation - inlet).length * 100 if 1 <= f <= 120 else 0
    )
    bounds = np.array(
        [
            world_to_camera_view(scene, cam, glass.matrix_world @ Vector(v))[:2]
            for v in glass.bound_box
        ]
    )
    if minz < 1.325 or error > 0.01 or bounds.min() < 0 or bounds.max() > 1:
        raise RuntimeError(f"Check framing or geometry at {f}: {bounds} {gap} {error}")
    return dict(
        gap_mm=gap,
        inlet_error_mm=error,
        angle=angle,
        glass_min=bounds.min(0).tolist(),
        glass_max=bounds.max(0).tolist(),
    )


# --frames all includes the dry approach. Frame zero precedes emission.
records = {}
for f in (
    range(-23, 169) if args.frames == "all" else map(int, args.frames.split(","))
):
    data = np.load(out / f"frame{max(0,f):03d}.npz")
    records[f] = camera(f, data["lip"])
    if args.camera_only:
        data.close()
        continue
    index.inputs[1].default_value = float(data["level"]) * 0.01 - 0.042
    index.inputs[2].default_value = float(data["level"]) * 0.01 + 0.011
    surface = np.load(out / f"surface{max(0,f):03d}.npz")
    for o, c, R in zip(pieces, data["p"], data["R"]):
        o.location = Vector(c) * 0.01
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = Matrix(R.tolist()).to_quaternion()
    temp = []
    if len(surface["v"]):
        liquid = lab["solid"](surface["v"], surface["tri"], juice)
        liquid.name = "Jet and pool"
        wet_ice(data, liquid, surface["v"])
        juice.node_tree.nodes["Downstream"].inputs["Location"].default_value[2] = (
            0.24 * min(f, 123)
        )
        temp.append(liquid)
        drops = foam(data)
        if drops:
            temp.append(drops)
        splash = data["spray"]
        if len(splash):
            v = (
                splash[:, None, :3]
                + sv * splash[:, 6, None, None] * np.array([1, 1, 1.22])
            ).reshape(-1, 3)
            tri = (st + np.arange(len(splash))[:, None, None] * len(sv)).reshape(-1, 3)
            temp.append(lab["solid"](v, tri, juice))
    scene.render.filepath = str(dest / f"{f+24:03d}.png")
    bpy.ops.render.render(write_still=True)
    surface.close()
    data.close()
    for obj in temp:
        me = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.meshes.remove(me)
(dest / "camera.json").write_text(json.dumps(records, indent=2))
