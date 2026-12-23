import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createBoxNote} from './box-note';

export function createKaleido(){
const cakes:T.Group[]=[],map=new T.TextureLoader().load('/kaleido/cream.webp')
map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
// Cake coordinates in the 800-unit overhead studio photograph, from centre to rim.
const corners=[
[295,438,125,501,103,440,273,380],
[271,340,116,267,146,215,300,294],
[322,256,253,99,309,78,379,233],
[426,245,517,88,569,117,479,268],
[497,305,677,235,700,289,524,357],
[520,396,690,480,656,533,491,448],
[461,470,550,645,498,666,407,494],
[368,491,272,660,221,630,318,461]]
const toppings=[
[[193,437,38,5,5,.12],[185,440,45,5,8,-.76]],
[[175,256,8,6,5],[190,266,6,7,5],[198,260,8,6,6],[204,274,9,8,7],[216,267,7,6,5],[222,282,7,6,6],[233,285,6,6,4],[184,277,6,5,4]],
[[311,146,30,18,13,.86],[300,121,17,9,3]],
[[496,173,11,10,8],[519,164,10,10,9],[507,149,10,10,10],[527,146,10,9,7],[493,153,9,8,6],[510,135,11,10,8],[523,125,12,9,7]],
[],
[[581,439,13,13,13],[605,450,13,13,13],[581,464,14,13,14],[612,475,14,13,14]],
[],[]]
function height(i:number,x:number,y:number,u:number,v:number){
 const noise=Math.sin(x*1.53+y*.43)*Math.cos(y*1.12-x*.45)
 let h=0
 for(const [a,b,w,d,r,t=0] of toppings[i]){
 const dx=x-a,dy=y-b,X=(dx*Math.cos(t)+dy*Math.sin(t))/w,Y=(dy*Math.cos(t)-dx*Math.sin(t))/d
 const q=i===3||i===1?Math.max(Math.abs(X),Math.abs(Y))**6:X*X+Y*Y
 h=Math.max(h,r*Math.sqrt(Math.max(0,1-q)))
 }
 if(i===4||i===6||i===7){
 const span=i===4?.39:i===6?.26:.15
 const band=Math.max(0,1-((v-.5)/span)**2-((u-.5)/.41)**2)
 h=band*(i===4?4.4+noise*1.6+1.6*Math.sin(x*.7)*Math.cos(y*.84):i===6?1.25+noise:1.1+noise)
 }
 return 40.1+Math.min(1,55*u,55*(1-u),26*v,26*(1-v))*(.7+h+.06*noise)
}

let seed=423
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const grain=()=>random()-.5
const carton=new T.MeshStandardMaterial({color:0xffddb1,roughness:.84,envMapIntensity:.54})
const ink=new T.MeshStandardMaterial({color:0x621125,roughness:.8,envMapIntensity:.22})
function tray(parent:T.Group){
 function place(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number){
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=true;parent.add(m);return m
 }
 const panel=(w:number,h:number,d:number,x:number,y:number,z:number)=>place(new RoundedBoxGeometry(w,h,d,3,.38),carton,x,y,z)
 panel(109.8,1.1,39.9,0,.65,0)
 // Cream return folds on short faces, single burgundy arches on the two long faces.
 for(const sign of [-1,1]){
 panel(1.25,36.4,39.9,sign*54.3,18.2,0)
 const wall=place(new T.BoxGeometry(108.1,40,1.2,108,1,1),carton,0,20,sign*19.4)
 const rimPoints=wall.geometry.attributes.position
 for(let n=0;n<rimPoints.count;n++){
  const y=rimPoints.getY(n),x=Math.abs(rimPoints.getX(n))
  if(y>18)rimPoints.setY(n,y-3.6*Math.pow(x/54.05,30))
 }
 wall.geometry.computeVertexNormals()
 const shape=new T.Path()
 shape.moveTo(-4.18,36.8);shape.lineTo(-4.18,23.8)
 shape.absarc(0,23.8,4.18,Math.PI,2*Math.PI,false)
 shape.lineTo(4.18,36.8)
 const points=shape.getPoints(20).map(v=>new T.Vector3(v.x,v.y,0))
 const curve=new T.CurvePath<T.Vector3>()
 for(let j=1;j<points.length;j++)curve.add(new T.LineCurve3(points[j-1],points[j]))
 const arch=new T.TubeGeometry(curve,72,.37,7,false)
 for(let j=0;j<8;j++)place(arch,ink,(j-3.5)*13.05,0,sign*20.01)
 }
}

function cup(parent:T.Group,i:number){
 tray(parent)
 const cake=new T.Group();parent.add(cake);cakes.push(cake);cake.scale.set(.973,.95,.967);cake.position.y=.4
 const [a,b,c,d,e,f,g,h]=corners[i]
 const colors=[0xf8daaa,0x3c1407,0xaa0606,0xf9a300,0x868321,0x440928,0xf8bf16,0x913903]
 function mesh(geo:T.BufferGeometry,mat:T.MeshStandardMaterialParameters,x=0,y=0,z=0){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({envMapIntensity:.42,...mat}))
  m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;cake.add(m);return m
 }
 function rounded(w:number,t:number,l:number,r:number,mat:T.MeshStandardMaterialParameters,x:number,y:number,z:number){return mesh(new RoundedBoxGeometry(w,t,l,3,r),mat,x,y,z)}
 const W=104,D=35.6
 rounded(106,8,37,1.3,{color:0xae7237},0,5,0)
 rounded(105.8,30.2,37,1.25,{color:0xffedbf,roughness:.82},0,24,0)
 rounded(105,3,36.6,1.1,{color:colors[i]},0,39.2,0)
 const P=[],U=[],C=[],I=[],N=135,M=48
 for(let j=0;j<=M;j++)for(let k=0;k<=N;k++){
  const u=k/N,v=j/M,x=(a*(1-u)+c*u)*(1-v)+(g*(1-u)+e*u)*v,y=(b*(1-u)+d*u)*(1-v)+(h*(1-u)+f*u)*v
  const edge=Math.min(u*W,(1-u)*W,v*D,(1-v)*D)
  const r=P.length/3,level=41.15+.028*Math.sin(x*.15+y*.11)+grain()*.018-.99*Math.exp(-edge*1.6)
  const ao=.95-.26*Math.exp(-edge*.44)+grain()*.032
  C.push(ao,ao,ao)
  P.push((u-.5)*W,level+(i===6||i===7||i===4?Math.max(0,height(i,x,y,u,v)-40.9)*.75:0),(.5-v)*D)
  // Sample a bare patch of glaze beneath the raised fruit to avoid duplicate shadows.
  const clean=[.11,.14,.20,.17,0,.16,0,0][i]
  const t=clean?(.035+clean*(.5+.5*Math.sin(u*7))):u
  const X=(a*(1-t)+c*t)*(1-v)+(g*(1-t)+e*t)*v
  const Y=(b*(1-t)+d*t)*(1-v)+(h*(1-t)+f*t)*v
  U.push(X/800,1-Y/800)
  if(k&&j)I.push(r-N-2,r-N-1,r,r-N-2,r,r-1)
 }
 const surface=new T.BufferGeometry()
 for(const [key,arr,n] of [['position',P,3],['uv',U,2],['color',C,3] ] as const)surface.setAttribute(key,new T.Float32BufferAttribute(arr,n))
 surface.setIndex(I);surface.computeVertexNormals()
 mesh(surface,{map,vertexColors:true,roughness:i===0?.58:.44,bumpMap:map,bumpScale:.12,envMapIntensity:.13})
 // Keep each topping registered to its position in the overhead photo.
 function local(X:number,Y:number){
 let u=.5,v=.5
 for(let k=0;k<6;k++){
 const A=(c-a)*(1-v)+(e-g)*v,B=(g-a)*(1-u)+(e-c)*u,F=(d-b)*(1-v)+(f-h)*v,G=(h-b)*(1-u)+(f-d)*u
 const dx=X-(a*(1-u)+c*u)*(1-v)-(g*(1-u)+e*u)*v,dy=Y-(b*(1-u)+d*u)*(1-v)-(h*(1-u)+f*u)*v
 u+=(dx*G-dy*B)/(A*G-B*F);v+=(dy*A-dx*F)/(A*G-B*F)
 }
 return [(u-.5)*W,(.5-v)*D]
 }
 function project(geo:T.BufferGeometry,X:number,Y:number,sx:number,sy:number,rx:number,rz:number,angle=0){
 const p=geo.attributes.position
 for(let k=0;k<p.count;k++){
 const u=p.getX(k)/rx*sx,v=-p.getZ(k)/rz*sy
 geo.attributes.uv.setXY(k,(X+u*Math.cos(angle)-v*Math.sin(angle))/800,1-(Y+u*Math.sin(angle)+v*Math.cos(angle))/800)
 }
 return geo
 }
 const ell=(rx:number,ry:number,rz:number)=>new T.SphereGeometry(1,40,28).scale(rx,ry,rz)
 for(const [X,Y,,,r,angle=0] of toppings[i]){
 const [x,z]=local(X,Y)
 if(i===5){
 const radius=7.35+grain()*.5
 const geo=project(ell(radius,radius*.94,radius),X,Y,12.8,12.8,radius,radius)
 const berry=mesh(geo,{map,roughness:.66,envMapIntensity:.26,bumpMap:map,bumpScale:.32},x,46.9,z)
 berry.rotation.x=grain()*.55;berry.rotation.z=grain()*.45
 }else if(i===2&&r===13){
 const geo=ell(17,9,10.5),p=geo.attributes.position
 for(let k=0;k<p.count;k++){const t=p.getX(k)/17;p.setXYZ(k,p.getX(k),p.getY(k)*(.96+.4*t),p.getZ(k)*(.96+.44*t))}
 geo.computeVertexNormals()
 const fruit=mesh(project(geo,310,146,28,17,17,10.5,angle+Math.PI),{map,bumpMap:map,bumpScale:.38,roughness:.42},x,42,z)
 fruit.rotation.y=.35;fruit.rotation.z=-.18
 for(let t=0;t<6;t++){
 const leaf=mesh(ell(6,.6,1.65),{color:[0x47651c,0x71832c,0x304d16][t%3]},x+13+4*Math.cos(t),46+grain()*2,z-5+4*Math.sin(t));leaf.rotation.y=-t;leaf.rotation.z=grain()*.7
 }
 }else if(i===3||i===1){
 const size=i===3?10+grain()*2:6.6+grain()*2
 const m=rounded(size, size*.88,size*.92,i===3?2.2:.85,{color:i===3?[0xffb000,0xffc520,0xf79808][Math.floor(random()*3)]:[0x482213,0x351309,0x652f1b][Math.floor(random()*3)],roughness:i===3?.39:.66},x,44+grain()*2,z)
 m.rotation.set(grain()*.58,random()*3,grain()*.6)
 }else if(i===0){
 const [xx,zz]=local(X+20*Math.cos(angle),Y+20*Math.sin(angle))
 const stick=rounded(45,4.5,5.5,1,{color:0xffe3a7,roughness:.48},x,r===5?43.2:47.6,z)
 stick.rotation.y=Math.atan2(z-zz,xx-x);stick.rotation.z=.035
 }}
 // Fragment clusters across the nut, chocolate and caramel glazes.
 if([1,4,7].includes(i)){
 const geo=new T.DodecahedronGeometry(1,0), n=[0,31,0,0,142,0,0,21][i]
 const mat=new T.MeshStandardMaterial({roughness:.66,envMapIntensity:.33})
 const pieces=new T.InstancedMesh(geo,mat,n),o=new T.Object3D()
 const palette=i===4?[0x81902c,0xb69735,0x62610e,0xbfc656,0x6d491e,0x94a326]:i===1?[0x43190d,0x71371d,0x301509]:[0xffeac0,0xf8cf9a]
 for(let j=0;j<n;j++){
 const u=grain()*2,sz=(i===4?2.6:i===1?1.55:1.04)*(.3+random()*.83)
 o.position.set(u*(i===4?39:23),41.4+sz*(.4+random()*(1-Math.abs(u))*1.8),grain()*(i===4?18:11)*(1-.6*Math.abs(u)))
 o.scale.set(sz*1.3,sz*.83,sz);o.rotation.set(random()*4,random()*4,random()*4);o.updateMatrix()
 pieces.setMatrixAt(j,o.matrix);pieces.setColorAt(j,new T.Color(palette[Math.floor(random()*palette.length)]))
 }
 pieces.castShadow=pieces.receiveShadow=true;cake.add(pieces)
 }
 if(i===6)for(let k=0;k<9;k++){
 const pts=[],start=grain()*53,z=grain()*12
 for(let j=0;j<=12;j++)pts.push(new T.Vector3(start+j,42.4+1.3*Math.sin(j*.44),z+2*Math.cos(j*.42+k)))
 mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),18,.35,6,false),{color:0xffdf67})
 }
}

return {cup,...createBoxNote(true,true),
 show(visible:boolean){cakes.forEach(cake=>cake.visible=visible)},
 dispose(){
  map.dispose();carton.dispose();ink.dispose();
  cakes.forEach(cake=>cake.traverse(m=>{
   if(m instanceof T.InstancedMesh)m.dispose();
   if(m instanceof T.Mesh)m.material.dispose();
  }));
 }
}
}
