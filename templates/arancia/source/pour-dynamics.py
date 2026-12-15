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
from scipy.spatial.transform import Rotation
from scipy.ndimage import gaussian_filter, map_coordinates

ap = argparse.ArgumentParser()
ap.add_argument("out", type=Path)
ap.add_argument("--seed", type=int, default=12)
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
stop = 120
end = 168
rho = 1040.0
dims = np.array(
    [[27, 24, 22], [24, 22, 26], [28, 23, 28], [25, 27, 22], [29, 25, 27]], float
)
r = 5.1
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
    import mujoco as mj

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
    <default><geom solref=".004 1" solimp=".95 .99 .0003" friction=".053 .000035 .00001" condim="4"/></default>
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


# Millimetres. Drive both the ballistic emitter and the Blender rig from
# the same continuous motion. The last movement takes the lip off centre.
def outlet(t):
    back = np.clip((t - 4.45) / 0.65, 0, 1)
    lift = back**2 * (3 - 2 * back)
    return np.array(
        [
            -27 + 2.9 * np.sin(1.6 * t - 0.2) + 1.4 * np.sin(4.2 * t) - 2.7 * lift,
            -6.2 - 3.1 * np.sin(2.35 * t) + 1.6 * np.cos(4.0 * t),
            199 - 3.4 * np.sin(1.9 * t) - 1.5 * np.sin(3.3 * t) + 7.8 * lift,
        ]
    )


def discharge(t):
    # A fast attack and a long reduction in head. A little air gulping
    # modulates the velocity as well as the cross section along the jet.
    q = max(0, min(1, t / 0.26, (stop / fps - t) / 0.56))
    surge = (
        1
        + 0.112 * np.sin(7.44 * t)
        + 0.066 * np.sin(19.85 * t + 1.7)
        - 0.06 * np.sin(31.1 * t)
        + 0.04 * np.sin(48.3 * t + 2.1)
        - 0.22 * sum(np.exp(-(((t - g) / 0.068) ** 2)) for g in (0.77, 1.93, 3.5, 4.24))
    )
    flux = 62200 * q**1.16 * surge
    u = np.array(
        [
            63 + 190 * q**0.65 + 53 * np.sin(5.25 * t + 0.42) * q + 12 * np.sin(24 * t),
            -5 + 25 * np.cos(9 * t) + 12 * np.sin(22 * t),
            -225 - 535 * q**0.62 * surge**0.56 - 40 * np.cos(13 * t) * q,
        ]
    )
    return flux, u


def dynamics():
    import mujoco as mj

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
    mist_rng = np.random.default_rng(820)
    soda_rng = np.random.default_rng(6)
    sites = soda_rng.uniform(-2.95, -0.20, 17)
    birth = soda_rng.uniform(13, 63, len(sites))
    release = soda_rng.uniform(0, 0.39, len(sites))
    circulation = np.zeros(3)
    bubbles = np.empty((0, 5))

    # Firing phases in seconds. The jet narrows as it accelerates, and its tail
    # pinches into detached packets during the return rotation.
    def inject(t):
        nonlocal x, v, weights, hit, emitted, rest
        flux, u = discharge(t)
        if flux <= 0:
            return
        q = np.clip(flux / 62200, 0.05, 1)
        a = np.arctan2(u[0], -u[2])
        n = max(1, round(8 * q))
        th = np.arange(n) * 2.39996323 + 4 * np.sin(12 * t) + 0.65 * np.cos(49 * t)
        rad = (
            np.sqrt(flux / (np.pi * np.linalg.norm(u)))
            * np.sqrt((np.arange(n) + 0.45) / n)
            * (1 + 0.12 * np.sin(2 * th + 23 * t) + 0.09 * np.sin(3 * th + 39 * t))
        )
        offset = rad[:, None] * np.stack(
            (
                np.cos(th) * np.cos(a) * 0.91,
                np.sin(th) * 1.11,
                np.cos(th) * np.sin(a) * 0.91,
            ),
            axis=1,
        )
        launch = outlet(t) + offset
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
                lip=outlet(t),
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
        # The descending jet draws fluid down locally with a broader
        # upward return current near the walls. Relax when inflow stops.
        dxy = p[:, :2] - circulation[:2]
        core = np.exp(-(dxy * dxy).sum(1) / (2 * 11**2))
        flow = np.zeros_like(p)
        flow[:, 2] = circulation[2] * (0.21 - core)
        flow[:, :2] = (
            circulation[2]
            * dxy
            * np.clip((level - p[:, 2] - 16) / 750, -0.012, 0.012)[:, None]
        )
        relative = vel[:, :3] - flow
        drag = (
            -(immersed * area * rho * (np.linalg.norm(relative, axis=1) * 1.7 + 0.135))[
                :, None
            ]
            * relative
        )
        force[:] += drag
        torque[:] += np.cross((centers - p) * 0.001, drag)
        circulation[2] *= np.exp(-dt / 0.24)
        torque[:] -= (immersed * model.body_mass[1:] * 0.00013 * 7.0)[:, None] * omega
        if 0 < t < stop / fps:
            inject(t)
        elif j == stop * steps:
            # One last 44 microlitre bead. Count it in the volume budget.
            x = np.vstack([x, outlet(t) + [0, 0, -1]])
            v = np.vstack([v, [50, 0, -72]])
            hit = np.r_[hit, False]
            weights = np.r_[weights, 44.0]
            rest = np.r_[rest, 0]
            emitted += 44.0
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
                delta = -1.13 * vn[:, None] * normal - 0.065 * (
                    rel - vn[:, None] * normal
                )
                first = ~hit[ids]
                scatter = rng.normal(size=(len(ids), 3))
                scatter -= normal * (scatter * normal).sum(1, keepdims=True)
                delta += scatter * (first * (-vn) * 0.24)[:, None]
                # A few pinhead highlights leave the impact tangentially.
                # Only seed them from first contact above the free surface.
                burst = (
                    first
                    & (vn < -680)
                    & (x[ids, 2] > level + 3)
                    & (mist_rng.random(len(ids)) < 0.046)
                )
                if burst.any():
                    jolt = normal[burst]
                    kick = rel[burst] - jolt * vn[burst, None]
                    kick = (
                        0.34 * kick
                        + jolt * (-vn[burst, None] * 0.32)
                        + scatter[burst] * 148
                    )
                    kick[:, 2] += 132
                    spray = np.vstack(
                        (
                            spray,
                            np.c_[
                                x[ids[burst]] + jolt * 0.55,
                                kick,
                                mist_rng.uniform(0.47, 1.26, burst.sum()),
                            ],
                        )
                    )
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
                np.add.at(speed, (iy, ix), -down * weights[pool] * 0.00114)
                rate = np.sum(down * weights[pool])
                if rate > 1:
                    circulation[:2] += 0.034 * (
                        np.average(xy, axis=0, weights=down * weights[pool])
                        - circulation[:2]
                    )
                    circulation[2] = min(0.20, circulation[2] + rate * 4.5e-9)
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
        # Gas released from persistent wall sites also rises after the pour.
        release -= dt
        active = (release <= 0) & (birth < level - 3)
        if active.any():
            ang = sites[active] + soda_rng.normal(0, 0.014, active.sum())
            z = birth[active]
            rad = radius(z) - soda_rng.uniform(1.6, 4.6, len(z))
            bubble_r = soda_rng.uniform(0.22, 0.62, len(z))
            bubbles = np.vstack(
                (
                    bubbles,
                    np.c_[
                        rad * np.cos(ang),
                        rad * np.sin(ang),
                        z,
                        bubble_r,
                        13 + bubble_r * 57,
                    ],
                )
            )
            release[active] = soda_rng.uniform(0.09, 0.46, len(z))
        if len(bubbles):
            bubbles[:, 2] += bubbles[:, 4] * dt
            bubbles[:, 0] += dt * 2.6 * np.sin(t * 12 + 0.31 * bubbles[:, 2])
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
        speed = (speed + dt * 290**2 / 9 * lap) * 0.991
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
    from skimage.measure import marching_cubes

    data = np.load(out / f"frame{f:03d}.npz")
    particles, weights = data["x"], data["w"]
    level = float(data["level"])
    origin = np.array([-38, -38, 8])
    pitch = 1.0
    grid = np.zeros((77, 77, 210), np.float32)
    X, Y, Z = np.ogrid[-38:39.0, -38:39.0, 8:218.0]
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
        # A smaller kernel around the wet faces picks up the branching
        # film. It is continuous with the main stream and the pool.
        jet = (gaussian_filter(grid, 1.46) - 0.371) * 4.5
        mask = slice(0, min(210, int(max(76, level + 23))))
        fine = gaussian_filter(grid[:, :, mask], 1.0)
        jet[:, :, mask] = np.maximum(jet[:, :, mask], (fine - 0.226) * 4.4)
        # Join under-resolved beads to thin gravity streaks only after
        # contact. Fade this reconstruction away as the first layer floods.
        if level < 68 and data["hit"].any():
            wet = np.zeros_like(grid[:, :, :76])
            ids = data["hit"] & (lo[:, 2] < 75)
            for offset in np.ndindex(2, 2, 2):
                np.add.at(
                    wet,
                    tuple((lo[ids] + offset).T),
                    weights[ids]
                    * np.prod(np.where(offset, frac[ids], 1 - frac[ids]), axis=1),
                )
            streak = gaussian_filter(wet, (1.22, 1.22, 2.6))
            blend = np.clip((68 - level) / 16, 0, 1)
            jet[:, :, :76] = np.maximum(jet[:, :, :76], (streak * blend - 0.107) * 5.4)
        if f < 6 or f > stop - 11:
            jet = np.maximum(jet, (gaussian_filter(grid, 0.98) - 0.262) * 4.15)
        if 0 < f <= stop:
            cx, cy, cz = data["lip"]
            rate, vec = discharge(f / fps)
            width = max(1.15, np.sqrt(rate / (np.pi * np.linalg.norm(vec))))
            fall = np.maximum(cz - Z, 0)
            flight = (np.sqrt(vec[2] ** 2 + 19620 * fall) + vec[2]) / 9810
            neck = np.hypot(X - cx - vec[0] * flight, Y - cy - vec[1] * flight)
            tube = np.minimum(width - neck, np.minimum(cz + 1.6 - Z, Z - cz + 6.4))
            if f >= stop - 1:
                bulb = 2.23 - np.sqrt(
                    (X - cx) ** 2 + (Y - cy) ** 2 + ((Z - cz + 1.8) * 0.84) ** 2
                )
                tube = np.maximum(tube, bulb) if f < stop else bulb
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
    field = gaussian_filter(field.astype("f"), 0.49)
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
        or np.ptp(emitted[stop + 1 :]) > 0.01
        or airborne[-1] > 0.001
    ):
        raise ValueError("Unaccounted liquid during cutoff")
    if abs(emitted[stop + 1] - emitted[stop] - 0.044) > 0.002:
        raise ValueError("Missing or duplicated final bead")
    centres = []
    rotations = []
    contact_frames = []
    upward_spray = []
    last_bead_z = []
    gas = []
    surfaces = []
    for f in range(end + 1):
        with np.load(out / f"frame{f:03d}.npz") as state:
            centres.append(state["p"])
            rotations.append(state["R"])
            if not np.allclose(state["lip"], outlet(f / fps), atol=1e-5, rtol=0):
                raise ValueError(f"Nozzle and cached jet disagree at {f}")
            if state["hit"].any():
                contact_frames.append(f)
            drops = state["spray"]
            if len(drops) and np.any(drops[:, 5] > 0):
                upward_spray.append(f)
            gas.append(len(state["bubbles"]))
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
            and np.linalg.norm(vertices - outlet(f / fps), axis=1).min() > 6.5
        ):
            raise ValueError(f"Detached stream at {f}")
        if stop <= f <= stop + 3:
            last_bead_z.append(float(vertices[:, 2].max()))
        if f >= stop + 4 and vertices[:, 2].max() > 132.5:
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
    # Regression checks for first contact, staggered lift, tail and hold.
    if not contact_frames or not upward_spray or upward_spray[0] > fps:
        raise ValueError("Missing visible reaction to first impact")
    if not all(b < a for a, b in zip(last_bead_z, last_bead_z[1:])):
        raise ValueError("Final drop is stuck or rises after detachment")
    if not min(gas[-fps // 2 :]):
        raise ValueError("Carbonation disappeared during hold")
    impact = contact_frames[0]
    first_roll = Rotation.from_matrix(
        rotations[impact + fps] @ rotations[impact].transpose(0, 2, 1)
    ).magnitude()
    lift_at = np.argmax((p[:, :, 2] - p[0, :, 2]) > 3, axis=0)
    if np.ptp(lift_at) == 0 or np.max(first_roll) < np.deg2rad(1):
        raise ValueError("Ice stack has no independent movement during impact or lift")
    report = dict(
        frames=len(trace),
        impact_frame=impact,
        first_second_roll_deg=np.rad2deg(first_roll).round(2).tolist(),
        first_3mm_lift_frame=lift_at.tolist(),
        cutoff_height_mm=np.round(last_bead_z, 2).tolist(),
        hold_min_bubble_count=min(gas[-fps // 2 :]),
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
