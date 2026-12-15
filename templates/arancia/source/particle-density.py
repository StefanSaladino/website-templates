"""Measure point-cloud support and test fixed, non-volume-calibrated density surfaces.
Native OpenVDB index coordinates only. Do not assume physical units or mass.
"""
import json,sys
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
p=Path(sys.argv[1])
frames=(3,10,18,25,30,36)
report={}
# Fixed sampling and thresholds across all frames; no per-frame target volume.
spacing=.5
for mode in ('pool','recessed'):
 rows={}
 for f in frames:
  data=np.fromfile(p/mode/f'{f:03d}.f32',dtype='<f4').reshape(-1,3)
  assert len(data)>100 and np.isfinite(data).all()
  meta=(p/mode/f'{f:03d}.txt').read_text().split()
  assert len(data)==int(meta[0])
  lo=np.floor(data.min(0))-4;hi=np.ceil(data.max(0))+4
  shape=np.ceil((hi-lo)/spacing).astype(int)+1
  assert np.prod(shape)<32_000_000,shape
  ij=np.rint((data-lo)/spacing).astype(int)
  hist=np.zeros(shape,dtype=np.float32)
  np.add.at(hist,tuple(ij.T),1)
  # Density in particles per native VDB index voxel.
  density=gaussian_filter(hist,sigma=1.0/spacing,mode='constant')/spacing**3
  vox,counts=np.unique(np.floor(data).astype(np.int32),axis=0,return_counts=True)
  row={'particle_count':len(data),'vdb_voxel_size':[float(x) for x in meta[1:]],'index_bounds':[data.min(0).tolist(),data.max(0).tolist()],'index_percentiles_05_50_95':np.percentile(data,[5,50,95],axis=0).tolist(),'index_covariance_eigenvalues':np.linalg.eigvalsh(np.cov(data.T)).tolist(),'occupied_native_cells':len(vox),'points_per_occupied_cell_percentiles':np.percentile(counts,[10,50,90,99]).tolist(),'density_surfaces':{}}
  for threshold in (1,2,4,8,16):
   # Volume of voxelized support, not physical liquid mass.
   volume=float(np.count_nonzero(density>=threshold)*spacing**3)
   item={'threshold_particles_per_index_voxel':threshold,'support_volume_index_voxels':volume}
   if density.max()>threshold:
    verts,faces,_,_=marching_cubes(density,level=threshold,spacing=(spacing,)*3,allow_degenerate=False)
    verts+=lo
    tri=verts[faces]
    meshvol=float(abs(np.einsum('ij,ij->i',tri[:,0],np.cross(tri[:,1],tri[:,2])).sum()/6))
    item.update(mesh_volume_index_voxels=meshvol,vertices=len(verts),faces=len(faces))
    if threshold in (2,4,8):
     np.savez_compressed(p/mode/f'{f:03d}-density-{threshold}.npz',vertices=verts,faces=faces)
   row['density_surfaces'][str(threshold)]=item
  rows[str(f)]=row
 report[mode]=rows
(p/'spatial-report.json').write_text(json.dumps({'index_space_only':True,'spacing':spacing,'gaussian_sigma_native_voxels':1,'modes':report},indent=2))
for mode,rows in report.items():
 print(mode)
 for f,row in rows.items():
  print(f,'count',row['particle_count'],'occupied',row['occupied_native_cells'],'p05-p95',np.round(np.array(row['index_percentiles_05_50_95'])[2]-np.array(row['index_percentiles_05_50_95'])[0],2).tolist(),'volumes',{k:round(v['support_volume_index_voxels'],2) for k,v in row['density_surfaces'].items()})
