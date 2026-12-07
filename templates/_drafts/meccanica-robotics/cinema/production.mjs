import {ORIGIN,L1,L2,BLANK,INSPECT,sampleProduction,clamp} from './production-math.mjs';
export function createProduction(T,scene,part){
 const mat=(color,metalness=.6,roughness=.35)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const steel=mat(0x969da0,.84,.26),dark=mat(0x292f32),black=mat(0x11171a,.3,.5),amber=mat(0xc96326,.3,.3),toolMat=mat(0xb5bdbd,.9,.2);
 const g=new T.Group();scene.add(g);
 function mesh(geo,m,p,x=0,y=0,z=0){const a=new T.Mesh(geo,m);a.position.set(x,y,z);a.castShadow=true;a.receiveShadow=true;p.add(a);return a;}
 const box=(w,h,d,m,p,x=0,y=0,z=0)=>mesh(new T.BoxGeometry(w,h,d),m,p,x,y,z);
 const cyl=(r,h,m,p,x=0,y=0,z=0,n=48)=>mesh(new T.CylinderGeometry(r,r,h,n),m,p,x,y,z);
 const torus=(r,t,m,p,x,y,z)=>mesh(new T.TorusGeometry(r,t,8,64),m,p,x,y,z);
 // One persistent workpiece replaces the earlier inspection-only placeholder.
 part.traverse(o=>{if(o.isMesh)o.geometry.dispose();});part.clear();
 const geos=[];for(let i=0;i<=40;i++){const t=i/40,m=(a,b)=>a+(b-a)*t;const points=[[m(0,.38),-.50],[.78,-.50],[.84,-.43],[.84,-.24],[m(.84,.59),-.16],[m(.84,.59),.33],[m(.80,.52),.50],[m(0,.38),.50],[m(0,.38),-.50]].map(v=>new T.Vector2(...v));geos.push(new T.LatheGeometry(points,96));}
 const body=mesh(geos[40],steel,part);body.rotation.x=-Math.PI/2;
 const detail=new T.Group();part.add(detail);for(let i=0;i<8;i++){const a=i*Math.PI/4;const bolt=cyl(.055,.014,black,detail,.69*Math.cos(a),.69*Math.sin(a),.508,12);bolt.rotation.x=Math.PI/2;torus(.057,.007,steel,detail,.69*Math.cos(a),.69*Math.sin(a),.518);}
 for(let i=0;i<7;i++)torus(.79-i*.012,.0025,dark,detail,0,0,.505);
 // Machining station: open-front workcell, actual chuck, cross slide and tool carriage.
 const cell=new T.Group();cell.position.set(...BLANK);g.add(cell);
 box(3.3,.46,3.15,dark,cell,0,-2.12,0);box(3.4,.15,3.2,steel,cell,0,-1.83,0);
 box(3.3,3.6,.26,dark,cell,0,0,-1.65);box(.18,3.6,2.8,dark,cell,-1.65,0,-.28);box(3.3,.22,3.1,dark,cell,0,1.8,-.2);
 for(let j=0;j<10;j++)box(3.05,.055,.07,black,cell,0,-1.35+j*.25,-1.48);
 const chuck=new T.Group();chuck.position.z=-.91;cell.add(chuck);const disk=cyl(.97,.55,dark,chuck);disk.rotation.x=Math.PI/2;torus(.89,.06,steel,chuck,0,0,.30);
 const jaws=[];for(let j=0;j<3;j++){const a=j*Math.PI*2/3,o=new T.Group();o.rotation.z=a;chuck.add(o);const jaw=box(.28,.48,.32,steel,o,0,.88,.42);jaws.push(jaw);for(let k=0;k<4;k++)box(.29,.04,.04,black,jaw,0,-.13+k*.08,.177);}
 const slide=new T.Group();cell.add(slide);box(.92,.48,.66,dark,slide,.58,-.18,0);box(.65,.20,.2,toolMat,slide,.03,0,0);const tip=mesh(new T.ConeGeometry(.12,.20,4),amber,slide,-.33,0,0);tip.rotation.z=Math.PI/2;
 for(const x of [-.50,.5])box(.14,.16,2.6,steel,cell,x,-1.59,.0);
 // Articulated transfer robot; FK geometry matches the pure analytic solver.
 const base=new T.Group();base.position.set(ORIGIN[0],0,ORIGIN[2]);g.add(base);cyl(.8,.3,dark,base,0,.15);cyl(.57,.6,amber,base,0,.58);
 const yaw=new T.Group();yaw.position.y=ORIGIN[1];base.add(yaw);
 const shoulder=new T.Group();yaw.add(shoulder);const elbow=new T.Group();elbow.position.x=L1;shoulder.add(elbow);
 function joint(p,r){const o=cyl(r,.54,steel,p);o.rotation.x=Math.PI/2;for(const z of [-.30,.30]){const cap=cyl(r*.67,.08,dark,p,0,0,z);cap.rotation.x=Math.PI/2;}}
 joint(shoulder,.45);joint(elbow,.34);
 box(L1,.52,.64,amber,shoulder,L1/2,0,0);box(L1*.66,.68,.69,amber,shoulder,L1*.38,0,0);box(L1*.72,.09,.12,steel,shoulder,L1*.51,.32,.18);
 box(L2,.40,.5,amber,elbow,L2/2,0,0);box(L2*.62,.53,.55,amber,elbow,L2*.40,0,0);box(L2*.68,.07,.1,black,elbow,L2*.45,.25,.18);
 const gripper=new T.Group();gripper.position.x=L2;elbow.add(gripper);box(.28,.46,.55,dark,gripper,-.35,0,0);
 const fingers=[-1,1].map(s=>box(.36,.12,.14,steel,gripper,-.04,s*.88,.14));
 // Localized deterministic spark field; no full-screen flash or random frame state.
 const N=160,xyz=new Float32Array(N*3),colors=new Float32Array(N*3);
 for(let i=0;i<N;i++){colors.set([1,.36+.48*((i*37%101)/100),.08+.25*((i*19%97)/96)],3*i);}
 const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(xyz,3));sg.setAttribute('color',new T.BufferAttribute(colors,3));
 const sm=new T.PointsMaterial({size:.047,vertexColors:true,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});const sparks=new T.Points(sg,sm);sparks.frustumCulled=false;g.add(sparks);
 const cutLight=new T.PointLight(0xffa65b,0,4,2);g.add(cutLight);const key=new T.SpotLight(0xffe1c2,105,13,.75,.5,2);key.position.set(-3.5,5.4,-12.1);key.target.position.set(...BLANK);g.add(key,key.target);
 const rim=new T.PointLight(0xa2c6e8,35,9,2);rim.position.set(2,3.7,-17.4);g.add(rim);
 function render(p){const s=sampleProduction(p);part.position.set(...s.work);part.rotation.set(0,0,s.spin);body.geometry=geos[Math.round(s.shape*40)];detail.visible=s.shape>.995;chuck.rotation.z=s.spin;
 jaws.forEach(j=>j.position.y=.86+.28*clamp((p-.55)/.12));slide.position.set(1.53-.32*s.tool-.24*s.shape*s.tool,0,-.39+.7*s.shape);
 yaw.rotation.y=s.joints.yaw;shoulder.rotation.z=s.joints.shoulder;elbow.rotation.z=s.joints.elbow;gripper.rotation.z=-(s.joints.shoulder+s.joints.elbow);fingers.forEach((f,i)=>{f.position.y=(i===0?-1:1)*(s.gripped?.78:1.02);});
 const origin=[BLANK[0]+.8-.22*s.shape,BLANK[1],BLANK[2]+slide.position.z];for(let i=0;i<N;i++){const u=((i*83%157)/157+p*17)%1,v=(i*47%149)/149,w=(i*29%137)/137;xyz[3*i]=origin[0]+u*(.24+v*1.4);xyz[3*i+1]=origin[1]+u*(.22+w*.9)-u*u*1.25;xyz[3*i+2]=origin[2]+(v-.5)*u*1.9;}
 sg.attributes.position.needsUpdate=true;sm.opacity=.82*s.cut;sparks.visible=s.cut>.002;cutLight.position.set(...origin);cutLight.intensity=22*s.cut;
 return s;}
 return {render};
}
