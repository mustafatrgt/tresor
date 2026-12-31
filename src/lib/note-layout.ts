// Two layout units per PDF point. Each field is inset 15 pt on either side.
const label={width:2*(142*72/25.4-30),height:188,max:78,step:1.2};
export const templates = {
  fiesta: {...label,ink:'#59182b'},
  dolce: {...label,ink:'#67132b'},
  kaleido: {...label,ink:'#67132b'},
  palais: {...label,width:2*(200*72/25.4-30),ink:'#68172d'},
  card: {width:470,height:152,max:67,ink:'#59182b',step:1.15}
};
export type Template = keyof typeof templates;
export type NoteLayout = {version:1;kind:Template;size:number;lines:string[]};
export const noteFont = (size:number) => 'italic '+size+'px Lora, Georgia, serif';
export const loadNoteFont = (text:string) => document.fonts.load(noteFont(40),text || 'İyi ki varsın').catch(()=>[]);
export function layoutNote(ctx:CanvasRenderingContext2D,kind:Template,text:string):NoteLayout {
  const {width,height,max,step}=templates[kind];
  const paragraphs=text.trim().split('\n');
  // Prefer a natural pause or balanced lines when the customer didn't insert a break.
  if(kind!=='card'&&paragraphs.length===1){
    const words=paragraphs[0].split(/\s+/);
    const full=words.join(' ');
    ctx.font=noteFont(max);
    const limit=width-8;
    const measure=(line:string)=>ctx.measureText(line).width;
    if(measure(full)<=limit)return {version:1,kind,size:max,lines:[full]};
    // Use the full font size on both lines before considering smaller type.
    const two=Math.min(max,Math.floor(height/(step*2)));
    let best:NoteLayout|null=null;
    let score=0;
    for(let i=1;i<words.length;i++){
      const lines=[words.slice(0,i).join(' '),words.slice(i).join(' ')];
      ctx.font=noteFont(max);
      const widest=Math.max(...lines.map(measure));
      let size=widest<=limit?two:Math.min(two,Math.floor(max*limit/widest));
      if(size<two*0.8)continue;
      ctx.font=noteFont(size);
      while(size>1&&lines.some(line=>measure(line)>limit))ctx.font=noteFont(--size);
      const pause=/[,.!?:;]$/.test(words[i-1]);
      const rank=size+(pause?0.5:0)-0.25*widest/limit;
      if(rank>score){score=rank;best={version:1,kind,size,lines};}
    }
    if(best)return best;
  }
  for(let size=max;size>=1;size--){
    if(paragraphs.length*step*size>height) continue;
    ctx.font=noteFont(size);
    const lines:string[]=[];
    const fits=(s:string)=>ctx.measureText(s).width<=width-8;
    for(const paragraph of paragraphs){
      let line='';
      for(const word of paragraph.trim().split(/\s+/)){
        const candidate=line?line+' '+word:word;
        if(fits(candidate)){line=candidate;continue;}
        if(line)lines.push(line);
        line='';
        for(const char of word){
          if(line&&!fits(line+char)){lines.push(line);line='';}
          line+=char;
        }
      }
      lines.push(line);
    }
    if(lines.length*step*size<=height)return {version:1,kind,size,lines};
  }
  throw new Error('Note exceeds 120 characters');
}

export function drawNote(ctx:CanvasRenderingContext2D,layout:NoteLayout,x:number,y:number){
  const {kind,size,lines}=layout;
  const {ink,width,step}=templates[kind];
  ctx.font=noteFont(size);
  ctx.fillStyle=ink;
  // Centre the visible ink, including Turkish accents and italic overhangs.
  ctx.textAlign='left';
  ctx.textBaseline='alphabetic';
  const rows=lines.map((line,i)=>{
    const m=ctx.measureText(line);
    return {line,m,baseline:i*size*step};
  }).filter(row=>row.line.trim());
  if(!rows.length)return;
  const top=Math.min(...rows.map(r=>r.baseline-r.m.actualBoundingBoxAscent));
  const bottom=Math.max(...rows.map(r=>r.baseline+r.m.actualBoundingBoxDescent));
  const widest=Math.max(...rows.map(r=>r.m.actualBoundingBoxLeft+r.m.actualBoundingBoxRight));
  const scale=Math.min(1,(width-8)/widest,(templates[kind].height-2)/(bottom-top));
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  for(const {line,m,baseline} of rows){
    ctx.fillText(line,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,baseline-(top+bottom)/2);
  }
  ctx.restore();
}

export function savedNote(value:unknown,text:string):NoteLayout|null {
  if(!value||typeof value!=='object')return null;
  const {version,kind,size,lines}=value as NoteLayout;
  if(version!==1||typeof kind!=='string'||!Object.hasOwn(templates,kind)||!Number.isInteger(size)||
    size<1||size>templates[kind].max||!Array.isArray(lines)||!lines.length||
    lines.length*size*templates[kind].step>templates[kind].height||
    !lines.every(line=>typeof line==='string'&&line.length<=120&&!line.includes('\n')))return null;
  const compact=(s:string)=>s.replace(/\s/g,'');
  return compact(lines.join(''))===compact(text)?{version,kind,size,lines}:null;
}

// The lid textures have their own pixel scales. Preserve the label aspect ratio.
export function drawLid(ctx:CanvasRenderingContext2D,layout:NoteLayout,x:number,y:number,textureWidth:number){
 const scale=textureWidth/templates[layout.kind].width;
 ctx.save();
 ctx.translate(x,y);
 ctx.scale(scale,scale);
 drawNote(ctx,layout,0,0);
 ctx.restore();
}
