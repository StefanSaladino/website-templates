"""D2b: conservative parcel transport coupled to six rigid calibrated ice hulls.
Offline engineering diagnostic, not the final optical renderer. mm for the
parcel field and cached transforms; SI for MuJoCo rigid body state and forces.
World coordinates match register-pour.py: X right, Y toward viewer, Z up.
"""
import argparse,json
from pathlib import Path
import numpy as np
from scipy.spatial import ConvexHull
import mujoco as mj
from register_pour_import import load_registration

regmod=load_registration()
HZ=960; FPS=60; DT=1/HZ; STEPS=HZ//FPS
RHO=1040.; ICE_RHO=917.; G=9810.
def fmt(v):return " ".join(f"{x:.10g}" for x in np.ravel(v))
def ramp(t):return regmod.smooth(t/.26)*(1-regmod.smooth((t-4.44)/.56))

def build(reg,hulls):
    assets=[];bodies=[];centers=[];local=[];samples=[];volumes=[];planes=[]
    for i,(name,_,verts) in enumerate(hulls):
        center=verts.mean(axis=0);v=verts-center;h=ConvexHull(v)
        centers.append(center);local.append(v);planes.append(h.equations);volumes.append(h.volume)
        # Interior quadrature of the actual hull, not an equivalent box.
        lo=v.min(axis=0);hi=v.max(axis=0)
        axes=[np.arange(a+1.25,b,2.5) for a,b in zip(lo,hi)]
        q=np.stack(np.meshgrid(*axes,indexing="ij"),-1).reshape(-1,3)
        q=q[np.max(q@h.equations[:,:3].T+h.equations[:,3],axis=1)<=1e-6]
        assert len(q)>20
        samples.append(q)
        assets.append(f'<mesh name="ice{i}" vertex="{fmt(v*.001)}"/>')
        bodies.append(f'<body name="ice{i}" pos="{fmt(center*.001)}"><freejoint/><geom type="mesh" mesh="ice{i}" density="{ICE_RHO}" margin=".00005"/></body>')
    floor=reg["interior_floor_mm"];rim=reg["rim_height_mm"]
    walls=[]
    # Open top, tapered inner wall, no artificial cap above the protruding ice.
    for i in range(40):
        theta=2*np.pi*i/40
        for z0,z1 in zip(np.linspace(floor,rim,5)[:-1],np.linspace(floor,rim,5)[1:]):
            z=.5*(z0+z1);r=regmod.radius(z,reg);slope=2/(rim-floor)
            angle=np.arctan(slope)
            quat=[np.cos(theta/2)*np.cos(angle/2),-np.sin(theta/2)*np.sin(angle/2),np.cos(theta/2)*np.sin(angle/2),np.sin(theta/2)*np.cos(angle/2)]
            center=[(r+2)*np.cos(theta),(r+2)*np.sin(theta),z]
            size=[.002,(r+2)*np.tan(np.pi/40)*.001+.00012,(z1-z0)*.0005/np.cos(angle)+.00015]
            walls.append(f'<geom type="box" pos="{fmt(np.array(center)*.001)}" quat="{fmt(quat)}" size="{fmt(size)}"/>')
    xml=f'<mujoco model="arancia-d2b"><compiler angle="radian"/><option timestep="{DT}" integrator="implicitfast" solver="Newton" iterations="50" cone="elliptic"/><default><geom friction=".09 .0003 .00005" solref=".012 1" solimp=".8 .95 .001" condim="4"/></default><asset>{"".join(assets)}</asset><worldbody><geom type="plane" pos="0 0 {floor*.001}" size=".2 .2 .01"/>{"".join(walls)}{"".join(bodies)}</worldbody></mujoco>'
    model=mj.MjModel.from_xml_string(xml);data=mj.MjData(model);mj.mj_forward(model,data)
    ids=np.array([mj.mj_name2id(model,mj.mjtObj.mjOBJ_BODY,f"ice{i}") for i in range(len(hulls))])
    # Mesh inertia re-centering must not change the world-space render poses:
    # the body frame is still the supplied vertex-mean origin.
    assert np.max(np.abs(data.xpos[ids]*1000-np.array(centers)))<.001
    return model,data,ids,np.array(centers),local,planes,samples,np.array(volumes)

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("registration",type=Path);ap.add_argument("calibration",type=Path)
    ap.add_argument("first_contact",type=Path);ap.add_argument("out",type=Path)
    ap.add_argument("--seconds",type=float,default=8.6);ap.add_argument("--manifest",type=Path,required=True);ap.add_argument("--seed",type=int,default=12)
    a=ap.parse_args();a.out.mkdir(parents=True,exist_ok=True)
    reg=json.loads(a.registration.read_text())
    first=json.loads(a.first_contact.read_text())
    hulls=regmod.read_geometry(a.calibration,reg)
    model,data,ids,initial,local,planes,samples,volumes=build(reg,hulls)
    floor=reg["interior_floor_mm"];rim=reg["rim_height_mm"]
    origin=np.array(reg["nozzle_mm"]);velocity=np.array(first["launch_velocity_mm_s"])
    rng=np.random.default_rng(a.seed)
    # Calibrate the total discharge to ~200 mL, rather than the old 278 mL
    # benchmark. Reserve headroom for the six larger calibrated pieces.
    blocking=[json.loads(l) for l in a.manifest.read_text().splitlines()]
    import hashlib
    assert hashlib.sha256(a.manifest.read_bytes()).hexdigest()==reg["s02_manifest_sha256"]
    bt=np.array([q["t"] for q in blocking]);bw=np.array([q["flow"] for q in blocking])
    bs=np.array([q["seal"] for q in blocking])
    times=np.arange(round(a.seconds*HZ))*DT
    # Substep interpolation of the locked timeline, with exact normalization
    # on the SAME discrete integration samples used by the solver.
    profile=np.interp(times,bt,bw,left=0,right=0)
    flux_scale=200000/(profile.sum()*DT)
    assert np.all(np.interp(times[profile>1e-6],bt,bs)>1.2)
    assert np.sqrt(flux_scale*profile.max()/(np.pi*np.linalg.norm(velocity)))<=min(reg["aperture_axes_mm"])+.001
    axis=velocity/np.linalg.norm(velocity);b1=np.cross(axis,[0.,1.,0.]);b1/=np.linalg.norm(b1);b2=np.cross(axis,b1)
    x=np.empty((0,3));v=x.copy();weight=np.empty(0);wet=np.empty(0,bool);age=np.empty(0);slow=np.empty(0)
    emitted=pooled=escaped=0.;level=floor;first_impact=None;released=False
    hits=0;trace=[];max_residual=0.;max_wall_excursion=0.;max_initial_shift=0.
    zz=np.linspace(floor,rim,1025)
    areas=np.pi*np.array([regmod.radius(z,reg) for z in zz])**2
    capacity=np.r_[0,np.cumsum((areas[1:]+areas[:-1])*.5*np.diff(zz))]
    forces=np.zeros((len(ids),3));torques=forces.copy()
    def hydro(p,R,volume):
        nonlocal level
        clouds=[q@rr.T+c for q,rr,c in zip(samples,R,p)]
        heights=np.concatenate([q[:,2] for q in clouds])
        weights=np.concatenate([np.full(len(q),vol/len(q)) for q,vol in zip(clouds,volumes)])
        order=np.argsort(heights);heights=heights[order];cum=np.r_[0,np.cumsum(weights[order])]
        free=capacity-cum[np.searchsorted(heights,zz,side="right")]+cum[np.searchsorted(heights,floor,side="right")]
        free=np.maximum.accumulate(np.maximum(0,free))
        if volume<=0:level=floor
        else:level=float(np.interp(min(volume,free[-1]),free,zz))
        for i,q in enumerate(clouds):
            fraction=np.clip(.5+(level-q[:,2])/2.5,0,1) if volume>0 else np.zeros(len(q))
            disp=volumes[i]*fraction.mean()
            center=(fraction@q/max(fraction.sum(),1e-9)) if disp else p[i]
            forces[i]=[0,0,disp*RHO*9.81e-9]
            torques[i]=np.cross((center-p[i])*.001,forces[i])
        return max(0.,volume-free[-1])
    frames=round(a.seconds*FPS)
    for j in range(frames*STEPS+1):
        t=j*DT
        p=data.xpos[ids]*1000;R=data.xmat[ids].reshape(-1,3,3)
        if j%8==0:
            overflow=hydro(p,R,pooled);pooled-=overflow;escaped+=overflow
        if j%STEPS==0:
            k=j//STEPS
            residual=abs(emitted-pooled-escaped-weight.sum());max_residual=max(max_residual,residual)
            # The exact dry geometry is preserved at frame zero, and remains
            # static until the first liquid impulse. No pre-settling jump.
            vertices=[q@r.T+c for q,r,c in zip(local,R,p)]
            below=np.vstack(vertices)
            mask=below[:,2]<rim-2
            if mask.any():
                z=below[mask,2];rr=np.array([regmod.radius(y,reg) for y in z])
                max_wall_excursion=max(max_wall_excursion,float(np.max(np.linalg.norm(below[mask,:2],axis=1)-rr)))
            displacement=np.linalg.norm(p-initial,axis=1)
            row={"frame":k,"seconds":t,"emitted_ml":emitted/1000,"pool_ml":pooled/1000,"airborne_or_runoff_ml":weight.sum()/1000,"escaped_ml":escaped/1000,"level_mm":level,"ice_displacement_mm":displacement.tolist(),"ice_contacts":hits}
            trace.append(row)
            np.savez_compressed(a.out/f"frame{k:04d}.npz",p=p,R=R,x=x,v=v,w=weight,wet=wet,level=level,lip=origin,pooled=pooled)
            if k%FPS==0:print(json.dumps(row),flush=True)
            if j==frames*STEPS:break
        # Emitter matches validated D2a direction and a finite aperture.
        flux=flux_scale*profile[j] if j<len(profile) else 0.
        if flux>0:
            n=4;phase=np.arange(n)*2.3999632297+7*t
            rad=np.sqrt(flux/(np.pi*np.linalg.norm(velocity)))*np.sqrt((np.arange(n)+.5)/n)
            offset=rad[:,None]*(np.cos(phase)[:,None]*b1+np.sin(phase)[:,None]*b2)
            x=np.vstack([x,origin+offset]);v=np.vstack([v,velocity+rng.normal(0,[3,3,4],(n,3))])
            weight=np.r_[weight,np.full(n,flux*DT/n)];wet=np.r_[wet,np.zeros(n,bool)]
            age=np.r_[age,np.zeros(n)];slow=np.r_[slow,np.zeros(n)]
            emitted+=flux*DT
        impulse=np.zeros_like(forces);angular=np.zeros_like(torques)
        if len(x):
            v[:,2]-=G*DT;x+=v*DT;age+=DT
            for i,(c,rot,eq) in enumerate(zip(p,R,planes)):
                # Broad-phase bounding box around transformed convex hull.
                q=(x-c)@rot
                bound=np.max(np.abs(local[i]),axis=0)+1.0
                ix=np.flatnonzero(np.all(np.abs(q)<=bound,axis=1))
                if not len(ix):continue
                distances=q[ix]@eq[:,:3].T+eq[:,3]
                face=distances.argmax(axis=1);dist=distances[np.arange(len(ix)),face]
                hit=dist<.35
                ix=ix[hit];dist=dist[hit];face=face[hit]
                if not len(ix):continue
                normal=eq[face,:3]@rot.T
                x[ix]+=(.36-dist)[:,None]*normal
                # Relative rigid velocity at the impact point in mm/s.
                vel=np.empty(6);mj.mj_objectVelocity(model,data,mj.mjtObj.mjOBJ_BODY,int(ids[i]),vel,0)
                arm=x[ix]-c
                surface=vel[3:]*1000+np.cross(vel[:3],arm)
                rel=v[ix]-surface;vn=np.minimum(0.,np.sum(rel*normal,axis=1))
                tangent=rel-vn[:,None]*normal
                dv=-1.12*vn[:,None]*normal-.035*tangent
                v[ix]+=dv
                hit_first=~wet[ix]
                if hit_first.any() and first_impact is None:first_impact=t
                hits+=int(hit_first.sum());wet[ix]=True
                mass=weight[ix]*RHO*1e-9
                f=-dv*.001*mass[:,None]/DT
                impulse[i]+=f.sum(axis=0);angular[i]+=np.cross(arm*.001,f).sum(axis=0)
                released=True
            # Reflect on the tapered inner wall only below its open rim.
            radial=np.linalg.norm(x[:,:2],axis=1);wall_radius=31+2*np.clip((x[:,2]-floor)/(rim-floor),0,1)
            wall=(x[:,2]<rim)&(x[:,2]>floor)&(radial>wall_radius-.35)&(radial<wall_radius+3)
            if wall.any():
                nr=x[wall,:2]/np.maximum(radial[wall,None],1e-8)
                x[wall,:2]=nr*(wall_radius[wall,None]-.36)
                v[wall,:2]-=1.10*np.maximum(0,np.sum(v[wall,:2]*nr,axis=1))[:,None]*nr
                v[wall]*=.93;wet[wall]=True
            radial=np.linalg.norm(x[:,:2],axis=1)
            speed=np.linalg.norm(v,axis=1)
            slow=np.where(wet&(speed<120),slow+DT,0)
            # Sub-resolution wet films drain conservatively after contact.
            # This is an approximation; never silently discard their volume.
            collect=(radial<wall_radius-.05)&((x[:,2]<=level+.35)|((slow>.42)&(x[:,2]<rim)))
            leak=~collect&(((x[:,2]<rim)&(radial>wall_radius+3))|(x[:,2]<floor-3)|(age>2.5))
            pooled+=weight[collect].sum();escaped+=weight[leak].sum()
            keep=~(collect|leak)
            x=x[keep];v=v[keep];weight=weight[keep];wet=wet[keep];age=age[keep];slow=slow[keep]
        if released:
            data.xfrc_applied[:]=0
            for i,id in enumerate(ids):
                vel=np.empty(6);mj.mj_objectVelocity(model,data,mj.mjtObj.mjOBJ_BODY,int(id),vel,0)
                mass=model.body_mass[id]
                # Wetted drag and angular dissipation approximate unresolved
                # circulation, with independently solved six-DOF rigid motion.
                immersion=np.clip(forces[i,2]/max(volumes[i]*RHO*9.81e-9,1e-8),0,1)
                drag=-immersion*mass*(5+6*np.linalg.norm(vel[3:]))*vel[3:]
                data.xfrc_applied[id,:3]=forces[i]+impulse[i]+drag
                data.xfrc_applied[id,3:]=torques[i]+angular[i]-immersion*mass*.0015*vel[:3]
            mj.mj_step(model,data)
            assert np.isfinite(data.qpos).all() and np.isfinite(data.qvel).all()
    report={"stage":"S03 coupled physical proxy","manifest_sha256":reg["s02_manifest_sha256"],"fps":FPS,"physics_hz":HZ,"frames":frames+1,"initial_ice_count":len(ids),"first_impact_s":first_impact,"max_volume_residual_ml":max_residual/1000,"max_ice_wall_excursion_mm":max_wall_excursion,"final":trace[-1],"limitations":["Approximate parcel and hydrostatic pool model; not a resolved free-surface solver","Initial hull depth and overlap inferred from source image","Contact-delayed rigid dynamics; sub-resolution film drainage and drag approximations","Constant registered nozzle; withdrawal and rendering are later checkpoints"]}
    (a.out/"trace.json").write_text(json.dumps(trace,indent=2)+"\n")
    (a.out/"physics-check.json").write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps(report,indent=2))
    assert len(ids)==6 and first_impact is not None
    assert max_residual/1000<1e-6
    assert all(v<1e-6 for v in trace[0]["ice_displacement_mm"])
    assert all(np.isfinite(row["level_mm"]) for row in trace)
    if a.seconds>=8.6:
        assert 199<emitted/1000<201
        assert pooled/emitted>.85,"insufficient retained liquid"
        assert escaped/1000<.05,"spill exceeds 0.05 mL numerical budget"
        assert weight.sum()/1000<.5,"liquid still airborne at final hold"
        assert floor<=level<rim-2,"final waterline lacks headroom"
        assert 1.85<first_impact<2.3,"first impact inconsistent with approved camera timing"
        assert max(trace[-1]["ice_displacement_mm"])>1,"no independent ice motion"
        assert all(row["emitted_ml"]<1e-8 for row in trace if row["seconds"]<=1.85)
        assert all(max(row["ice_displacement_mm"])<1e-6 for row in trace if row["seconds"]<first_impact)
        assert max_wall_excursion<5,"ice penetrates glass wall"
if __name__=="__main__":main()
