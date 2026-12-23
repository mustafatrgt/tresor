import * as T from 'three';
const cuts=[
[272,282,69,334,85,198,62,261],
[273,253,124,168,212,83,168,121],
[299,244,247,60,384,70,315,35],
[318,259,417,94,501,189,465,132],
[329,280,525,227,511,365,555,286],
[319,307,484,406,390,486,449,453],
[298,317,350,495,221,490,286,511],
[273,299,184,471,97,369,136,423]]
const relief=[
[[101,226,24,18,8],[101,274,23,22,9],[155,288,20,22,6],[225,283,12,12,5]],
[[204,108,34,28,9,-.6],[185,168,32,26,10,.4],[237,217,32,24,9]],
[[315,65,39,36,10],[308,166,27,32,9],[340,130,17,23,6]],
[[401,194,21,21,12],[433,158,23,22,11],[474,186,32,26,9],[448,129,20,14,6]],
[[499,314,76,30,9,-.72]],
[[364,355,31,24,10,.4],[413,397,34,27,9],[401,455,32,24,10]],
[[252,437,8,17,5],[276,471,9,15,5],[244,481,8,13,4]],
[[131,375,31,34,5],[155,398,32,33,6],[178,423,29,34,7]]]
export function createFiesta() {
const slices:T.Group[]=[]
const materials:T.Material[]=[]
let photo:T.Texture | undefined
function cup(cup:T.Group,i:number){
if(!photo){photo=new T.TextureLoader().load('/fiesta/cream.webp');photo.colorSpace=T.SRGBColorSpace;photo.anisotropy=8}
const cake=new T.Group();cup.add(cake);slices.push(cake)
const [a,b,c,d,e,f,mx,my]=cuts[i],N=72,pts=[],uv=[],ix=[]
const point=(u:number,v:number)=>[-73+111*u,(2*v-u)*32.4]
const top=41
for(let j=0;j<=N;j++)for(let k=0;k<=j;k++){
 const u=j/N,v=k/N,[x,z]=point(u,v),q=j?k/j:0,bend=4*q*(1-q)*u*u,px=a*(1-u)+c*(u-v)+e*v+bend*(mx-(c+e)/2),py=b*(1-u)+d*(u-v)+f*v+bend*(my-(d+f)/2)
 let h=0
 for(const [cx,cy,w,l,r,t=0] of relief[i]){
 const dx=px-cx,dy=py-cy,X=dx*Math.cos(t)+dy*Math.sin(t),Y=dy*Math.cos(t)-dx*Math.sin(t)
 h=Math.max(h,r*Math.sqrt(Math.max(0,1-(X/w)**2-(Y/l)**2)))
 }
 const noise=Math.sin(px*.51+py*.13)*Math.cos(py*.31)
 const wave=Math.sin(38*u+1.4*Math.cos(12*q*u))
 h+=Math.min(1,12*v,12*(u-v),18*(1-u))*(1.4+wave*.95+noise*.32)*Math.max(0,1-h/6)
 const n=pts.length/3
 pts.push(x,top+h+.08*noise,z);uv.push((px-40)/530,1-(py-20)/510)
 if(k<j)ix.push(n,n-j,n+1)
 if(k>0&&k<j)ix.push(n,n-j-1,n-j)
}
const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals()
const surface=new T.Mesh(geo,new T.MeshStandardMaterial({map:photo,side:T.DoubleSide,roughness:.74,bumpMap:photo,bumpScale:.35}))
surface.castShadow=surface.receiveShadow=true;cake.add(surface);materials.push(surface.material)
const layers=[[1,8,0xa36739],[8,20,i===6?0x593128:0xe6bd86],[20,25,[0x542310,0xae1540,0xb37130,0x93923d,0xbc2140,0xbf8645,0x35180f,0xf5ca50][i]],[25,38,i===6?0x633620:0xffe2ad],[38,41.1,[0xd48586,0xdd8680,0x673a24,0xffcdc1,0xb96227,0xda827b,0x929124,0xf5ce6b][i]]]
for(const [lo,hi,color] of layers){
const shape=new T.Shape();shape.moveTo(-73,0);shape.lineTo(38,32.4);shape.lineTo(38,-32.4);shape.closePath()
const mesh=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:hi-lo,bevelEnabled:false}),new T.MeshStandardMaterial({color,roughness:.8}))
mesh.rotation.x=-Math.PI/2;mesh.position.y=lo;cake.add(mesh);materials.push(mesh.material)
}
}
let paint=(_value:string)=>{void _value}
function lid(tex:T.Texture){
 const original=tex.image as HTMLImageElement,canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')!
 canvas.width=2100;canvas.height=Math.round(2100*original.height/original.width)
 ctx.drawImage(original,0,0,canvas.width,canvas.height)
 const clean=ctx.getImageData(800,1007,500,170)
 tex.image=canvas
 paint=(value:string)=>{
 ctx.putImageData(clean,800,1007)
 let lines:string[]=[],size=67

 for(;size>=10;size--){
 ctx.font='italic '+size+'px Georgia,serif'
 lines=[]
 for(const para of value.trim().split('\n')){
 let line=''
 for(const word of para.split(/\s+/)){
 if(line&&ctx.measureText(line+' '+word).width>470){lines.push(line);line=''}
 if(line)line+=' '
 for(const ch of word){if(ctx.measureText(line+ch).width>470){lines.push(line);line=''}line+=ch}
 }
 lines.push(line)
 }
 if(lines.length*size*1.15<=152)break
 }
 ctx.fillStyle='#59182b';ctx.textAlign='center';ctx.textBaseline='middle'
 if(size>=10) lines.forEach((line,i)=>ctx.fillText(line,1050,1090+(i-(lines.length-1)/2)*size*1.15,470))

 tex.needsUpdate=true
 }
 paint(current)
}
let current=''
return {cup,lid,write(value:string){current=value;paint(value)},show(visible:boolean){slices.forEach(slice=>slice.visible=visible)},dispose(){materials.forEach(m=>m.dispose());photo?.dispose()}}
}
