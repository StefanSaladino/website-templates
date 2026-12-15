"""Independent ARANCIA camera/physics test, Blender 4.2.22. See A05.2-ROADMAP.md."""

import bpy, bmesh, sys, json, argparse, math, gzip
import numpy as np
from pathlib import Path
from mathutils import Vector, Quaternion
from math import sin, cos, exp, radians

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("mode", choices=["bake", "render", "check"])
    p.add_argument("--out", required=True)
    p.add_argument("--frames", default="-21,1,6,12,24,30")
    p.add_argument("--samples", type=int, default=16)
    p.add_argument("--size", type=int, default=512)
    args = p.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    out = Path(args.out).resolve()
    out.mkdir(exist_ok=True, parents=True)
scene = bpy.context.scene
# Restrict this review to first impact. A longer emission at this
# resolution can overfill the glass. Recalibrate before adding the tail.
end = 30
tilt_period = 106
inlet = Vector((-0.025, 0, 0.198))


def ease(t):
    t = max(0, min(1, t))
    return t * t * (3 - 2 * t)


def active(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


# Units mm. Three large, softened pieces. Use the same pose curves on the
# actual FLIP obstacles and the rendered solids. Prescribed, not two-way.
def icepose(i, f):
    impact = max(0, f - 5)
    hit = sin(impact * 0.41) * exp(-impact * 0.081)
    pos = [(-1, 0, 29.4), (1.6 + 0.6 * hit, -1, 66.9), (-1.9 + 1.8 * hit, 1.1, 106.9)][
        i
    ]
    rot = [
        (0.018, 0.038, -0.23),
        (-0.06, -0.048 + 0.025 * hit, 0.39),
        (0.051 + 0.034 * hit, 0.115 + 0.075 * hit, -0.49 + 0.12 * hit),
    ][i]
    return Vector(pos), rot


def cubes(scale):
    pieces = []
    for i, dim in enumerate([(39, 40, 33), (42, 40, 34), (40, 42, 35)]):
        bpy.ops.mesh.primitive_cube_add(size=1)
        o = bpy.context.object
        o.name = "Chipped cube %d" % i
        o.dimensions = Vector(dim) * (0.001 * scale)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        m = o.modifiers.new("Wet edges", "BEVEL")
        m.width = 0.005 * scale
        m.segments = 6
        bpy.ops.object.modifier_apply(modifier=m.name)
        for v in o.data.vertices:
            x, y, z = v.co / (0.001 * scale)
            v.co += Vector(
                (
                    0.55 * sin(0.19 * y + 0.13 * z + i),
                    0.52 * cos(0.13 * z - 0.11 * x),
                    0.54 * sin(0.13 * x + 0.14 * y + i),
                )
            ) * (0.001 * scale)
        for poly in o.data.polygons:
            poly.use_smooth = True
        pieces.append(o)
    return pieces


def place(o, i, f, scale):
    pos, rot = icepose(i, f)
    o.location = pos * (0.001 * scale)
    o.rotation_euler = rot


def lathe_proxy():
    # Thick collision shell: inner surface closely follows the visual highball.
    # This is intentionally thicker externally than the glass render mesh to
    # reduce voxel leakage at a feasibility resolution.
    prof = [
        (0, -0.006),
        (0.049, -0.006),
        (0.049, 0.1325),
        (0.034, 0.1325),
        (0.0335, 0.064),
        (0.0321, 0.024),
        (0.0294, 0.012),
        (0, 0.011),
    ]
    n = 96
    vs = []
    rings = []
    for r, z in prof:
        if r == 0:
            rings.append([len(vs)])
            vs.append((0, 0, z))
        else:
            rings.append(list(range(len(vs), len(vs) + n)))
            vs.extend(
                (
                    r * math.cos(2 * math.pi * i / n),
                    r * math.sin(2 * math.pi * i / n),
                    z,
                )
                for i in range(n)
            )
    fs = []
    for x, y in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            if len(x) == 1:
                fs.append((x[0], y[j], y[i]))
            elif len(y) == 1:
                fs.append((x[i], x[j], y[0]))
            else:
                fs.append((x[i], x[j], y[j], y[i]))
    me = bpy.data.meshes.new("Thick liquid collision shell")
    me.from_pydata(vs, [], fs)
    me.update()
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("Simulation glass shell", me)
    scene.collection.objects.link(o)
    return o


def bake():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global scene
    scene = bpy.context.scene
    scene.gravity = (0, 0, -9.81)
    scene.render.fps = 30
    scene.frame_start = 1
    scene.frame_end = end
    ice = cubes(1)
    for i, o in enumerate(ice):
        for f in range(1, end + 1):
            place(o, i, f, 1)
            for prop in ["location", "rotation_euler"]:
                o.keyframe_insert(data_path=prop, frame=f)
    shell = lathe_proxy()
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=96, radius=0.048, depth=0.025, location=(0, 0, -0.0007)
    )
    floor = bpy.context.object
    for ob in [floor, shell, *ice]:
        active(ob)
        m = ob.modifiers.new("Wet boundary", "FLUID")
        m.fluid_type = "EFFECTOR"
        bpy.context.view_layer.update()
        m.effector_settings.surface_distance = 1.0
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=24, ring_count=16, radius=0.0042, location=inlet
    )
    emitter = bpy.context.object
    m = emitter.modifiers.new("Can aperture", "FLUID")
    m.fluid_type = "FLOW"
    bpy.context.view_layer.update()
    s = m.flow_settings
    s.flow_type = "LIQUID"
    s.flow_behavior = "INFLOW"
    s.use_initial_velocity = True
    for f, vx, vz in [
        (1, 0.16, -0.25),
        (9, 0.239, -0.36),
        (26, 0.252, -0.41),
        (41, 0.214, -0.33),
        (56, 0.243, -0.38),
        (71, 0.213, -0.36),
        (89, 0.23, -0.38),
        (99, 0.206, -0.35),
        (106, 0.135, -0.27),
    ]:
        s.velocity_coord = (vx, 0, vz)
        s.keyframe_insert(data_path="velocity_coord", frame=f)
    s.use_inflow = True
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.1))
    dom = bpy.context.object
    dom.dimensions = (0.12, 0.12, 0.24)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    m = dom.modifiers.new("Liquid", "FLUID")
    m.fluid_type = "DOMAIN"
    bpy.context.view_layer.update()
    d = m.domain_settings
    d.domain_type = "LIQUID"
    d.resolution_max = 144
    d.cache_type = "ALL"
    d.cache_directory = str(out / "cache")
    d.cache_frame_start = 1
    d.cache_frame_end = end
    d.use_mesh = True
    d.mesh_scale = 2
    d.timesteps_min = 3
    d.timesteps_max = 12
    d.time_scale = 0.60
    d.simulation_method = "FLIP"
    d.use_fractions = False
    d.use_diffusion = False
    d.surface_tension = 0
    d.flip_ratio = 0.90
    scene.frame_set(1)
    active(dom)
    bpy.ops.wm.save_as_mainfile(filepath=str(out / "test.blend"))
    result = bpy.ops.fluid.bake_all()
    if "FINISHED" not in result:
        raise RuntimeError("Incomplete bake")


if __name__ == "__main__" and args.mode == "bake":
    bake()


def surface(f):
    # Mantaflow .bobj stores coordinates normalized by the longest domain
    # dimension. Convert to mm relative to the table (domain centre z=100).
    b = gzip.open(out / "cache/mesh" / ("fluid_mesh_%04d.bobj.gz" % f)).read()
    n = int.from_bytes(b[:4], "little")
    v = np.frombuffer(b, "<f4", n * 3, 4).reshape(n, 3) * 240.0 + [0.0, 0.0, 100.0]
    off = 8 + n * 24
    count = int.from_bytes(b[off : off + 4], "little")
    tri = np.frombuffer(b, "<i4", count * 3, off + 4).reshape(count, 3)
    return v, tri


def inspect(v, tri):
    x, y, z = v[tri].transpose(1, 0, 2)
    ml = abs((x * np.cross(y, z)).sum()) / 6000
    radius = np.interp(v[:, 2], [11, 24, 64, 132.5], [29.4, 32.1, 33.5, 34.0])
    leak = ((v[:, 2] < 130) & (np.linalg.norm(v[:, :2], axis=1) > radius + 2)) | (
        v[:, 2] < 9
    )
    return {
        "ml": round(ml, 2),
        "outside": int(leak.sum()),
        "min_z": round(float(v[:, 2].min()), 2),
    }


def solid(v, tri, material):
    me = bpy.data.meshes.new("Free surface")
    me.vertices.add(len(v))
    me.vertices.foreach_set(
        "co", np.ascontiguousarray(v * 0.01, dtype=np.float32).ravel()
    )
    me.loops.add(tri.size)
    me.loops.foreach_set("vertex_index", tri.ravel())
    me.polygons.add(len(tri))
    me.polygons.foreach_set("loop_start", np.arange(0, tri.size, 3, dtype=np.int32))
    me.polygons.foreach_set("use_smooth", np.ones(len(tri), bool))
    me.update(calc_edges=True)
    ob = bpy.data.objects.new("Actual FLIP mesh", me)
    scene.collection.objects.link(ob)
    me.materials.append(material)
    return ob


def optics(material):
    tree = material.node_tree
    nodes = tree.nodes

    def link(a, b):
        tree.links.new(a, b)

    def op(kind, a, b):
        n = nodes.new("ShaderNodeMath")
        n.operation = kind
        for i, v in enumerate([a, b]):
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                link(v, n.inputs[i])
        return n.outputs[0]

    def noise(coord, scale, depth, warp):
        n = nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = depth
        n.inputs["Distortion"].default_value = warp
        link(coord, n.inputs["Vector"])
        return n.outputs[0]

    bs = nodes.get("Principled BSDF")
    co = nodes.new("ShaderNodeTexCoord").outputs["Generated"]
    # Sparse soft fracture seams within clear ice. Use the object coordinates
    # to make frosted areas and trapped inclusions travel with each piece.
    clouds = noise(co, 3.8, 5, 0.57)
    grain = noise(co, 65, 3, 0.12)
    veins = nodes.new("ShaderNodeTexVoronoi")
    veins.feature = "DISTANCE_TO_EDGE"
    veins.inputs["Scale"].default_value = 3.1
    link(co, veins.inputs["Vector"])
    seam = op("MAXIMUM", 0, op("SUBTRACT", 1, op("MULTIPLY", veins.outputs[0], 43)))
    mist = op("MAXIMUM", 0, op("SUBTRACT", op("MULTIPLY", clouds, 1.9), 0.83))
    white = op(
        "ADD", op("MULTIPLY", mist, op("ADD", 0.67, op("MULTIPLY", seam, 1.4))), 0.062
    )
    link(op("MAXIMUM", 0.2, op("SUBTRACT", 1, white)), bs.inputs["Transmission Weight"])
    link(op("ADD", 0.058, op("MULTIPLY", white, 0.38)), bs.inputs["Roughness"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.23
    bump.inputs["Distance"].default_value = 0.012
    link(
        op(
            "ADD",
            clouds,
            op("ADD", op("MULTIPLY", grain, 0.17), op("MULTIPLY", seam, 0.034)),
        ),
        bump.inputs["Height"],
    )
    link(bump.outputs["Normal"], bs.inputs["Normal"])
    bs.inputs["Base Color"].default_value = (0.82, 0.91, 0.99, 1)


def studio(size, samples):
    for o in scene.objects:
        if o.name.startswith(
            ("Filled benchmark", "Benchmark bubble", "Optical cavity", "Ice | ")
        ):
            o.hide_render = True
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    scene.render.use_persistent_data = True
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 18
    scene.cycles.transmission_bounces = 16
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 5
    scene.cycles.sample_clamp_indirect = 3
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.085
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.27
    for name, energy in [
        ("Back transmission", 16),
        ("Left tall softbox", 41),
        ("Top white softbox", 15),
        ("Right strip", 20),
        ("Red set wash", 85),
    ]:
        o = scene.objects[name]
        o.data.energy = energy
    back = scene.objects["Back transmission"]
    back.visible_glossy = False
    back.visible_transmission = False
    back.data.size = 1.0
    back.data.size_y = 1.6
    back.data.color = (1, 0.51, 0.25)
    back.location = (-0.25, 1.7, 0.76)
    back.rotation_euler = (
        (Vector((0, 0, 0.72)) - back.location).to_track_quat("-Z", "Y").to_euler()
    )
    scene.objects["Right strip"].data.size = 0.23
    scene.objects["Left tall softbox"].data.size = 0.55
    excluded = bpy.data.collections.new("Flags on stage")
    excluded.objects.link(scene.objects["Seamless burgundy cyclorama"])
    excluded.collection_objects[0].light_linking.link_state = "EXCLUDE"

    def strip(name, loc, target, energy, color, width, height):
        light = bpy.data.lights.new(name, "AREA")
        light.shape = "RECTANGLE"
        light.size = width
        light.size_y = height
        light.color = color
        light.energy = energy
        o = bpy.data.objects.new(name, light)
        scene.collection.objects.link(o)
        o.location = loc
        o.rotation_euler = (
            (Vector(target) - o.location).to_track_quat("-Z", "Y").to_euler()
        )
        o.visible_camera = False
        if name in ("Foot light", "Right edge", "Left edge"):
            o.light_linking.receiver_collection = excluded
        return o

    strip(
        "Left edge", (-1.25, 0.62, 1.09), (0, 0, 0.9), 11, (1, 0.84, 0.74), 0.125, 2.85
    )
    strip("Right edge", (1.2, 0.98, 1.2), (0, 0, 0.8), 13, (1, 0.93, 0.89), 0.18, 2.75)
    strip(
        "Foot light",
        (0, 0.81, 0.084),
        (0, 0, 0.084),
        0.43,
        (1, 0.51, 0.15),
        1.24,
        0.066,
    )
    strip("Narrow key", (-1.1, -2.7, 1.6), (0, 0, 1), 21, (1, 0.88, 0.68), 0.17, 2.95)
    strip(
        "Label bounce", (-0.55, -1.89, 2.38), (-1, 0, 2), 7, (1, 0.96, 0.92), 1.25, 0.51
    )
    floor = bpy.data.materials["Burgundy lacquer"].node_tree.nodes.get(
        "Principled BSDF"
    )
    floor.inputs["Base Color"].default_value = (0.077, 0.004, 0.006, 1)
    floor.inputs["Roughness"].default_value = 0.48
    floor.inputs["Specular IOR Level"].default_value = 0.06
    floor.inputs["Emission Color"].default_value = (0.052, 0.0028, 0.0044, 1)
    floor.inputs["Emission Strength"].default_value = 0.76
    ice = bpy.data.materials["Irregular wet ice"]
    it = ice.node_tree
    bs = it.nodes.get("Principled BSDF")
    bs.inputs["Transmission Weight"].default_value = 0.958
    bs.inputs["Base Color"].default_value = (0.88, 0.964, 1, 1)
    # Clear cores, milky fracture planes. Soften the high frequency normals.
    for n in it.nodes:
        if n.type == "BUMP":
            n.inputs["Strength"].default_value = 0.16
    optics(ice)
    juice = bpy.data.materials["Blood orange | transmissive liquid"]
    bs = juice.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = (1, 0.20, 0.018, 1)
    bs.inputs["Transmission Weight"].default_value = 0.733
    bs.inputs["Roughness"].default_value = 0.068
    for n in juice.node_tree.nodes:
        if n.type == "VOLUME_ABSORPTION":
            n.inputs["Density"].default_value = 2.6
            n.inputs["Color"].default_value = (0.99, 0.14, 0.018, 1)
    # Micro ripples move with the stream, leaving the solved silhouette intact.
    jt = juice.node_tree
    tex = jt.nodes.new("ShaderNodeTexNoise")
    tex.inputs["Scale"].default_value = 26
    tex.inputs["Detail"].default_value = 2.5
    coords = jt.nodes.new("ShaderNodeTexCoord")
    mapping = jt.nodes.new("ShaderNodeMapping")
    mapping.name = "Downstream"
    jt.links.new(coords.outputs["Object"], mapping.inputs["Vector"])
    jt.links.new(mapping.outputs[0], tex.inputs["Vector"])
    ripple = jt.nodes.new("ShaderNodeBump")
    ripple.inputs["Strength"].default_value = 0.12
    ripple.inputs["Distance"].default_value = 0.009
    jt.links.new(tex.outputs["Fac"], ripple.inputs["Height"])
    jt.links.new(ripple.outputs[0], bs.inputs["Normal"])
    return ice, juice


def render():
    ice, juice = studio(args.size, args.samples)
    pieces = cubes(10)
    for ob in pieces:
        ob.data.materials.append(ice)
    root = scene.objects["ARANCIA | rigid can rig"]
    nozzle = next(o for o in root.children if o.type == "EMPTY" and "inlet" in o.name)
    cam = scene.camera
    records = {}
    (out / "frames").mkdir(exist_ok=True)
    selected = (
        range(-21, end + 1)
        if args.frames == "all"
        else [int(n) for n in args.frames.split(",")]
    )
    for f in selected:
        if not -21 <= f <= end:
            raise ValueError("Outside the impact study")
        for i, ob in enumerate(pieces):
            place(ob, i, f, 10)
        ob = None
        if f >= 1:
            v, tri = surface(f)
            records[f] = inspect(v, tri)
            ob = solid(v, tri, juice)
            juice.node_tree.nodes["Downstream"].inputs["Location"].default_value[2] = (
                0.085 * f
            )
        else:
            records[f] = {"lead_in": True}
        # The can pivots about its actual opening during the pour.
        lead = 1 - ease((f + 21) / 22)
        tilt = 103 + 10 * ease((f - 1) / tilt_period) + 0.55 * sin(f * 0.18) - lead * 48
        root.rotation_quaternion = Quaternion((0, 1, 0), radians(tilt))
        approach = Vector((-0.16 * lead, 0, 0.63 * lead))
        root.location = (
            inlet * 10 - root.rotation_quaternion @ nozzle.location + approach
        )
        focus = Vector((-0.57, 0, 1.31))
        cam.location = Vector((-0.57, -6.36, 2.10))
        cam.rotation_euler = (focus - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.data.lens = 67
        bpy.context.view_layer.update()
        records[f]["nozzle_error_mm"] = (
            round((nozzle.matrix_world.translation - inlet * 10).length * 100, 6)
            if f >= 1
            else None
        )
        lowest = min(
            (child.matrix_world @ v.co).z
            for child in root.children
            if child.type == "MESH"
            for v in child.data.vertices
        )
        records[f]["can_above_rim_mm"] = round((lowest - 1.325) * 100, 3)
        if f >= 1 and (records[f]["nozzle_error_mm"] > 0.05 or lowest <= 1.325):
            raise RuntimeError("Can registration failed")
        print("FRAME", f, records[f], flush=True)
        scene.render.filepath = str(out / "frames" / ("%03d.png" % (f + 22)))
        bpy.ops.render.render(write_still=True)
        if ob:
            me = ob.data
            bpy.data.objects.remove(ob, do_unlink=True)
            bpy.data.meshes.remove(me)
    (out / "last-render.json").write_text(json.dumps(records, indent=2))


if __name__ == "__main__" and args.mode == "render":
    render()
if __name__ == "__main__" and args.mode == "check":
    report = {f: inspect(*surface(f)) for f in range(1, end + 1)}
    (out / "impact.json").write_text(json.dumps(report, indent=2))
    print(json.dumps(report))
    if any(r["outside"] or not 0 < r["ml"] < 210 for r in report.values()):
        raise RuntimeError("Inspect leakage or volume before continuing")
