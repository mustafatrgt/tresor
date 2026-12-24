import type {Database} from '@/types/database';

export type CompositionOptions=Database['public']['Functions']['store_composition_options']['Returns'];

export function readComposition(form:FormData) {
 const structure=form.get('structure');
 if(structure==='single')return [];
 const ids=form.getAll('component').map(String);
 const quantities=form.getAll('units').map(String);
 if(structure!=='combo'||form.get('kind')==='addon'||ids.length<2||ids.length>50||
    ids.length!==quantities.length||new Set(ids).size!==ids.length||
    ids.some(id=>!id||id===form.get('id'))||quantities.some(n=>!(/^[1-9][0-9]?$/.test(n))))return null;
 return ids.map((id,i)=>({id,quantity:Number(quantities[i])}));
}
