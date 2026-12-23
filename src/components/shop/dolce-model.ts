import * as T from 'three';
import {createBoxNote} from './box-note';

export function createDolce(){
const cakes:T.Group[]=[], materials:T.Material[]=[]
const texture=new T.TextureLoader().load('/dolce/cream.webp')
texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8
const quads=[
[698,395,585,392,708,325,821,435,705,514],
[499,880,388,806,602,804,606,958,386,959],
[838,708,699,692,822,600,974,729,852,832],
[495,616,394,552,594,550,599,689,393,689],
[170,700,34,696,204,588,308,697,129,812],
[315,397,198,390,348,307,435,405,273,487]]
const strawberries=[[732,701],[772,665],[824,634],[784,736],[827,707],[874,676],[838,790],[877,751],[924,716]]
function elevation(i:number,x:number,y:number,u:number,v:number){
 let h=0
 const bump=(a:number,b:number,w:number,d:number,r:number)=>{const s=((x-a)/w)**2+((y-b)/d)**2;h=Math.max(h,r*Math.sqrt(Math.max(0,1-s)))}
 if(i===3)for(let a=0;a<4;a++)for(let b=0;b<4;b++)bump(444+a*35,572+b*30,17,15,7)
 if(i===2)for(const [a,b] of strawberries)bump(a,b,17,29,7.7)
 const noise=Math.sin(x*.73+y*.35)*Math.cos(y*.6-x*.18)+.5*Math.sin(x*1.3+y*.85)
 if(i===1||i===4)h=1.85*Math.sqrt(Math.abs(Math.sin(v*26+.35*Math.sin(u*6))))
 if(i===0||i===5)h=1.9+noise+1.3*Math.sin(x*.09+y*.16)**6
 return 40+Math.min(1,17*u,17*v,17*(1-u),17*(1-v))*(h+.22*noise)
}
function cup(parent:T.Group,i:number){
 const cake=new T.Group();parent.add(cake);cakes.push(cake)
 const [,,a,b,c,d,e,f,g,h]=quads[i],n=88,pts=[],uv=[],ix=[]
 for(let j=0;j<=n;j++)for(let k=0;k<=n;k++){
 const u=k/n,v=j/n,x=(a*(1-u)+c*u)*(1-v)+(g*(1-u)+e*u)*v,y=(b*(1-u)+d*u)*(1-v)+(h*(1-u)+f*u)*v
 const m=pts.length/3
 pts.push((v-.5)*96,elevation(i,x,y,u,v),(.5-u)*86)
 uv.push((x-20)/960,1-(y-300)/670)
 if(k&&j)ix.push(m-n-2,m-1,m,m-n-2,m,m-n-1)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals()
 function add(geometry:T.BufferGeometry,params:T.MeshStandardMaterialParameters,y=0){const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial(params));mesh.position.y=y;mesh.castShadow=mesh.receiveShadow=true;materials.push(mesh.material);cake.add(mesh);return mesh}
 add(geo,{map:texture,bumpMap:texture,bumpScale:.33,roughness:[.65,.88,.36,.39,.4,.59][i],side:T.DoubleSide})
 const color=[0x869037,0x562817,0xa20f16,0x5b1120,0xffac0c,0xac6023][i]
 for(const [lo,hi,col] of [[0,10,0x874524],[10,22,0xf4d9a2],[22,26,0x985226],[26,37,0xffebc2],[37,40,color]])add(new T.BoxGeometry(96,hi-lo,86),{color:col},(lo+hi)/2)
 if(i===1){
 add(new T.CylinderGeometry(25,25.4,3.5,80),{color:0x603321,roughness:.55},43.5)
 const ring=add(new T.TorusGeometry(22,.8,10,80),{color:0x764028},45.2);ring.rotation.x=Math.PI/2
 const star=new T.Shape()
 for(let j=0;j<8;j++){const r=j%2?4:12;star[j?'lineTo':'moveTo'](r*Math.cos(j*Math.PI/4),r*Math.sin(j*Math.PI/4))}
 const badge=add(new T.ExtrudeGeometry(star,{depth:.2,bevelThickness:.2,bevelSize:.2}),{color:0xe8b45a,metalness:.45},45.4);badge.rotation.x=-Math.PI/2
 }
}
return {cup,...createBoxNote(true),
 show(visible:boolean){cakes.forEach(cake=>cake.visible=visible)},
 dispose(){materials.forEach(material=>material.dispose());texture.dispose()}
}
}
