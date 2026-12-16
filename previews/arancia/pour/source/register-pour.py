"""D2a: nozzle-to-first-contact registration, not a complete fluid solver.

The dry renderer exports its exact final pose. This diagnostic emits finite
ballistic parcels into the calibrated six dry ice hulls, records first contact
and conserves emitted volume. It stops parcels at first contact; it does not
claim runoff, moving ice, pool accumulation or a finished rendered pour.
Coordinates: millimetres, X right, Y toward camera, Z upward from outer foot.
"""
import argparse
import importlib.util
import json
from pathlib import Path
import numpy as np
from scipy.spatial import ConvexHull

def smooth(x):
    x=np.clip(x,0.,1.)
    return x*x*(3-2*x)

def read_geometry(path, reg):
    spec=importlib.util.spec_from_file_location("glass_calibration",path)
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    result=[]
    for name,z,depth,poly in module.ICE:
        vertices,_=module.mesh(poly,z,depth)
        xyz=vertices[:,[0,2,1]].copy()
        xyz[:,2]+=reg["interior_floor_mm"]
        hull=ConvexHull(xyz)
        result.append((name,hull.equations,xyz))
    assert len(result)==6
    return result

def first_contact(a,b,hulls,margin=0.):
    """Segment/convex hull intersection. Margin conservatively expands planes."""
    d=b-a
    best=None
    for name,planes,_ in hulls:
        lo,hi=0.,1.
        p=planes[:,:3]@a+planes[:,3]-margin
        q=planes[:,:3]@d
        for side,slope in zip(p,q):
            if abs(slope)<1e-12:
                if side>0: lo,hi=1.,0.;break
            elif slope<0: lo=max(lo,-side/slope)
            else: hi=min(hi,-side/slope)
            if lo>hi: break
        if 0<=lo<=hi and lo<=1 and (best is None or lo<best[0]):
            best=(lo,name,a+lo*d)
    return best

def radius(z,reg):
    # Same dry geometry's inner radius, approximated with the calibrated
    # taper. Outer glass in the renderer remains slightly wider.
    t=np.clip((z-reg["interior_floor_mm"])/(reg["rim_height_mm"]-reg["interior_floor_mm"]),0,1)
    return 31+2*t

def trace(origin,v,reg,hulls,dt,margin=0.):
    p=np.array(origin,dtype=float);v=np.array(v,dtype=float)
    rim=reg["rim_height_mm"]
    entry=None
    trail=[p.copy()]
    maxsteps=round(.30/dt)
    for j in range(maxsteps):
        q=p+v*dt+np.array([0,0,-.5*9810*dt*dt])
        impact=first_contact(p,q,hulls,margin)
        # Record the rim crossing even when impact occurs on the same step.
        if p[2]>=rim>q[2]:
            fraction=(p[2]-rim)/(p[2]-q[2])
            if impact is None or fraction<=impact[0]:
                entry=p+fraction*(q-p)
                if np.linalg.norm(entry[:2])+margin>radius(rim,reg):
                    return {"kind":"rim_miss","age":(j+fraction)*dt,"point":entry,"entry":entry,"trail":trail}
        if impact is not None:
            fraction,name,point=impact
            trail.append(point)
            return {"kind":"ice","ice":name,"age":(j+fraction)*dt,"point":point,"entry":entry,"trail":trail}
        if q[2]<rim and np.linalg.norm(q[:2])+margin>radius(q[2],reg):
            return {"kind":"wall","age":(j+1)*dt,"point":q,"entry":entry,"trail":trail}
        if q[2]<=reg["interior_floor_mm"]:
            return {"kind":"floor","age":(j+1)*dt,"point":q,"entry":entry,"trail":trail}
        p=q;v[2]-=9810*dt;trail.append(p.copy())
    return {"kind":"unresolved","age":maxsteps*dt,"point":p,"entry":entry,"trail":trail}

def serial(record):
    return {k:(v.tolist() if isinstance(v,np.ndarray) else v) for k,v in record.items() if k!="trail"}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("registration",type=Path)
    p.add_argument("calibration",type=Path)
    p.add_argument("out",type=Path)
    a=p.parse_args()
    a.out.mkdir(parents=True,exist_ok=True)
    reg=json.loads(a.registration.read_text())
    hulls=read_geometry(a.calibration,reg)
    origin=np.array(reg["nozzle_mm"],float)
    # Exact coordinate round-trip through the renderer's projection.
    screen=np.array([.5+(reg["glass_center_x"]+origin[0]/reg["mm_per_scene_unit"])/reg["gate_scene_units"],
                     .5+(reg["floor_y"]-origin[2]/reg["mm_per_scene_unit"])/reg["gate_scene_units"]])
    projection_error=np.linalg.norm(screen-np.array(reg["nozzle_screen"]))*960
    assert projection_error<.01
    assert origin[2]>reg["rim_height_mm"]
    assert first_contact(origin,origin,hulls) is None,"nozzle intersects dry ice"
    # Use a single calibrated launch velocity, independent of scroll distance.
    # Choose between candidate directions based on entrance and first contact,
    # then freeze it for the finite-stream validation below.
    dt=1/960
    candidates=[]
    for vx in (80.,120.,160.,200.,240.):
        for vy in (-50.,-25.,0.,25.,50.):
            for vz in (-350.,-500.,-650.):
                v=np.array([vx,vy,vz])
                check=trace(origin,v,reg,hulls,dt)
                if check["kind"]!="ice": continue
                # Prefer contact near the upper stack and modest launch speed.
                z=check["point"][2]
                score=z-.0004*(vx-160)**2-.001*vy**2-.00006*(vz+500)**2
                candidates.append((score,v,check))
    assert candidates,"no physically registered ice impact"
    _,velocity,center=max(candidates,key=lambda x:x[0])
    # A finite aperture, not a single ideal ray. Deterministic disk samples.
    # Diagnostic flow ramp runs for 0.35 s; no claim about later fluid states.
    duration=.35
    emitted=0.; totals={}; events=[]
    unit=velocity/np.linalg.norm(velocity)
    basis1=np.cross(unit,[0.,1.,0.]);basis1/=np.linalg.norm(basis1)
    basis2=np.cross(unit,basis1)
    for step in range(1,round(duration/dt)+1):
        t=step*dt
        flux=50000*smooth(t/.26)*(1+.065*np.sin(2*np.pi*9*t))
        if flux<=0:continue
        parcel_volume=flux*dt/8
        aperture_radius=np.sqrt(flux/(np.pi*np.linalg.norm(velocity)))
        for i in range(8):
            angle=i*2.399963229728653+7*t
            r=aperture_radius*np.sqrt((i+.5)/8)
            offset=r*(np.cos(angle)*basis1+np.sin(angle)*basis2)
            launch=origin+offset
            # Allow small aperture-local velocity variation without changing
            # the rigid nozzle position.
            v=velocity*(1+.018*np.sin(angle+11*t))
            hit=trace(launch,v,reg,hulls,dt,margin=.30)
            emitted+=parcel_volume
            totals[hit["kind"]]=totals.get(hit["kind"],0.)+parcel_volume
            events.append({"emission_s":t,"arrival_s":t+hit["age"],"volume_mm3":parcel_volume,
                           "launch_mm":launch.tolist(),**serial(hit)})
    assert emitted>0
    assert abs(sum(totals.values())-emitted)<1e-6
    ice_fraction=totals.get("ice",0.)/emitted
    misses=totals.get("rim_miss",0.)+totals.get("unresolved",0.)
    report={"stage":"D2a first-contact diagnostic","fps":48,"physics_hz":960,"steps_per_frame":20,
            "projection_error_px":float(projection_error),"launch_velocity_mm_s":velocity.tolist(),
            "nozzle_mm":origin.tolist(),"centerline":serial(center),"first_contact_s":min(x["arrival_s"] for x in events if x["kind"]=="ice"),
            "emitted_ml":emitted/1000,"accounted_ml":sum(totals.values())/1000,
            "terminal_ml_by_kind":{k:v/1000 for k,v in totals.items()},"ice_contact_fraction":ice_fraction,
            "unresolved_or_rim_miss_fraction":misses/emitted,
            "limitations":["Static dry hulls","First-contact termination only","No post-impact transport, buoyancy, surface, or render","Inlet uses the original 2.5D renderer's projected mouth"]}
    (a.out/"registration.json").write_text(json.dumps(reg,indent=2)+"\n")
    (a.out/"first-contact.json").write_text(json.dumps(report,indent=2)+"\n")
    (a.out/"parcels.json").write_text(json.dumps(events,separators=(",",":"))+"\n")
    np.save(a.out/"centerline-mm.npy",np.asarray(center["trail"]))
    print(json.dumps(report,indent=2))
    assert ice_fraction>.80,"finite stream does not reliably strike the ice"
    assert misses/emitted<.01,"stream escapes the mouth or cannot be resolved"
    assert report["first_contact_s"]>0,"impact must follow emission"

if __name__=="__main__":
    main()
