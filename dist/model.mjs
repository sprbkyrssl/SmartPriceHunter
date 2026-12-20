export const STORES={kaspi:{name:'Kaspi',host:'kaspi.kz',url:'https://kaspi.kz/shop/',color:'#f45b65'},technodom:{name:'Technodom',host:'technodom.kz',url:'https://www.technodom.kz/',color:'#ff8b43'},sulpak:{name:'Sulpak',host:'sulpak.kz',url:'https://www.sulpak.kz/',color:'#ee526c'},mechta:{name:'Мечта',host:'mechta.kz',url:'https://www.mechta.kz/',color:'#63a4ff'}};
export const CATEGORIES=['Электроника','Компьютеры','Дом и техника','Одежда','Другое'];
export const today=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const id=()=>globalThis.crypto.randomUUID();
export const fresh=()=>({version:1,products:[]});
export const money=v=>v==null?'—':new Intl.NumberFormat('ru-KZ',{maximumFractionDigits:0}).format(v)+' ₸';
const ok=(v,msg)=>{if(!v)throw Error(msg)};
const str=(v,min,max)=>typeof v==='string'&&v.trim().length>=min&&v.length<=max;
const validID=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(v);
const price=v=>Number.isSafeInteger(v)&&v>0&&v<=1e9;
export function dateValid(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v&&v<='9999-12-31'}
export function safeURL(v,store){ok(Object.hasOwn(STORES,store),'Неизвестный магазин');let u;try{u=new URL(v)}catch{throw Error('Вставь полную ссылку HTTPS на товар.')}const h=STORES[store].host;ok(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&(u.hostname===h||u.hostname==='www.'+h)&&u.pathname.length>1&&v.length<=1500,'Ссылка должна вести на сайт выбранного магазина.');u.search='';u.hash='';return u.href}
export function validate(raw,asOf=today()){
 ok(raw&&raw.version===1&&Array.isArray(raw.products)&&raw.products.length<=300,'Некорректная версия или слишком много товаров.');
 const ids=new Set();function unique(v){ok(validID(v)&&!ids.has(v),'Некорректный или повторный ID');ids.add(v);return v}
 let total=0;
 const products=raw.products.map(p=>{
  ok(p&&str(p.name,1,120)&&CATEGORIES.includes(p.category)&&str(p.note,0,500)&&typeof p.favorite==='boolean'&&(p.target===null||price(p.target))&&dateValid(p.created)&&p.created<=asOf&&Array.isArray(p.offers)&&p.offers.length<=40,'Некорректный товар');
  const offers=p.offers.map(o=>{
   ok(o&&Object.hasOwn(STORES,o.store)&&str(o.city,1,80)&&str(o.seller,0,120)&&Array.isArray(o.history)&&o.history.length<=2000,'Некорректное предложение');
   const history=o.history.map(h=>{ok(h&&price(h.price)&&dateValid(h.date)&&h.date<=asOf&&str(h.note,0,250),'Некорректная запись цены');total++;ok(total<=20000,'Слишком много записей');return {id:unique(h.id),price:h.price,date:h.date,note:h.note}});
   return {id:unique(o.id),store:o.store,url:safeURL(o.url,o.store),city:o.city.trim(),seller:o.seller.trim(),history};
  });
  return {id:unique(p.id),name:p.name.trim(),category:p.category,note:p.note.trim(),favorite:p.favorite,target:p.target,created:p.created,offers};
 });
 return {version:1,products};
}
export function latest(o){return o.history.reduce((a,h)=>!a||h.date>=a.date?h:a,null)}
export function age(date,asOf=today()){return Math.floor((Date.parse(asOf+'T00:00:00Z')-Date.parse(date+'T00:00:00Z'))/86400000)}
export function groups(p,asOf=today()){
 const g=new Map();for(const o of p.offers){const key=o.city.trim().toLocaleLowerCase('ru');if(!g.has(key))g.set(key,{city:o.city,offers:[]});const h=latest(o);g.get(key).offers.push({offer:o,record:h,stale:h?age(h.date,asOf)>7:false})}
 return [...g.values()].map(v=>{const known=v.offers.filter(x=>x.record).sort((a,b)=>a.record.price-b.record.price);return {...v,best:known[0]??null,spread:known.length>1?known.at(-1).record.price-known[0].record.price:null}});
}
export function targetReached(p,asOf=today()){return p.target!==null&&groups(p,asOf).some(g=>g.offers.some(x=>x.record&&!x.stale&&x.record.price<=p.target))}
export function totalRecords(s){return s.products.reduce((n,p)=>n+p.offers.reduce((a,o)=>a+o.history.length,0),0)}
export function createProduct(name,category,target,note='',date=today()){return {id:id(),name,category,target,note,favorite:true,created:date,offers:[]}}
export function createOffer(store,url,city,seller=''){return {id:id(),store,url:safeURL(url,store),city,seller,history:[]}}
export function addPrice(o,value,date,note=''){if(o.history.some(h=>h.date===date&&h.price===value&&h.note===note))throw Error('Такая запись уже есть.');o.history.push({id:id(),price:value,date,note})}
export function change(o){const h=[...o.history].sort((a,b)=>a.date.localeCompare(b.date));return h.length>1?h.at(-1).price-h.at(-2).price:null}
