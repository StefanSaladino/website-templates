"""S03 physical registration against the approved S02B aperture projection.
Search finite stream directions against the actual three-dimensional dry hulls.
Projected lid is a proxy: depth convention is explicit, not measured hardware.
"""
import json,sys,math,hashlib
from pathlib import Path
import numpy as np
from register_pour_import import load_registration
regmod=load_registration()
manifest,calibration,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
rows=[json.loads(l) for l in manifest.read_text().splitlines()]
assert len(rows)==517 and all(abs(r["t"]-i/60)<1e-5 for i,r in enumerate(rows))
gx,floor,gr=rows[0]["glass"];mm=33/gr
active=[r for r in rows if r["flow"]>1e-4]
assert all(r["seal"]>1.2 for r in active)
assert max(math.dist(r["mouth"],active[0]["mouth"])*mm for r in active)<.01
# S02 aperture lies in the local lid center plane (p.z=0).
# Depth is inferred from that registered scene convention, not photographed.
mouth=np.array([(active[0]["mouth"][0]-gx)*mm,0.,(floor-active[0]["mouth"][1])*mm])
target=np.array([(active[0]["contact"][0]-gx)*mm,0.,(floor-active[0]["contact"][1])*mm])
reg={"nozzle_mm":mouth.tolist(),"mm_per_scene_unit":mm,"glass_center_x":gx,"floor_y":floor,"glass_radius_scene":gr,"gate_scene_units":1.36,"interior_floor_mm":14.85,"rim_height_mm":137.445,"nozzle_screen":[.5+active[0]["mouth"][0]/1.36,.5+active[0]["mouth"][1]/1.36],"s02_manifest_sha256":hashlib.sha256(manifest.read_bytes()).hexdigest(),"projection_target_mm":target.tolist(),"aperture_axes_mm":[.049*mm,.047*mm],"depth_assumption":"center plane from S02 local aperture z=0"}
hulls=regmod.read_geometry(calibration,reg);dt=1/960
assert regmod.first_contact(mouth,mouth,hulls) is None
# Candidate initial velocities. First-contact must be upper ice; prefer the
# approved projected target and direction aligned with the actual tilted lid.
# Emission initially travels outward along transformed lid normal (+x,-z).
angle=active[0]["can"][2]
axis=np.array([math.sin(angle),0,math.cos(angle)])
candidates=[]
for vx in np.arange(100.,351.,25.):
 for vy in [-60.,-30.,0.,30.,60.]:
  for vz in [-180.,-250.,-350.,-450.,-550.]:
   v=np.array([vx,vy,vz]);h=regmod.trace(mouth,v,reg,hulls,dt)
   if h["kind"]!="ice" or h["ice"]!="upper":continue
   point=h["point"];dist=np.linalg.norm(point[[0,2]]-target[[0,2]])
   align=float(np.dot(v/np.linalg.norm(v),axis))
   candidates.append((dist+6*(1-align)+.008*abs(vy),v,h))
assert candidates,"no upper ice centerline collision"
candidates.sort(key=lambda a:a[0])
weights=np.array([r["flow"] for r in rows]);times=np.arange(len(rows))/60
# Calculate peak rate by trapezoidal integral; mm^3/s.
peak=200000/np.trapezoid(weights,times)
accepted=[]
for score,v,h in candidates[:24]:
    unit=v/np.linalg.norm(v);b1=np.cross(unit,[0.,1.,0.]);b1/=np.linalg.norm(b1);b2=np.cross(unit,b1)
    radius=np.sqrt(peak/(np.pi*np.linalg.norm(v)))
    if radius>min(reg["aperture_axes_mm"]):continue
    hits=[]
    for i in range(64):
        a=i*2.3999632297;rr=radius*np.sqrt((i+.5)/64)
        p=mouth+rr*(np.cos(a)*b1+np.sin(a)*b2)
        hits.append(regmod.trace(p,v,reg,hulls,dt,margin=.30))
    ice=sum(a["kind"]=="ice" for a in hits)/len(hits)
    miss=sum(a["kind"] in ("rim_miss","unresolved") for a in hits)/len(hits)
    if ice>=.80 and miss==0:accepted.append((score+12*(1-ice),v,h,radius,ice,miss,hits))
assert accepted,"no finite aperture with reliable ice contact"
_,v,h,radius,ice,miss,hits=min(accepted,key=lambda a:a[0])
report={"stage":"S03 finite-aperture static registration","launch_velocity_mm_s":v.tolist(),"nozzle_mm":mouth.tolist(),"centerline":regmod.serial(h),"peak_flux_ml_s":peak/1000,"effective_jet_radius_mm":radius,"aperture_axes_mm":reg["aperture_axes_mm"],"ice_contact_fraction":ice,"rim_miss_fraction":miss,"finite_samples":len(hits),"first_contact_s":1.85+min(x["age"] for x in hits if x["kind"]=="ice"),"limitations":["Depth inferred from S02 lid center plane","Finite jet disk is an effective cross section; actual lid flow not CFD","Static calibrated ice for this registration; dynamic interaction follows"]}
(out/"registration.json").write_text(json.dumps(reg,indent=2)+"\n")
(out/"first-contact.json").write_text(json.dumps(report,indent=2)+"\n")
np.save(out/"centerline-mm.npy",np.asarray(h["trail"]))
print(json.dumps(report,indent=2))
