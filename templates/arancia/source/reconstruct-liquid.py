"""Reconstruct a collision-masked implicit liquid surface from cached PBF particles.
Usage: python reconstruct-liquid.py colliders.json particles.npz out
Requires numpy scipy Pillow scikit-image and ffmpeg. Millimetres.
This diagnostic does not solve additional motion or physically calibrated optics.
"""
import json,sys,subprocess
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
from PIL import Image,ImageDraw
D=2.; PV=64.; FPS=30

def main(collider,cache,out):
 out.mkdir(parents=True,exist_ok=True); j=json.loads(collider.read_text());g=j['glass']; rim=g['rim_height_mm']; base=g['base_radius_mm'];top=g['rim_radius_mm'];xs=np.arange(-48,49,D);ys=np.arange(-8,191,D);zs=xs.copy();X,Y,Z=np.meshgrid(xs,ys,zs,indexing='ij');r=base+(top-base)*np.clip(Y/rim,0,1);R=np.hypot(X,Z);ice=np.zeros(X.shape,bool)
 for o in j['ice']:
  hit=np.ones(X.shape,bool)
  for a,b,c,d in o['planes']:hit&=(a*X+b*Y+c*Z+d<=0)
  ice|=hit
 allowed=((Y>=0)&((Y>=rim)|(R<r)))&~ice
 norm=gaussian_filter(allowed.astype(np.float32),1.05);
 source=np.load(cache);p=source['positions'];offset=source['offsets'];shape=X.shape;origin=np.array([xs[0],ys[0],zs[0]]);stats=[];keyframes={min(i,len(offset)-2) for i in [45,105,150,209,len(offset)-2]};prev=None
 # Simple orthographic depth diagnostic, with explicit front-ice occlusion.
 ice_front=np.max(np.where(ice,Z,-999),axis=2).T[::-1]; ice_mask=ice_front>-900
 W,H=440,620;sc=2.65;bw=round((xs[-1]-xs[0]+D)*sc);bh=round((ys[-1]-ys[0]+D)*sc);left=(W-bw)//2;top_px=44
 enc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(FPS),'-i','-','-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','21','-movflags','+faststart',str(out/'surface-diagnostic.mp4')],stdin=subprocess.PIPE)
 for k in range(len(offset)-1):
  a=p[offset[k]:offset[k+1]];grid=np.zeros(shape,np.float32);q=(a-origin)/D;ii=np.floor(q).astype(int);f=q-ii
  for dx in (0,1):
   for dy in (0,1):
    for dz in (0,1):
     v=ii+np.array([dx,dy,dz]);w=(f[:,0] if dx else 1-f[:,0])*(f[:,1] if dy else 1-f[:,1])*(f[:,2] if dz else 1-f[:,2]);valid=np.all((v>=0)&(v<shape),axis=1);np.add.at(grid,tuple(v[valid].T),w[valid]*PV/D**3)
  field=gaussian_filter(grid/np.maximum(norm,1e-6),1.05);field[~allowed]=0
  kernel_ml=float(field.sum(dtype=np.float64)*D**3/1000); saturated_ml=float(np.minimum(field,1).sum(dtype=np.float64)*D**3/1000)
  if prev is not None:field=.82*field+.18*prev
  prev=field.copy();field[~allowed]=0
  target=len(a)*PV; lo,hi=.015,1.6
  for _ in range(15):
   level=(lo+hi)*.5; occ=np.clip((field-level)/.22+.5,0,1);occ[~allowed]=0;occ[field<.001]=0
   if occ.sum()*D**3>target:lo=level
   else:hi=level
  level=(lo+hi)*.5;occ=np.clip((field-level)/.22+.5,0,1);occ[~allowed]=0;occ[field<.001]=0;surface=(field>=level)&allowed
  vol=float(occ.sum(dtype=np.float64)*D**3/1000);penetration=float(occ[ice].sum()*D**3/1000);front=np.max(np.where(surface,Z,-999),axis=2).T[::-1];thick=occ.sum(axis=2).T[::-1]*D;vis=front>-900;occluded=vis&(ice_front>front)
  rgb=np.zeros((*vis.shape,3),np.float32);rgb[:]=[35,13,19];rgb[ice_mask]=[116,128,146];depth=np.clip(thick/42,0,1);gy,gx=np.gradient(np.where(vis,front,0));shine=np.clip(.7-.07*gx+.06*gy,.20,1.35);color=np.stack([235-85*depth,95-68*depth,32-16*depth],-1)*shine[:,:,None];rgb[vis]=color[vis];rgb[occluded]=.60*rgb[occluded]+.40*np.array([160,170,185]);rgb=np.uint8(np.clip(rgb,0,255))
  im=Image.new('RGB',(W,H),(35,13,19));im.paste(Image.fromarray(rgb).resize((bw,bh),Image.Resampling.BILINEAR),(left,top_px));draw=ImageDraw.Draw(im)
  def px(x,y):return left+(x-xs[0]+D/2)*sc,top_px+(ys[-1]-y+D/2)*sc
  draw.line([px(-top,rim),px(-base,0),px(base,0),px(top,rim)],fill=(190,197,209),width=2);draw.line([px(-top,rim),px(top,rim)],fill=(100,112,123),width=1)
  draw.text((16,12),'ARANCIA / IMPLICIT SURFACE TEST',fill='white');draw.text((16,565),f'{k/FPS:5.2f} s  |  {len(a)*PV/1000:6.1f} mL particles',fill='white');draw.text((16,584),f'{vol:6.1f} mL reconstructed  |  static ice',fill=(222,176,145))
  enc.stdin.write(im.tobytes());stats.append({'frame':k,'t':k/FPS,'particle_ml':target/1000,'kernel_integral_ml':kernel_ml,'saturated_kernel_ml':saturated_ml,'binary_surface_ml':float(surface.sum()*D**3/1000),'surface_fraction_ml':vol,'volume_error_ml':vol-target/1000,'ice_overlap_ml':penetration,'iso_level':level,'visible_surface_pixels':int(vis.sum())})
  if k in keyframes:
   im.save(out/f'proof-{k:03}.jpg',quality=94)
   if surface.any() and (~surface).any():
    v,faces,_,_=marching_cubes(field,level=level,spacing=(D,D,D),allow_degenerate=False);v+=origin
    with (out/f'surface-{k:03}.obj').open('w') as h:
     h.write('# ARANCIA diagnostic liquid iso-surface; metres\n');h.writelines('v %.6f %.6f %.6f\n'%tuple(x/1000) for x in v);h.writelines('f %d %d %d\n'%tuple(x+1) for x in faces)
 enc.stdin.close();assert enc.wait()==0
 summary={'model':'boundary-normalized Gaussian particle field, fractional volume calibration and causal filtering; diagnostic only','voxel_mm':D,'frames':stats,'final':stats[-1],'max_abs_volume_error_ml':max(abs(x['volume_error_ml']) for x in stats),'max_ice_overlap_ml':max(x['ice_overlap_ml'] for x in stats)};(out/'surface-metrics.json').write_text(json.dumps(summary,indent=2));print(json.dumps({k:v for k,v in summary.items() if k!='frames'},indent=2))
if __name__=='__main__':main(*map(Path,sys.argv[1:]))
