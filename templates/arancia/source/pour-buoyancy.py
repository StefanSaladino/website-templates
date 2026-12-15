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
p.add_argument("--frames", default="-19,5,24,42,65,78,98")
p.add_argument("--size", type=int, default=512)
p.add_argument("--samples", type=int, default=12)
p.add_argument("--take", default="frames")
args = p.parse_args(sys.argv[sys.argv.index("--") + 1 :])
out = args.out.resolve()
dest = out / args.take
dest.mkdir(exist_ok=True, parents=True)
scene = bpy.context.scene
ice, juice = lab["studio"](args.size, args.samples)
scene.objects["Foot light"].data.energy = 0
back = scene.objects["Back transmission"]
back.visible_transmission = False
back.location = (0.145, 1.16, 0.57)
back.data.size = 0.79
back.data.size_y = 1.31
back.data.energy = 16
back.data.color = (1, 0.78, 0.59)
back.rotation_euler = (
    (Vector((0, 0, 0.65)) - back.location).to_track_quat("-Z", "Y").to_euler()
)
back.light_linking.receiver_collection = scene.objects[
    "Left edge"
].light_linking.receiver_collection
bs = juice.node_tree.nodes["Principled BSDF"]
bs.inputs["Transmission Weight"].default_value = 0.89
bs.inputs["Base Color"].default_value = (1, 0.31, 0.048, 1)
bs.inputs["Roughness"].default_value = 0.04
for node in juice.node_tree.nodes:
    if node.type == "VOLUME_ABSORPTION":
        node.inputs["Density"].default_value = 1.6
        node.inputs["Color"].default_value = (1, 0.18, 0.02, 1)
# Amber reflection card. Only refracted rays see the soft gradient.
gold = bpy.data.materials.new("Through the glass")
gold.use_nodes = True
nt = gold.node_tree
emit = nt.nodes.new("ShaderNodeEmission")
co = nt.nodes.new("ShaderNodeTexCoord")
dist = nt.nodes.new("ShaderNodeVectorMath")
dist.operation = "DISTANCE"
dist.inputs[1].default_value = (0.38, 0, 0.59)
nt.links.new(co.outputs["Generated"], dist.inputs[0])
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.interpolation = "EASE"
ramp.color_ramp.elements[0].color = (2.2, 0.73, 0.09, 1)
ramp.color_ramp.elements[1].position = 0.37
ramp.color_ramp.elements[1].color = (0.092, 0.014, 0.003, 1)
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
inlet = Vector((-0.25, 0, 1.98))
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
    m.width = 0.044
    m.segments = 7
    bpy.ops.object.modifier_apply(modifier=m.name)
    for face in o.data.polygons:
        face.use_smooth = True
    mod = o.modifiers.new("Broad planes", "WEIGHTED_NORMAL")
    mod.weight = 45
    o.data.materials.append(ice)
    pieces.append(o)

air = bpy.data.materials.new("Air inclusions")
air.use_nodes = True
bs = air.node_tree.nodes.get("Principled BSDF")
bs.inputs["Transmission Weight"].default_value = 0.76
bs.inputs["IOR"].default_value = 0.75
bs.inputs["Roughness"].default_value = 0.06
bs.inputs["Base Color"].default_value = (1, 0.80, 0.50, 1)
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


def foam(data):
    b = data["bubbles"]
    for dim, rot, c in zip(data["dims"], data["R"], data["p"]):
        q = np.abs((b[:, :3] - c) @ rot) - dim / 2 + 4.4
        b = b[np.linalg.norm(np.maximum(q, 0), axis=1) > 4.4 + b[:, 3]]
    if not len(b):
        return None
    v = (b[:, None, :3] + sv * b[:, 3, None, None]).reshape(-1, 3)
    tri = (st + np.arange(len(b))[:, None, None] * len(sv)).reshape(-1, 3)
    return lab["solid"](v, tri, air)


def camera(f):
    lead = 1 - ease((f + 19) / 20)
    back = ease((f - 66) / 15)
    leave = ease((f - 72) / 16)
    push = ease((f - 73) / 25)
    angle = (
        101
        + 10 * ease(f / 62)
        - lead * 49
        + 0.65 * sin(f * 0.17)
        - back * 43
        - leave * 25
    )
    root.rotation_quaternion = Quaternion((0, 1, 0), radians(angle))
    root.location = (
        inlet
        - root.rotation_quaternion @ nozzle.location
        + Vector((-0.21 * lead - 2.68 * leave, 0, 0.63 * lead + 1.16 * leave))
    )
    focus = Vector((-0.57, 0, 1.33)).lerp(Vector((0, 0, 0.69)), push)
    cam.location = Vector((-0.57, -6.54 + 0.45 * ease((f + 19) / 88), 2.17)).lerp(
        Vector((0, -3.85, 1.29)), push
    )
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
        (nozzle.matrix_world.translation - inlet).length * 100 if 1 <= f <= 72 else 0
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
for f in (range(-19, 99) if args.frames == "all" else map(int, args.frames.split(","))):
    records[f] = camera(f)
    data = np.load(out / f"frame{max(0,f):03d}.npz")
    surface = np.load(out / f"surface{max(0,f):03d}.npz")
    for o, c, R in zip(pieces, data["p"], data["R"]):
        o.location = Vector(c) * 0.01
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = Matrix(R.tolist()).to_quaternion()
    temp = []
    if len(surface["v"]):
        liquid = lab["solid"](surface["v"], surface["tri"], juice)
        liquid.name = "Jet and pool"
        juice.node_tree.nodes["Downstream"].inputs["Location"].default_value[2] = (
            0.11 * min(f, 76)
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
    scene.render.filepath = str(dest / f"{f+20:03d}.png")
    bpy.ops.render.render(write_still=True)
    for obj in temp:
        me = obj.data
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.meshes.remove(me)
(dest / "camera.json").write_text(json.dumps(records, indent=2))
