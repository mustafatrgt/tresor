export type GalleryPoint={x:number;y:number};
type Bounds={left:number;top:number;width:number;height:number};
/** drag: how far a sideways swipe has carried the photo, in px; 0 when it is let go or turns out not to be a swipe. */
type Options={next:()=>void;previous:()=>void;drag?:(dx:number)=>void;zoom:(scale:number)=>void;origin:(x:number,y:number)=>void;bounds:()=>Bounds};
const distance=(a:GalleryPoint,b:GalleryPoint)=>Math.hypot(a.x-b.x,a.y-b.y);
export function createGalleryGestures(options:Options){
 let scale=1,origin={x:50,y:50},mode:'idle'|'single'|'pinch'|'blocked'='idle';
 let start={x:0,y:0},last={x:0,y:0},moved=false,doubleTap=false,pinchDistance=1,pinchScale=1;
 let lastTap:{at:number;point:GalleryPoint}|null=null,timer:ReturnType<typeof setTimeout>|null=null;
 function clear(){if(timer!==null)clearTimeout(timer);timer=null;}
 function setOrigin(x:number,y:number){origin={x:Math.max(0,Math.min(100,x)),y:Math.max(0,Math.min(100,y))};options.origin(origin.x,origin.y);}
 function pointOrigin(point:GalleryPoint){const box=options.bounds();setOrigin((point.x-box.left)/Math.max(1,box.width)*100,(point.y-box.top)/Math.max(1,box.height)*100);}
 function zoomTo(value:number,point?:GalleryPoint){scale=Math.max(1,Math.min(4,value));if(scale<1.03)scale=1;if(scale===1)setOrigin(50,50);else if(point)pointOrigin(point);options.zoom(scale);}
 function cancel(){clear();mode='idle';lastTap=null;doubleTap=false;options.drag?.(0);}
 function startGesture(points:GalleryPoint[],time:number){
  if(points.length>=2){clear();lastTap=null;options.drag?.(0);mode='pinch';moved=true;pinchDistance=Math.max(1,distance(points[0],points[1]));pinchScale=scale;pointOrigin({x:(points[0].x+points[1].x)/2,y:(points[0].y+points[1].y)/2});return true;}
  if(!points.length)return false;
  mode='single';start=last=points[0];moved=false;
  doubleTap=Boolean(lastTap&&time-lastTap.at<250&&distance(lastTap.point,start)<32);
  if(doubleTap)clear();
  return scale>1;
 }
 function moveGesture(points:GalleryPoint[]){
  if(points.length>=2){if(mode!=='pinch')startGesture(points,0);zoomTo(pinchScale*distance(points[0],points[1])/pinchDistance);return true;}
  if(mode!=='single'||!points.length)return false;
  const point=points[0],dx=point.x-start.x,dy=point.y-start.y;
  if(Math.hypot(dx,dy)>8)moved=true;
  if(scale>1){const box=options.bounds();setOrigin(origin.x-(point.x-last.x)/Math.max(1,box.width*(scale-1))*100,origin.y-(point.y-last.y)/Math.max(1,box.height*(scale-1))*100);last=point;return true;}
  last=point;const sideways=Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.2;
  options.drag?.(sideways?dx:0);return sideways;
 }
 function endGesture(remaining:GalleryPoint[],time:number){
  options.drag?.(0);
  if(remaining.length){mode='blocked';return;}
  const ended=mode;mode='idle';
  if(ended!=='single'){lastTap=null;return;}
  if(moved){clear();lastTap=null;const dx=last.x-start.x,dy=last.y-start.y;if(scale===1&&Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3){if(dx<0)options.next();else options.previous();}return;}
  if(doubleTap){clear();lastTap=null;doubleTap=false;zoomTo(scale>1?1:2.4,start);return;}
  lastTap={at:time,point:start};
  if(scale===1){clear();timer=setTimeout(()=>{timer=null;lastTap=null;options.next();},280);}
 }
 return {start:startGesture,move:moveGesture,end:endGesture,cancel,dispose:cancel,zoomTo,reset:()=>{cancel();zoomTo(1);}};
}
