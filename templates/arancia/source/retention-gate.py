"""Compare two completed short Mantaflow tests. Diagnostic gate, not mass conservation.
Usage: python retention-gate.py control/fluid-checks.json ice/fluid-checks.json
        python retention-gate.py --self-test
"""
import argparse,json,math
from pathlib import Path
FRAMES=('3','10','18','25','30','36')
LIMITS={'minimum_final_ml':10.0,'minimum_final_to_stop_volume_ratio':.75,'max_below_floor_vertex_fraction':.01,'max_outside_wall_vertex_fraction':.02,'max_final_external_component_fraction':.03}
def evaluate(j,mode):
 issues=[]
 if j.get('mode')!=mode:issues.append('wrong test mode')
 if j.get('resolution')!=144 or j.get('frames')!=36 or j.get('fps')!=30:issues.append('incompatible bake settings')
 if j.get('mesh_cache_files',0)<36:issues.append('incomplete cache')
 counts=j.get('mesh_counts',{})
 if any(f not in counts for f in FRAMES):return {'mode':mode,'pass':False,'issues':issues+['missing sample frames']}
 def vol(f):
  x=counts[f].get('estimated_mesh_volume_ml')
  return x if isinstance(x,(int,float)) and math.isfinite(x) and x>=0 else None
 if any(not counts[f].get('closed_mesh') or vol(f) is None for f in FRAMES):issues.append('nonclosed or invalid sampled mesh')
 start,end=vol('25'),vol('36');ratio=end/start if start and end is not None else None
 if end is None or end<LIMITS['minimum_final_ml']:issues.append('final mesh volume too small')
 if ratio is None or ratio<LIMITS['minimum_final_to_stop_volume_ratio']:issues.append('excessive reconstructed volume loss after inflow stops')
 floor=[];wall=[]
 for f in FRAMES:
  row=counts[f];n=row.get('vertices',0)
  if n<=8:issues.append('degenerate mesh at '+f);continue
  floor.append(row.get('vertices_below_floor',n)/n)
  nb=row.get('vertices_below_rim',0);outside=row.get('sampled_vertices_outside_inner_radius',n)
  wall.append(outside/max(1,nb))
 max_floor=max(floor,default=1);max_wall=max(wall,default=1)
 if max_floor>LIMITS['max_below_floor_vertex_fraction']:issues.append('below-floor mesh samples')
 if max_wall>LIMITS['max_outside_wall_vertex_fraction']:issues.append('outside-wall mesh samples')
 last=counts['36'];external=last.get('external_centroid_component_volume_ml');under=last.get('below_floor_centroid_component_volume_ml')
 fraction=max(external,under)/end if end and isinstance(external,(int,float)) and isinstance(under,(int,float)) else None
 if fraction is None or fraction>LIMITS['max_final_external_component_fraction']:issues.append('external or below-floor final components')
 return {'mode':mode,'pass':not issues,'issues':issues,'stop_frame_volume_ml':start,'final_volume_ml':end,'final_to_stop_ratio':ratio,'max_below_floor_vertex_fraction':max_floor,'max_outside_wall_vertex_fraction':max_wall,'max_final_external_component_fraction':fraction,'blender':j.get('blender')}
def compare(control,ice):
 results=[evaluate(control,'control'),evaluate(ice,'ice')]
 comparable=bool(control.get('blender')) and control.get('blender')==ice.get('blender') and control.get('domain_metres')==ice.get('domain_metres') and control.get('inflow_speed_m_s')==ice.get('inflow_speed_m_s')
 return {'pass':comparable and all(x['pass'] for x in results),'comparable':comparable,'tests':results,'thresholds':LIMITS,'limitations':['Engineering screening thresholds, not measured physical tolerances','Mesh reconstruction volume is not conserved mass','Sampled vertices are not leaked volume','Centroid classification can miss connected leaks','Visual approval and delivered flux remain separate requirements']}
def fixture(mode):
 return {'mode':mode,'resolution':144,'frames':36,'fps':30,'mesh_cache_files':36,'blender':'4.2.22 LTS','domain_metres':[.12,.12,.24],'inflow_speed_m_s':[.4,0,-.65],'mesh_counts':{f:{'closed_mesh':True,'estimated_mesh_volume_ml':30,'vertices':1000,'vertices_below_floor':0,'vertices_below_rim':900,'sampled_vertices_outside_inner_radius':0,'external_centroid_component_volume_ml':0,'below_floor_centroid_component_volume_ml':0} for f in FRAMES}}
def selftest():
 a,b=fixture('control'),fixture('ice');assert compare(a,b)['pass']
 b['mesh_counts']['36']['estimated_mesh_volume_ml']=5;assert not compare(a,b)['pass']
 b=fixture('ice');b['mesh_counts']['25']['vertices_below_floor']=50;assert not compare(a,b)['pass']
 b=fixture('ice');b['blender']='4.0.2';assert not compare(a,b)['pass']
 b=fixture('ice');del b['mesh_counts']['36'];assert not compare(a,b)['pass']
 print('5 synthetic gate cases passed')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('control',nargs='?');p.add_argument('ice',nargs='?');p.add_argument('--self-test',action='store_true');a=p.parse_args()
 if a.self_test:selftest()
 elif a.control and a.ice:
  j=compare(json.loads(Path(a.control).read_text()),json.loads(Path(a.ice).read_text()));print(json.dumps(j,indent=2));raise SystemExit(0 if j['pass'] else 2)
 else:p.error('provide both diagnostic files or --self-test')
