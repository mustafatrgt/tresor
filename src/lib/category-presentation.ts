import {menuCategories,specialDayCategories} from './menu-categories';
import {occasions} from './catalog';
type Theme='celebration'|'flowers'|'gifts'|'patisserie';
export function categoryPresentation(category:string,occasion:string) {
 const selected=menuCategories.find(item=>item.id===category&&!item.href);
 if(selected){
  const theme:Theme=['dogum-gunu','yeni-is-tebrik','tebrikler'].includes(category)?'celebration':['cocuga-hediyeler','hos-geldin-bebek','ucan-balon','pelus-oyuncak'].includes(category)?'gifts':['kurumsal','mesleklere-ozel'].includes(category)?'patisserie':'flowers';
  return {theme,categoryKey:selected.key,occasionKey:null,copyKey:category==='ogretmenler-gunu'?'teachers':category==='anneler-gunu'?'mothers':specialDayCategories.some(item=>item.id===category)&&!['sevgiliye-ozel','dogum-gunu','yil-donumu'].includes(category)?'specialDays':selected.key};
 }
 if(category==='douceurs') return {theme:'patisserie' as Theme,categoryKey:null,occasionKey:null,copyKey:'sweets'};
 if(category==='fleurs') return {theme:'flowers' as Theme,categoryKey:'flowers',occasionKey:null,copyKey:'flowers'};
 if(category==='cadeaux') return {theme:'gifts' as Theme,categoryKey:null,occasionKey:null,copyKey:'gifts'};
 if(occasions.includes(occasion as typeof occasions[number])){
  const themes:Record<string,Theme>={teachers:'patisserie',mothers:'flowers',valentines:'flowers',birthday:'celebration',anniversary:'flowers'};
  return {theme:themes[occasion]??'gifts',categoryKey:null,occasionKey:occasion,copyKey:themes[occasion]?occasion:'specialDays'};
 }
 return {theme:'patisserie' as Theme,categoryKey:null,occasionKey:null,copyKey:'collection'};
}
