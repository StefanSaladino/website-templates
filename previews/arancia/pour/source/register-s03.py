"""Convert S02 blocking manifest to S03 initial conditions, not a solved cache."""
import json, math, sys, hashlib
from pathlib import Path
src, dst = map(Path,sys.argv[1:3])
r=[json.loads(line) for line in src.read_text().splitlines()]
assert len(r)==517 and all(a['frame']==i and abs(a['t']-i/60)<1e-5 for i,a in enumerate(r))
assert len({tuple(a['glass']) for a in r})==1
assert len({tuple(a['contact']) for a in r})==1
gx,floor,rad=r[0]['glass']; mm=33/rad
def physical(p): return [(p[0]-gx)*mm,0,(floor-p[1])*mm]
active=[a for a in r if a['flow']>1e-4];assert active and min(a['seal'] for a in active)>1.2
mouth=physical(active[0]['mouth']);target=physical(active[0]['contact'])
assert max(math.dist(physical(a['mouth']),mouth) for a in active)<.01
# Projected target assumes the central plane ONLY; S03 must resolve depth,
# finite aperture, actual hull intersections, and emission direction.
g=9810.;vz=-200.;dz=mouth[2]-target[2]
flight=(vz+math.sqrt(vz*vz+2*g*dz))/g
vx=(target[0]-mouth[0])/flight
assert abs(mouth[2]+vz*flight-.5*g*flight**2-target[2])<1e-7
# Normalize trapezoidal integral of provisional flow weights to 200 mL.
weights=[a['flow'] for a in r];integral=sum((a+b)/120 for a,b in zip(weights,weights[1:]));assert integral>0
rates=[200*w/integral for w in weights]
assert abs(sum((a+b)/120 for a,b in zip(rates,rates[1:]))-200)<1e-8
out={'status':'provisional_registration_only','manifest_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'coordinate_convention':'x right, y depth (unresolved; assumed 0 for trial), z up; millimetres','mm_per_scene_unit':mm,'mouth_trial_mm':mouth,'projected_ice_target_trial_mm':target,'trial_initial_velocity_mm_s':[vx,0,vz],'trial_flight_s':flight,'proxy_flight_s':.32,'emission_target_ml':200,'peak_emission_ml_s':max(rates),'samples':[{'t':a['t'],'nozzle_trial_mm':physical(a['mouth']),'seal_rad':a['seal'],'emission_ml_s':rate} for a,rate in zip(r,rates)],'limitations':['Nozzle depth and direction not verified against real aperture geometry','Target is projected hull cue, not 3D collision','No parcels, ice dynamics, retained volume or solved waterline','Requires S02 owner visual approval before production simulation']}
dst.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({k:v for k,v in out.items() if k!='samples'},indent=2))
