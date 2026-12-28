import {drawLid,layoutNote,loadNoteFont} from '@/lib/note-layout';
import {renderWindow,windows,windowSize,type Photos} from '@/lib/palais-photos';
import * as T from 'three';

export function createPalais(){
const cakes:T.Group[]=[],sleeves:T.Object3D[]=[]
let message=''
let seed=85493
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const jitter=()=>rnd()-.5, tau=2*Math.PI
const textures=['strawberry','cocoa','berry'].map(url=>{const tex=new T.TextureLoader().load('/palais/'+url+'.webp');tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex})
function dessert(box:T.Group|T.Mesh,i:number,dim:{width:number;depth:number;height:number}){
 sleeves.push(...box.children)
 box.children.forEach(o=>o.visible=false)
 const group=new T.Group();group.position.y=dim.height;box.add(group);cakes.push(group)
 const w=dim.width-2.4,d=dim.depth-2.4
 const material=(opts:T.MeshStandardMaterialParameters)=>new T.MeshStandardMaterial({roughness:.6,envMapIntensity:.46,...opts})
 function add(geo:T.BufferGeometry,opts:T.MeshStandardMaterialParameters,x=0,y=0,z=0,parent:T.Object3D=group){
 const m=new T.Mesh(geo,material(opts));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m
 }
 const base=[0x5d2b13,0x260e1d,0xffe3bd,0x703b20,0x748123][i]
 add(new T.BoxGeometry(w,18,d),{color:base},0,-8.7,0)
 function lathe(type:string,x:number,z:number,R:number,H:number){
 const fruit=type==='fruit',cream=type==='cream',cocoa=type==='cocoa'
 const pos=[],uv=[],indices=[],cols=[],N=fruit?96:64,M=fruit?54:38
 for(let j=0;j<=M;j++)for(let k=0;k<=N;k++){
 const u=k/N,v=j/M,a=u*tau,cs=Math.cos(a),sn=Math.sin(a)
 let r=cream?Math.pow(1-v,.38)*(1+.16*Math.cos(9*a-10*v))*(.97+.16*Math.sin(Math.PI*v*1.8)):fruit?Math.pow(1-v,.57)*(1+.09*Math.sin(v*Math.PI)):(1-v)**.74*(1+.35*Math.sin(v*Math.PI*1.25))
 if(fruit)r*=1+.017*Math.cos(7*a+v*5)+.01*Math.sin(11*a+v*9)
 const h=v*H,dx=R*r*cs,dz=R*r*sn
 pos.push(dx+v*v*(cream?1.6:.8),h,dz)
 if(fruit){
 const q=(u*3)%1,b=1-Math.abs(q*2-1)
 uv.push((29+(b-.5)*48*(1-.9*v))/64,1-(64-59*v)/68)
 }else if(cocoa){
 const b=1-Math.abs((u*3%1)*2-1)
 uv.push((10+(b-.5)*15*(1-v*.87))/20,1-(31-28*v)/34)
 }else uv.push(0,0)
 const shade=fruit?.76+v*.19:cream?.80+.17*v+.09*Math.cos(9*a-10*v):.94-.42*v+jitter()*.27
 cols.push(shade,shade,shade)
 const n=j*(N+1)+k
 if(k&&j)indices.push(n-N-2,n-1,n,n-N-2,n,n-N-1)
 }
 const g=new T.BufferGeometry()
 for(const [key,arr,n] of [['position',pos,3],['uv',uv,2],['color',cols,3]] as const)g.setAttribute(key,new T.Float32BufferAttribute(arr,n))
 g.setIndex(indices);g.computeVertexNormals()
 const tex=fruit?textures[0]:cocoa?textures[1]:null
 const m=add(g,{color:cream?0xffecd1:0xffffff,vertexColors:true,map:tex,bumpMap:tex,bumpScale:fruit?.42:.14,roughness:fruit?.38:.78,side:T.DoubleSide},x,.25,z)
 m.rotation.y=rnd()*tau
 }
 function herb(x:number,h:number,z:number){
 for(let n=0;n<3;n++){
 const a=tau*n/3,s=5+4*rnd()
 const path=new T.QuadraticBezierCurve3(new T.Vector3(x,h-3,z),new T.Vector3(x+2*Math.cos(a),h+4,z+2*Math.sin(a)),new T.Vector3(x+s*Math.cos(a),h+6+rnd()*2,z+s*Math.sin(a)))
 add(new T.TubeGeometry(path,10,.46,5,false),{color:0x507321})
 }}
 if(i===2){
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
 const fruit=(a+b)%2===0
 lathe(fruit?'fruit':'cream',a*23,b*25,fruit?11.3:11,fruit?26+jitter()*3:20+jitter()*2)
 }
 herb(-23,19,0);herb(23,19,0)
 }
 if(i===3){
 for(let a=0;a<4;a++)for(let b=0;b<4;b++)lathe('cocoa',(a-1.5)*17.8+jitter(),(b-1.5)*19.3+jitter(),8.9,17+jitter()*2.5)
 herb(0,13,0)
 }
 if(i===1){
 for(let a=0;a<4;a++)for(let b=0;b<4;b++){
 const r=8.75+jitter()*.9,geo=new T.SphereGeometry(r,32,22),p=geo.attributes.position
 for(let j=0;j<p.count;j++){
 const t=p.getX(j)/r,q=p.getZ(j)/r
 geo.attributes.uv.setXY(j,(13+t*10)/26,1-(13+q*9)/26)
 }
 const berry=add(geo,{map:textures[2],color:0xa8b3d4,roughness:.59,envMapIntensity:.4},(a-1.5)*17.9+jitter(),7.2+jitter()*1.8,(b-1.5)*19+jitter())
 berry.rotation.set(jitter()*1.45,rnd()*tau,jitter()*1.3)
 const star=new T.Shape()
 for(let j=0;j<12;j++){const rr=j%2?1.4:2.65;star[j?'lineTo':'moveTo'](rr*Math.cos(tau*j/12),rr*Math.sin(tau*j/12))}
 add(new T.ShapeGeometry(star),{color:0x191622,side:T.DoubleSide},0,r-.15,0,berry).rotation.x=-Math.PI/2
 }
 herb(3,13,3)
 }
 function crumbs(count:number,palette:number[],scale:number){
 const bits=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),material({roughness:.79}),count),o=new T.Object3D()
 for(let j=0;j<count;j++){
 const r=scale*(.36+rnd()*.63)
 o.position.set(jitter()*(w-scale*1.9),r*(.22+rnd()*.94),jitter()*(d-scale*1.9))
 o.scale.set(r*1.18,r*.95,r*.86);o.rotation.set(rnd()*6,rnd()*6,rnd()*6);o.updateMatrix()
 bits.setMatrixAt(j,o.matrix);bits.setColorAt(j,new T.Color(palette[Math.floor(rnd()*palette.length)]))
 }
 bits.castShadow=bits.receiveShadow=true;group.add(bits)
 }
 if(i===4||i===0){
 const green=i===4
 crumbs(green?2800:710,green?[0x69751a,0xa09028,0xd2be47,0x548013,0x60401a,0xd6ac54,0x75821e]:[0x713921,0x512413,0x89462a,0x431f0c],green?2.17:4.1)
 const coin=new T.Group();group.add(coin);coin.rotation.x=green?-.51:-.62;coin.position.set(-2,15,0)
 add(new T.CylinderGeometry(20,20,3,64),{color:0x66301b,roughness:.38},0,0,0,coin)
 add(new T.TorusGeometry(18,1.7,10,64),{color:0x74371f,roughness:.39},0,1,0,coin).rotation.x=Math.PI/2
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=160
 const c=canvas.getContext('2d')!;c.fillStyle='#d59661';c.font='78px Georgia';c.textAlign='center';c.translate(512,160);c.rotate(Math.PI);c.fillText('T R É S O R',256,109)
 const logo=new T.CanvasTexture(canvas);logo.colorSpace=T.SRGBColorSpace
 add(new T.PlaneGeometry(30,9.4),{map:logo,transparent:true,alphaTest:.2},0,1.53,0,coin).rotation.x=-Math.PI/2
 if(green){
 const stick=add(new T.CapsuleGeometry(4.3,23,10,18),{color:0xa4ae1a,roughness:.25},24,14,12)
 stick.rotation.z=-.32
 }
 }
}
let photos:Photos=[]
let repaint=()=>{}
let redraw=()=>{}
function bindMessage(tex:T.Texture){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')!
 canvas.width=canvas.height=2700
 ctx.drawImage(tex.image as HTMLImageElement,0,0,2700,2700)
 const base=ctx.getImageData(0,0,2700,865)
 const bottom=ctx.getImageData(0,865,2700,300)
 repaint=()=>{
  ctx.putImageData(base,0,0)
  ctx.putImageData(bottom,0,865)
  ctx.save()
  ctx.scale(2700/1638.34,2700/1637.84)
  windows.forEach(([x,sill],i)=>{
   const photo=photos[i];if(!photo)return
   ctx.save()
   ctx.translate(240.9+x,697.32-sill-windowSize)
   renderWindow(ctx,photo,windowSize)
   ctx.restore()
  })
  ctx.restore()
  redraw()
 }
 const color=ctx.getImageData(925,904,1,1).data
 tex.image=canvas
 redraw=()=>{
  ctx.fillStyle='rgb('+Array.from(color.slice(0,3)).join(',')+')'
  ctx.fillRect(882,865,936,201)
  drawLid(ctx,layoutNote(ctx,'palais',message),1350,965,895)
  tex.needsUpdate=true
 }
 redraw()
}

return {dessert,bindMessage,setPhotos(next:Photos){photos=next;repaint()},
 write(value:string){message=value;redraw();void loadNoteFont(value).then(()=>redraw())},
 covers(on:boolean){sleeves.forEach(o=>o.visible=on)},
 dispose(){
  textures.forEach(t=>t.dispose())
  cakes.forEach(group=>group.traverse(obj=>{
   if(obj instanceof T.InstancedMesh)obj.dispose()
   if(obj instanceof T.Mesh){
    if(obj.material.map instanceof T.CanvasTexture)obj.material.map.dispose()
    obj.material.dispose()
   }
  }))
 }
}
}
