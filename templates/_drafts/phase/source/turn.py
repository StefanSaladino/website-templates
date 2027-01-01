"""Turns the first two cubes a little while they fall, so they read as cubes. All of it is gone once the third one has landed.
The first is turned about the vertical, to show two sides. The second tumbles less on its way down."""
import json,numpy as np
from scipy.spatial.transform import Rotation as Ro
LAND=44+1/7;SIM='/home/user/work/sim/'
def ease(a,b,f):t=np.clip((f-a)/(b-a),0,1);return float(t*t*(3-2*t))
def turned(D,F):
    if F<58: # first cube
        a=-np.radians(26)*(1-ease(51.5,58,F));q=np.array(D['ice'][0]);c,s=np.cos(a),np.sin(a)
        q[3:]=(q[3:].reshape(3,3)@np.array([[c,0,s],[0,1,0],[-s,0,c]]).T).ravel();D['ice'][0]=q.tolist()
    if F<LAND: # second cube: a third of its tumble, measured from the pose it lands in
        E=np.array(json.load(open(f'{SIM}f{LAND:.3f}.json'))['ice'][1][3:]).reshape(3,3);q=np.array(D['ice'][1]);v=Ro.from_matrix(E.T@q[3:].reshape(3,3)).as_rotvec()
        q[3:]=(E@Ro.from_rotvec(v*.35).as_matrix()).ravel();D['ice'][1]=q.tolist()
    return D
