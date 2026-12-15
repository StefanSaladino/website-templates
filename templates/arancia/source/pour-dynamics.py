"""Offline ARANCIA highball. SI units for rigid dynamics, mm for the fluid.

Free jets are represented by ballistic parcels. After impact, their volume
enters a height field. The mean level includes the displaced ice. MuJoCo
solves the six degrees of freedom of each piece with gravity, wall contact,
hydrostatic forces, drag and momentum transferred by hitting parcels.
"""

import argparse
from pathlib import Path
import json
import numpy as np
import mujoco as mj
from scipy.spatial.transform import Rotation
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes

ap = argparse.ArgumentParser()
ap.add_argument("out", type=Path)
ap.add_argument("--seed", type=int, default=21)
modes = ap.add_mutually_exclusive_group()
modes.add_argument(
    "--verify",
    action="store_true",
    help="check a complete simulation and surface cache",
)
modes.add_argument("--mesh", default=None, help="comma-separated frame numbers or all")
args = ap.parse_args()
out = args.out
out.mkdir(exist_ok=True, parents=True)
rng = np.random.default_rng(args.seed)
fps = 24
dt = 1 / 600
steps = round(1 / (fps * dt))
stop = 72
end = 98
rho = 1040.0
dims = np.array(
    [[30, 27, 23], [26, 26, 29], [28, 24, 27], [27, 31, 24], [28, 25, 28]], float
)
r = 4.4
z_wall = np.array([11, 11.9, 14.4, 24, 64, 128.5, 130.6, 131.9])
r_wall = np.array([26.5, 29.4, 31, 32.1, 33.5, 33.8, 33.9, 34.3])


def radius(z):
    return np.interp(z, z_wall, r_wall)


def text(v):
    return " ".join(f"{n:.10g}" for n in v)


def sdf(x, h):
    q = np.abs(x) - (h - r)
    return np.sqrt((np.maximum(q, 0) ** 2).sum(-1)) + np.minimum(0, q.max(-1)) - r


def hull(dim):
    # Minkowski sum of a box and sphere
    d = np.mgrid[-2:3, -2:3, -2:3].reshape(3, -1).T
    d = d[np.abs(d).max(1) == 2]
    return np.sign(d) * (dim / 2 - r) + r * d / np.linalg.norm(d, axis=1)[:, None]


def setup():
    walls = []
    assets = []
    bodies = []
    for i in range(32):
        a = i * 2 * np.pi / 32
        for z1, z2, r1, r2 in zip(
            [11, 14.4, 24, 64],
            [14.4, 24, 64, 133],
            [26.55, 30.8, 31.85, 33.25],
            [30.8, 31.85, 33.25, 33.55],
        ):
            slope = np.arctan2(r2 - r1, z2 - z1)
            ori = Rotation.from_euler("ZY", [a, slope]).as_quat(scalar_first=True)
            pos = np.array(
                [
                    (0.5 * (r1 + r2) + 3 * np.cos(slope)) * np.cos(a),
                    (0.5 * (r1 + r2) + 3 * np.cos(slope)) * np.sin(a),
                    (z1 + z2) * 0.5 - 3 * np.sin(slope),
                ]
            )
            walls.append(
                f'<geom type="box" pos="{text(pos*.001)}" size=".003 .00355 {(z2-z1)*.0005/np.cos(slope)+.00004}" quat="{text(ori)}"/>'
            )
    for i, dim in enumerate(dims):
        h = hull(dim)
        assets.append(f'<mesh name="m{i}" vertex="{text(h.flatten()*.001)}"/>')
        rot = Rotation.from_euler(
            "xyz", rng.uniform([-0.64, -0.74, -1.5], [0.64, 0.74, 1.5])
        ).as_quat(scalar_first=True)
        pos = np.array([(-1) ** i * 9, rng.uniform(-6, 6), 40 + 43 * i]) * 0.001
        bodies.append(
            f'<body pos="{text(pos)}" quat="{text(rot)}"><freejoint/><geom type="mesh" mesh="m{i}" density="917"/></body>'
        )
    xml = f"""<mujoco><option timestep="{dt}" solver="Newton" iterations="40" cone="elliptic"/>
    <default><geom solref=".004 1" solimp=".95 .99 .0003" friction=".095 .00007 .00001" condim="4"/></default>
    <asset>{''.join(assets)}</asset>
    <worldbody><geom type="plane" pos="0 0 .011" size=".2 .2 .01"/>{''.join(walls)}{''.join(bodies)}</worldbody></mujoco>"""
    model = mj.MjModel.from_xml_string(xml)
    data = mj.MjData(model)
    for _ in range(600):
        mj.mj_step(model, data)
    return model, data


# Displacement quadrature, stratified interior samples of the actual rounded shapes.
def samples():
    a = np.mgrid[-5:6, -5:6, -5:6].reshape(3, -1).T / 11
    points = []
    for dim in dims:
        q = a * dim
        points.append(q[sdf(q, dim * 0.5) < 0])
    return points


zc = np.linspace(11, 133, 2441)
cap = np.r_[0, np.cumsum(np.pi * radius((zc[1:] + zc[:-1]) * 0.5) ** 2 * 0.05)]


def hydro(p, R, wetvol, points, volumes, guess):
    heights = [x @ rot[2] + c[2] for c, rot, x in zip(p, R, points)]
    for _ in range(10):
        immersed = [np.clip(0.5 + (guess - h) * 0.4, 0.0, 1.0) for h in heights]
        displaced = np.array([l.mean() for l in immersed]) * volumes
        level = np.interp(wetvol + sum(displaced), cap, zc)
        if abs(level - guess) < 0.002:
            break
        guess = level
    centers = np.array(
        [
            c + rot @ (w @ x / max(w.sum(), 1e-9))
            for c, rot, w, x in zip(p, R, immersed, points)
        ]
    )
    return level, displaced, centers


def dynamics():
    model, data = setup()
    points = samples()
    volumes = model.body_mass[1:] * 1.0e9 / 917
    print("Ice volume mL", volumes.sum() / 1000)
    x = np.empty((0, 3))
    v = x.copy()
    weights = np.empty(0)
    hit = np.empty(0, bool)
    rest = np.empty(0, int)
    collected = emitted = 0.0
    level = 11.0
    trace = []
    yy, xx = np.mgrid[-36:37:3, -36:37:3]
    border = xx**2 + yy**2 > 33.5**2
    wave = np.zeros_like(xx, float)
    speed = wave.copy()
    spray = np.empty((0, 7))
    spray_rng = np.random.default_rng(13)
    bubbles = np.empty((0, 5))

    # Firing phases in seconds. The jet narrows as it accelerates, and its tail
    # pinches into detached packets during the return rotation.
    def inject(t, j):
        nonlocal x, v, weights, hit, emitted, rest
        q = min(1, t / 0.16, (stop / fps - t) / 0.22)
        q = max(q, 0) ** 0.74
        if q <= 0:
            return
        if t > stop / fps - 0.065 and (j // 5) % 2:
            return
        flux = (
            95e3
            * q
            * (
                1
                + 0.061 * np.sin(15 * t)
                + 0.051 * np.sin(47 * t + 0.2)
                + 0.025 * np.sin(83 * t + 1)
            )
        )
        u = np.array(
            [
                195 + 112 * q + 21 * np.sin(13 * t) + 10 * np.sin(38 * t),
                23 * np.cos(17 * t) - 13 * np.sin(27 * t),
                -540 - 405 * q - 48 * np.cos(28 * t),
            ]
        )
        a = np.arctan2(u[0], -u[2])
        n = max(1, int(9 * q))
        th = np.arange(n) * 2.39996323 + 4 * np.sin(12 * t) + 0.65 * np.cos(49 * t)
        rad = (
            np.sqrt(flux / (np.pi * np.linalg.norm(u)))
            * np.sqrt((np.arange(n) + 0.45) / n)
            * (1 + 0.076 * np.sin(3 * th + 51 * t))
        )
        offset = rad[:, None] * np.stack(
            (
                np.cos(th) * np.cos(a) * 0.91,
                np.sin(th) * 1.11,
                np.cos(th) * np.sin(a) * 0.91,
            ),
            axis=1,
        )
        launch = np.array([-25, 0, 198]) + offset
        x = np.vstack((x, launch))
        v = np.vstack((v, u + rng.normal(0, [4, 5, 10], (n, 3))))
        weights = np.r_[weights, np.full(n, flux * dt / n)]
        hit = np.r_[hit, np.zeros(n, bool)]
        rest = np.r_[rest, np.zeros(n, int)]
        emitted += flux * dt

    impulse = np.zeros((len(dims), 3))
    max_out = 0.0
    for j in range(end * steps + 1):
        t = j * dt
        p = data.xpos[1:] * 1000
        R = data.xmat[1:].reshape(-1, 3, 3)
        if j % steps == 0:
            level, _, _ = hydro(p, R, collected, points, volumes, level)
            f = j // steps
            a = np.vstack([hull(d) @ rr.T + c for d, rr, c in zip(dims, R, p)])
            outside = np.linalg.norm(a[:, :2], axis=1) - radius(a[:, 2])
            max_out = max(max_out, outside.max())
            if not collected:
                level = 11.0
            if abs(collected + weights.sum() - emitted) > 0.01:
                raise RuntimeError("Volume mismatch")
            if a[:, 2].max() > 133 or outside.max() > 1.0:
                raise RuntimeError("Ice outside", f, a[:, 2].max(), outside.max())
            trace.append(
                dict(
                    frame=f,
                    ml=round(collected * 0.001, 3),
                    in_flight_ml=round(weights.sum() * 0.001, 3),
                    level=round(float(level), 3),
                    top=round(float(a[:, 2].max()), 3),
                    ice_z=p[:, 2].round(3).tolist(),
                    bubbles=len(bubbles),
                )
            )
            np.savez(
                out / f"frame{f:03d}.npz",
                p=p,
                R=R,
                x=x,
                w=weights,
                level=level,
                wave=wave,
                spray=spray,
                bubbles=bubbles,
                dims=dims,
                hit=hit,
            )
            if f % 12 == 0:
                print(trace[-1], flush=True)
        if j == end * steps:
            break
        data.xfrc_applied[:] = 0
        force = data.xfrc_applied[1:, :3]
        torque = data.xfrc_applied[1:, 3:]
        vel = data.qvel.reshape(-1, 6)
        omega = (R @ vel[:, 3:, None]).squeeze(-1)
        # Hydrostatic wrench acts through each instantaneous centre of buoyancy.
        level, disp, centers = hydro(p, R, collected, points, volumes, level)
        force[:, 2] = disp * (rho * 9.81e-9)
        torque[:] = np.cross((centers - p) * 0.001, force)
        area = (volumes * 1.0e-9) ** (2 / 3)
        immersed = disp / volumes
        force[:] -= (
            immersed * area * rho * (np.linalg.norm(vel[:, :3], axis=1) * 1.8 + 0.1)
        )[:, None] * vel[:, :3]
        torque[:] -= (immersed * model.body_mass[1:] * 0.00013 * 7.0)[:, None] * omega
        if 0 < t < stop / fps:
            inject(t, j)
        if len(x):
            v[:, 2] -= 9810 * dt
            x += v * dt
            # Momentum exchange at the rounded ice surface. Keep the tangential
            # component so liquid runs off an edge instead of painting a cube.
            for i, (c, rot, dim) in enumerate(zip(p, R, dims)):
                ids = np.flatnonzero(np.abs(x[:, 2] - c[2]) < 25)
                if not len(ids):
                    continue
                local = (x[ids] - c) @ rot
                q = np.abs(local) - (dim / 2 - r)
                dst = (
                    np.sqrt((np.maximum(q, 0) ** 2).sum(1))
                    + np.minimum(0, q.max(1))
                    - r
                )
                inside = dst < 1.15
                if not inside.any():
                    continue
                ids = ids[inside]
                raw = np.maximum(q[inside], 0) * np.sign(local[inside])
                normal = (
                    raw
                    / np.maximum(1.0e-7, np.linalg.norm(raw, axis=1, keepdims=True))
                    @ rot.T
                )
                x[ids] += (1.17 - dst[inside, None]) * normal
                arm = x[ids] - c
                rel = v[ids] - vel[i, :3] * 1000 - np.cross(omega[i], arm)
                vn = np.minimum(0, (rel * normal).sum(1))
                delta = -1.08 * vn[:, None] * normal - 0.065 * (
                    rel - vn[:, None] * normal
                )
                first = ~hit[ids]
                scatter = rng.normal(size=(len(ids), 3))
                scatter -= normal * (scatter * normal).sum(1, keepdims=True)
                delta += scatter * (first * (-vn) * 0.34)[:, None]
                hit[ids] = True
                v[ids] += delta
                reaction = delta * (-rho * 1.0e-12 / dt) * weights[ids, None]
                force[i] += reaction.sum(0)
                torque[i] += np.cross(arm * 0.001, reaction).sum(0)
                impulse[i] += reaction.sum(0) * dt
            dist = np.linalg.norm(x[:, :2], axis=1)
            wall = (dist > radius(x[:, 2]) - 1.15) & (x[:, 2] < 132.5)
            if wall.any():
                nr = x[wall, :2] / dist[wall, None]
                x[wall, :2] = nr * (radius(x[wall, 2]) - 1.15)[:, None]
                v[wall, :2] -= (
                    nr * 1.19 * np.maximum(0, (v[wall, :2] * nr).sum(1, keepdims=True))
                )
                v[wall] *= 0.92
            height = level + map_coordinates(
                wave, [12 + x[:, 1] / 3, 12 + x[:, 0] / 3], order=1, mode="nearest"
            )
            # Resolve trapped film below parcel resolution as drainage.
            # Once a parcel stalls on the wet solids, let it drain through
            # interstices to the pool rather than piling up at a contact.
            rest += hit & (np.linalg.norm(v, axis=1) < 145)
            stalled = rest > np.clip(
                np.sqrt(np.maximum(0, x[:, 2] - height)) * 6, 14, 55
            )
            pool = (x[:, 2] <= np.maximum(11.65, height + 0.65)) | stalled
            if pool.any():
                collected += weights[pool].sum()
                # Downward momentum excites short gravity waves and entrains air.
                xy = x[pool, :2]
                ix, iy = np.rint(12 + xy / 3).astype(int).T
                down = np.clip(-v[pool, 2], 0, 2200)
                np.add.at(speed, (iy, ix), -down * weights[pool] * 0.00078)
                # Short secondary splashes from high-energy pool impacts.
                # These are surface detail and do not add to deposited volume.
                if level > 15 and level < 114:
                    impacts = (down > 920) & (spray_rng.random(len(ix)) < 0.027)
                    if impacts.any():
                        count = impacts.sum()
                        a = spray_rng.random(count) * np.pi * 2
                        radial = np.stack((np.cos(a), np.sin(a)), axis=1)
                        impulse_speed = down[impacts] * spray_rng.uniform(
                            0.15, 0.30, count
                        )
                        origin = xy[impacts] + radial * 3
                        velocity = radial * impulse_speed[:, None] * 0.66
                        spray = np.vstack(
                            (
                                spray,
                                np.c_[
                                    origin,
                                    np.full(count, level),
                                    velocity,
                                    impulse_speed,
                                    spray_rng.uniform(0.36, 1.18, count),
                                ],
                            )
                        )
                spawn = (rng.random(len(ix)) < 0.028) * (down > 270) * (level > 15)
                if spawn.any():
                    bxy = xy[spawn]
                    depth = rng.uniform(2, 14, len(bxy))
                    bubbles = np.vstack(
                        (
                            bubbles,
                            np.c_[
                                bxy,
                                level - depth,
                                rng.uniform(0.22, 0.84, len(bxy)),
                                rng.uniform(18, 62, len(bxy)),
                            ],
                        )
                    )
                rest = rest[~pool]
                x, v, hit, weights = x[~pool], v[~pool], hit[~pool], weights[~pool]
        if len(spray):
            spray[:, 5] -= 9810 * dt
            spray[:, :3] += spray[:, 3:6] * dt
            spray = spray[
                (spray[:, 2] > level)
                & (np.linalg.norm(spray[:, :2], axis=1) < radius(spray[:, 2]) - 1.3)
            ]
            for c, rot, dim in zip(p, R, dims):
                spray = spray[sdf((spray[:, :3] - c) @ rot, dim / 2) > spray[:, 6]]
        if len(bubbles):
            bubbles[:, 2] += bubbles[:, 4] * dt
            bubbles[:, 0] += dt * 5 * np.sin(t * 12 + 0.31 * bubbles[:, 2])
            bubbles = bubbles[
                (bubbles[:, 2] < level + 1.4)
                & (np.linalg.norm(bubbles[:, :2], axis=1) < radius(bubbles[:, 2]) - 1)
                & (bubbles[:, 2] > 12)
            ]
        # Linear damped waves with reflecting walls, zero-mean elevation.
        lap = np.zeros_like(wave)
        for axis in [0, 1]:
            for k in [-1, 1]:
                lap += np.where(
                    np.roll(border, k, axis), 0, np.roll(wave, k, axis) - wave
                )
        speed = (speed + dt * 280**2 / 9 * lap) * 0.984
        speed[border] = 0
        speed[~border] -= speed[~border].mean()
        wave += speed * dt
        np.clip(wave, -4.5, 4.5, out=wave)
        mj.mj_step(model, data)
    print("Integrated jet reaction N s", impulse, "max ice/wall deviation mm", max_out)
    (out / "summary.json").write_text(json.dumps(trace, indent=1))


# Sample a single closed free surface. Positive inside. Particle density
# lends the high speed jet cohesion while preserving small side lobes.
def mesh(f):
    data = np.load(out / f"frame{f:03d}.npz")
    particles, weights = data["x"], data["w"]
    level = float(data["level"])
    origin = np.array([-38, -38, 8])
    pitch = 1.0
    grid = np.zeros((77, 77, 198), np.float32)
    X, Y, Z = np.ogrid[-38:39.0, -38:39.0, 8:206.0]
    rad = np.hypot(X, Y)
    height = level + map_coordinates(
        data["wave"],
        [
            np.broadcast_to(12 + Y[:, :, 0] / 3, (77, 77)),
            np.broadcast_to(12 + X[:, :, 0] / 3, (77, 77)),
        ],
        order=3,
        mode="nearest",
    )
    height += 1.4 * np.exp(-np.maximum(0, radius(level) - rad[:, :, 0]) * 0.9)
    field = np.minimum(height[:, :, None] - Z, Z - 11.05).astype("f")
    if level < 11.1:
        field.fill(-20)
    if len(particles):
        raw = (particles - origin) / pitch
        lo = np.floor(raw).astype(int)
        frac = raw - lo
        for direction in np.ndindex(2, 2, 2):
            s = (lo + direction).T
            np.add.at(
                grid,
                tuple(s),
                weights * np.prod(np.where(direction, frac, 1 - frac), axis=1),
            )
        density = gaussian_filter(grid, 1.72)
        jet = (density - 0.40) * 5
        # Recover fine scattered droplets below the main jet kernel and
        # smoothly merge a short collar inside the opening during emission.
        if level < 90:
            mask = slice(0, 102)
            fine = gaussian_filter(grid[:, :, mask], 1.07)
            jet[:, :, mask] = np.maximum(jet[:, :, mask], (fine - 0.33) * 3.5)
        if 0 < f < stop:
            width = max(1.6, min(4.2, np.sqrt(weights[-1]) * 0.88))
            neck = np.sqrt((X + 25 - np.maximum(198 - Z, 0) * 0.31) ** 2 + Y**2)
            tube = np.minimum(width - neck, np.minimum(199.1 - Z, Z - 193.0))
            jet = np.maximum(jet, tube)
        field = np.maximum(field, jet)
    field = np.minimum(field, radius(Z) - rad - 0.04)
    field = np.minimum(field, Z - 11.02)
    # Cut immersed ice out of both the film and pool, leaving a narrow
    # optical transition between the two dielectric surfaces.
    for c, R, dim in zip(data["p"], data["R"], dims):
        lo = np.maximum(0, np.floor(c - origin - 26).astype(int))
        hi = np.minimum(field.shape, np.ceil(c - origin + 26).astype(int))
        sl = tuple(slice(a, b) for a, b in zip(lo, hi))
        local = (
            np.indices(tuple(hi - lo), dtype="f").transpose(1, 2, 3, 0)
            + lo
            + origin
            - c
        ) @ R
        field[sl] = np.minimum(field[sl], sdf(local, dim / 2) - 0.08)
    field = gaussian_filter(field.astype("f"), 0.57)
    if field.max() > 0:
        verts, tris, _, _ = marching_cubes(
            field, 0, gradient_direction="ascent", allow_degenerate=False
        )
        verts = verts + origin
        a, b, c = verts[tris].transpose(1, 0, 2)
        volume = (a * np.cross(b, c)).sum() / 6000
        if volume < 0:
            tris = tris[:, ::-1]
        if (
            (np.linalg.norm(verts[:, :2], axis=1) > radius(verts[:, 2]) + 0.15)
            & (verts[:, 2] < 132)
        ).any() or verts[:, 2].min() < 10.99:
            raise RuntimeError(f"Liquid outside at {f}")
        print(f, "reconstructed mL", round(abs(volume), 2), flush=True)
    else:
        verts = np.empty((0, 3))
        tris = np.empty((0, 3), dtype="i")
    np.savez(out / f"surface{f:03d}.npz", v=verts.astype("f"), tri=tris.astype("i"))


def verify():
    """Check the physical cache independently of the studio lighting."""
    trace = json.loads((out / "summary.json").read_text())
    if [row["frame"] for row in trace] != list(range(end + 1)):
        raise ValueError("Missing or unordered simulation frames")
    delivered = np.array([row["ml"] for row in trace])
    airborne = np.array([row["in_flight_ml"] for row in trace])
    emitted = delivered + airborne
    if (
        (np.diff(delivered) < 0).any()
        or np.ptp(emitted[stop:]) > 0.01
        or airborne[-1] > 0.001
    ):
        raise ValueError("Unaccounted liquid during cutoff")
    centres = []
    rotations = []
    surfaces = []
    for f in range(end + 1):
        with np.load(out / f"frame{f:03d}.npz") as state:
            centres.append(state["p"])
            rotations.append(state["R"])
            if (
                not np.isfinite(state["wave"]).all()
                or abs(state["w"].sum() / 1000 - airborne[f]) > 0.001
            ):
                raise ValueError(f"Invalid jet or surface data at {f}")
            if state["level"] + state["wave"].max() >= 132.5:
                raise ValueError(f"Pool above rim at {f}")
        with np.load(out / f"surface{f:03d}.npz") as surface:
            vertices, tri = surface["v"].astype(float), surface["tri"]
        if not len(vertices):
            if f:
                raise ValueError(f"Unexpected empty surface at {f}")
            surfaces.append(0.0)
            continue
        if (
            not np.isfinite(vertices).all()
            or vertices[:, 2].min() < 10.99
            or (np.linalg.norm(vertices[:, :2], axis=1) - radius(vertices[:, 2])).max()
            > 0.15
        ):
            raise ValueError(f"Unexpected liquid extent at {f}")
        if (
            1 <= f < stop
            and np.linalg.norm(vertices - [-25, 0, 198], axis=1).min() > 6.5
        ):
            raise ValueError(f"Detached stream at {f}")
        if f >= stop + 3 and vertices[:, 2].max() > 132.5:
            raise ValueError(f"Stray liquid after cutoff at {f}")
        a, b, c = vertices[tri].transpose(1, 0, 2)
        surfaces.append((a * np.cross(b, c)).sum() / 6000)
    p = np.array(centres)
    rise = p[-1, :, 2] - p[0, :, 2]
    angles = Rotation.from_matrix(
        rotations[-1] @ rotations[0].transpose(0, 2, 1)
    ).magnitude()
    travel = np.linalg.norm(np.diff(p, axis=0), axis=2)
    if (
        not np.isfinite(p).all()
        or travel.max() > 6
        or rise.min() < 10
        or np.ptp(rise) < 2
    ):
        raise ValueError("Inspect ice contacts or buoyancy")
    if abs(surfaces[-1] - delivered[-1]) > delivered[-1] * 0.05:
        raise ValueError("Reconstructed volume needs review")
    report = dict(
        frames=len(trace),
        pool_ml=delivered[-1],
        reconstructed_ml=round(float(surfaces[-1]), 3),
        max_step_mm=round(float(travel.max()), 4),
        ice_lift_mm=rise.round(2).tolist(),
        ice_rotation_deg=np.rad2deg(angles).round(2).tolist(),
        final_level_mm=trace[-1]["level"],
        max_ice_z_mm=max(row["top"] for row in trace),
    )
    (out / "physics-check.json").write_text(json.dumps(report, indent=2))
    print(report)


if args.verify:
    verify()
elif args.mesh:
    for f in (range(end + 1) if args.mesh == "all" else map(int, args.mesh.split(","))):
        mesh(f)
else:
    dynamics()
