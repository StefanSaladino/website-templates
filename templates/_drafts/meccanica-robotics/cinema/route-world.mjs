export function buildRouteWorld(T,scene,camera){
 const mesh=(geo,mat,parent,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;};
 const standard=(c,metalness=.4,roughness=.48)=>new T.MeshStandardMaterial({color:c,metalness,roughness});
 const dark=standard(0x343a3c),steel=standard(0x929b9d,.75,.3),amber=standard(0xa65d2a),warm=standard(0xc2b9a4,.05,.7);
 const box=(w,h,d,m,g,x=0,y=0,z=0)=>mesh(new T.BoxGeometry(w,h,d),m,g,x,y,z);
 const room=new T.Group();room.position.set(6.1,0,-21.1);scene.add(room);
 box(4.8,.2,6.8,steel,room,0,.1,0);box(4.8,4.2,.18,warm,room,0,2.1,-3.2);box(.18,4.2,6.6,dark,room,-2.4,2.1,0);box(.18,4.2,6.6,dark,room,2.4,2.1,0);box(4.8,.2,6.6,dark,room,0,4.2,0);
 for(let j=0;j<9;j++)box(.025,3.75,.03,dark,room,-2.1+j*.52,2,-3.08);
 const emit=new T.MeshBasicMaterial({color:0xffe3bc});for(const x of [-1.4,1.4])box(.16,.07,4.2,emit,room,x,4.04,-.45);
 const light=new T.PointLight(0xffe4c7,95,9,2);light.position.set(0,3.4,0);room.add(light);
 box(2.6,.13,1.1,steel,room,.35,1.13,-1.5);for(const x of [-.75,1.45])box(.16,1.05,.74,dark,room,x,.55,-1.5);
 const monitor=box(.94,.56,.08,dark,room,.45,1.64,-1.8);for(const x of [-1.75,1.75]){box(.12,.12,3.4,steel,room,x,2.82,-1.1);box(.07,.06,3.3,emit,room,x,2.72,-1.1);}box(2.7,.075,.9,steel,room,.35,1.21,-1.5);box(.44,.65,.45,dark,room,.36,.55,-.45);box(.48,.08,.5,steel,room,.36,.91,-.45);box(1.6,1.1,.08,steel,room,1.15,2.25,-3.02);box(1.43,.93,.035,dark,room,1.15,2.25,-2.96);for(let i=0;i<4;i++)box(.82-i*.12,.018,.016,emit,room,1.0,2.51-i*.14,-2.925);box(.83,.44,.015,standard(0x52646c,.2,.8),monitor,0,0,.048);
 // A coordinated workcell rail and inspection structure inhabit the existing factory, not a second scene.
 for(const x of [4.5,6.25]){box(.13,.18,5.4,steel,scene,x,.14,-13.6);for(let z=-11;z>=-16;z-=.5)box(.33,.12,.12,amber,scene,x,.22,z);}
 for(const x of [3.7,7.4]){box(.2,4.6,.2,steel,scene,x,2.3,-16.8);box(.2,4.6,.2,steel,scene,x,2.3,-11.1);}box(3.9,.24,.23,steel,scene,5.55,4.45,-16.8);box(3.9,.24,.23,steel,scene,5.55,4.45,-11.1);
 const gate=new T.Group();gate.visible=false;camera.add(gate);scene.add(camera);gate.position.z=-.48;
 // Camera-space physical occluders: full opaque steel behind decorative plates at the cut.
 const basic=c=>new T.MeshBasicMaterial({color:c,fog:false});const backing=basic(0x171b1e),face=basic(0x41494e),edge=basic(0x858e90),inset=basic(0x242a2e),hot=basic(0xe6a165);
 const leaves=[];for(const side of [-1,1]){const leaf=new T.Group();gate.add(leaf);box(1.03,2.14,.035,backing,leaf);box(.98,1.99,.045,face,leaf,0,0,.024);box(.036,2.03,.06,edge,leaf,-side*.47,0,.052);for(let k=0;k<5;k++)box(.78,.055,.04,inset,leaf,0,-.79+k*.39,.054);for(const y of [-.86,.86])box(.8,.025,.04,edge,leaf,0,y,.07);leaves.push({side,leaf});}
 const weld=new T.Group();gate.add(weld);for(let j=0;j<23;j++){const a=(j*2.39996);const line=box(.015,.10+(j%5)*.025,.012,hot,weld,0,0,.10);line.rotation.z=a;line.userData={a,r:.15+(j%8)*.065};}
 function renderGate(state,aspect,fov,kind){gate.visible=state.cover>.001;if(!gate.visible)return;const h=Math.tan(fov*Math.PI/360)*.48;gate.scale.set(h*aspect*1.1,h*1.1,1);const c=state.cover;for(const {side,leaf} of leaves){leaf.position.set(side*(.505+1.12*(1-c)),0,0);leaf.rotation.z=kind==='housing'?side*.13*(1-c):0;leaf.rotation.y=kind==='housing'?side*.18*(1-c):0;}
 weld.visible=kind==='welding'&&c>.25&&c<.999;weld.children.forEach((o,j)=>{const {a,r}=o.userData;const f=(1-c)*.7+r;o.position.set(Math.cos(a)*f,Math.sin(a)*f,.10);});}
 return {renderGate};
}
