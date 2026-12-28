export const templates = {
  fiesta: {width:470,height:152,max:67,ink:'#59182b',step:1.15},
  dolce: {width:458,height:152,max:70,ink:'#67132b',step:1.15},
  kaleido: {width:458,height:146,max:66,ink:'#67132b',step:1.2},
  palais: {width:895,height:187,max:80,ink:'#68172d',step:1.2},
  card: {width:470,height:152,max:67,ink:'#59182b',step:1.15}
};
export type Template = keyof typeof templates;
export type NoteLayout = {version:1;kind:Template;size:number;lines:string[]};
export const noteFont = (size:number) => 'italic '+size+'px Lora, Georgia, serif';
export const loadNoteFont = (text:string) => document.fonts.load(noteFont(40),text || 'İyi ki varsın').catch(()=>[]);
export function layoutNote(ctx:CanvasRenderingContext2D,kind:Template,text:string):NoteLayout {
  const {width,height,max,step}=templates[kind];
  const paragraphs=text.trim().split('\n');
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
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  lines.forEach((line,i)=>ctx.fillText(line,x,y+(i-(lines.length-1)/2)*size*step,width-8));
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
