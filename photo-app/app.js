'use strict';
const DAYS=['2026-12-18','2026-12-19','2026-12-20','2026-12-21'];
const WEEK={'2026-12-18':'週五','2026-12-19':'週六','2026-12-20':'週日','2026-12-21':'週一'};
const $=s=>document.querySelector(s);
let photos=[],skipped=[],places=[],step=0,sel=new Set(),files=[],output=[];
const store={get(){try{return JSON.parse(localStorage.getItem('tags')||'{}')}catch(e){return{}}},
 set(k,v){try{const s=this.get();s[k]={...s[k],...v};localStorage.setItem('tags',JSON.stringify(s))}catch(e){}}};

function ask(text){return new Promise(res=>{const d=$('#dlg');$('#msg').textContent=text;
 const done=v=>{d.close();res(v)};$('#yes').onclick=()=>done(true);$('#no').onclick=()=>done(false);
 d.oncancel=()=>res(false);d.showModal()})}
function el(tag,props={},...kids){const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e}
const status=t=>$('#status').textContent=t;

/* EXIF: finds the "Exif\0\0" + TIFF block, works for JPEG and HEIC */
async function exif(file){
 const big=file.size<=30e6?file:file.slice(0,30e6);
 const b=new Uint8Array(await big.arrayBuffer()),v=new DataView(b.buffer);
 for(let i=0;i<b.length-14;i++){
  if(b[i]!==69||b[i+1]!==120||b[i+2]!==105||b[i+3]!==102||b[i+4]||b[i+5])continue;
  const t=i+6,le=b[t]===73&&b[t+1]===73;
  if(!le&&!(b[t]===77&&b[t+1]===77))continue;
  try{return tiff(v,b,t,le)}catch(e){return{}}
 }
 return{}
}
function tiff(v,b,t,le){
 const u16=o=>v.getUint16(o,le),u32=o=>v.getUint32(o,le);
 const ifd=off=>{const m={},n=u16(t+off);for(let i=0;i<n;i++){const e=t+off+2+i*12;m[u16(e)]={type:u16(e+2),n:u32(e+4),at:e+8}}return m};
 const str=f=>{const o=f.n>4?t+u32(f.at):f.at;return String.fromCharCode(...b.slice(o,o+f.n-1))};
 const rat=f=>{const o=t+u32(f.at);return[0,1,2].map(i=>u32(o+i*8)/u32(o+i*8+4))};
 const root=ifd(u32(t+4)),out={};
 if(root[0x8769]){const x=ifd(u32(root[0x8769].at));const d=x[0x9003]||x[0x9004];if(d)out.time=str(d)}
 if(!out.time&&root[0x132])out.time=str(root[0x132]);
 if(root[0x8825]){const g=ifd(u32(root[0x8825].at));
  if(g[2]&&g[4]){const deg=(f,ref,neg)=>{const[d,m,s]=rat(f),x=d+m/60+s/3600;return String.fromCharCode(b[ref.at])===neg?-x:x};
   const lat=deg(g[2],g[1],'S'),lon=deg(g[4],g[3],'W');if(isFinite(lat)&&isFinite(lon)&&(lat||lon)){out.lat=lat;out.lon=lon}}}
 return out
}

async function load(file){
 const url=URL.createObjectURL(file),img=new Image();img.src=url;
 try{await img.decode()}catch(e){URL.revokeObjectURL(url);throw e}
 return{img,url}
}
function canvas(img,max){const k=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
 const c=el('canvas',{width:Math.round(img.naturalWidth*k)||1,height:Math.round(img.naturalHeight*k)||1});
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c}
/* sharpness (Laplacian variance), exposure, and a difference hash for near-duplicates */
function analyse(src){
 const n=128,c=el('canvas',{width:n,height:n}),x=c.getContext('2d',{willReadFrequently:true});
 x.drawImage(src,0,0,n,n);const d=x.getImageData(0,0,n,n).data,g=new Float32Array(n*n);
 let mean=0;for(let i=0;i<n*n;i++){g[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2];mean+=g[i]}mean/=n*n;
 let s=0,s2=0,m=0;for(let y=1;y<n-1;y++)for(let X=1;X<n-1;X++){const i=y*n+X,l=4*g[i]-g[i-1]-g[i+1]-g[i-n]-g[i+n];s+=l;s2+=l*l;m++}
 const sharp=s2/m-(s/m)**2;
 c.width=9;c.height=8;x.drawImage(src,0,0,9,8);const h=x.getImageData(0,0,9,8).data,hash=[];
 for(let y=0;y<8;y++)for(let X=0;X<8;X++){const a=(y*9+X)*4;hash.push(h[a]+h[a+1]+h[a+2]>h[a+4]+h[a+5]+h[a+6])}
 return{score:Math.log(1+sharp)*(1-Math.abs(mean-128)/200),hash}
}

async function importFiles(){
 photos=[];skipped=[];const seen=new Set(),saved=store.get();
 for(let i=0;i<files.length;i++){
  const f=files[i];status(`分析中 ${i+1}/${files.length}，請保持畫面開啟`);
  try{
   const m=await exif(f);
   const r=/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d)/.exec(m.time||'');
   if(!r){skipped.push([f.name,'沒有拍攝日期']);continue}
   const day=`${r[1]}-${r[2]}-${r[3]}`;
   if(!DAYS.includes(day)){skipped.push([f.name,'日期 '+day+' 不在範圍']);continue}
   const key=m.time+'|'+f.size;if(seen.has(key)){skipped.push([f.name,'重複選取']);continue}seen.add(key);
   const{img,url}=await load(f),c=canvas(img,360);URL.revokeObjectURL(url);
   photos.push({file:f,key,day,time:`${r[4]}:${r[5]}`,lat:m.lat,lon:m.lon,thumb:c.toDataURL('image/jpeg',.75),...analyse(c),
    people:saved[key]?.people||[],text:saved[key]?.text||'',pick:false});
  }catch(e){skipped.push([f.name,'無法讀取'])}
 }
 photos.sort((a,b)=>(a.day+a.time).localeCompare(b.day+b.time));
 status(`符合日期 ${photos.length} 張，略過 ${skipped.length} 張。`);
}

function dist(a,b){const r=Math.PI/180,x=(b.lon-a.lon)*r*Math.cos((a.lat+b.lat)*r/2),y=(b.lat-a.lat)*r;return Math.hypot(x,y)*6371000}
function cluster(){
 places=[];let none=null;
 for(const p of photos){
  if(p.lat===undefined){none||={name:'無定位資訊',items:[]};none.items.push(p);p.place=none;continue}
  let g=places.find(g=>dist(g,p)<300);
  if(!g){g={lat:p.lat,lon:p.lon,name:'',items:[]};g.id=p.lat.toFixed(3)+','+p.lon.toFixed(3);g.name=store.get()['@'+g.id]?.name||'地點'+(places.length+1);places.push(g)}
  g.items.push(p);p.place=g;
 }
 if(none)places.push(none);
}
const hamming=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0);
function pickBest(){
 for(const d of DAYS){
  const list=photos.filter(p=>p.day===d).sort((a,b)=>b.score-a.score),chosen=[];
  list.forEach(p=>p.pick=false);
  for(const p of list)if(chosen.length<10&&chosen.every(q=>hamming(p.hash,q.hash)>10))chosen.push(p);
  chosen.forEach(p=>p.pick=true); /* near-duplicates are never used as filler */
 }
}
const WISH=['祝你今天順心愉快','記得好好照顧自己','願你有個好心情','天冷了，多加件衣服','忙碌之餘也要休息一下','願今天有小小的驚喜','平安健康最重要','給你一個大大的加油','一切順利喔','分享這份好風景給你'];
const EXTRA={'2026-12-18':['週五快樂，週末就到了','辛苦一週了，好好放鬆'],'2026-12-19':['週末愉快','週六輕鬆過'],'2026-12-20':['週日平安喜樂','好好充電，迎接新的一週'],'2026-12-21':['新的一週，加油','週一順利']};
function greet(){
 for(const d of DAYS){const pool=[...EXTRA[d],...WISH];
  photos.filter(p=>p.pick&&p.day===d).sort((a,b)=>a.time.localeCompare(b.time)).forEach((p,i)=>{
   if(!p.text){const h=+p.time.slice(0,2);p.text=(h<11?'早安！':h<18?'午安！':'晚安！')+pool[i%pool.length]}})}
}

function tile(p,label,on){const b=el('button',{className:'t'+(on?' sel':'')},el('img',{src:p.thumb,alt:p.day+' '+p.time}),el('span',{textContent:label}));return b}
function section(title,items,label,click){
 $('#main').append(el('h2',{textContent:`${title}（${items.length}）`}));
 const g=el('div',{className:'grid'});
 for(const p of items){const b=tile(p,label(p),click?.on(p));if(click)b.onclick=()=>{click.run(p,b)};g.append(b)}
 $('#main').append(g)
}
function btn(text,fn,cls=''){return el('button',{textContent:text,className:cls,onclick:fn})}
async function next(question,work){if(!await ask(question))return;await work?.();step++;render();scrollTo(0,0)}

function render(){
 const m=$('#main'),bar=$('#bar');m.textContent='';bar.textContent='';
 if(step>0)bar.append(btn('上一步',async()=>{if(await ask('回到上一步？')){step--;render()}},'s'));
 if(step===0){
  m.append(el('p',{textContent:'請選取 12/18–12/21 的相片。建議每次 200 張以內。'}),
   el('p',{className:'note',textContent:'要保留定位：在「照片」選取後按分享 →「選項」開啟「位置」→ 儲存到「檔案」，再從「檔案」選取。'}));
  bar.append(btn('選取相片',async()=>{if(await ask('開啟相片選取畫面？'))$('#file').click()}));
 }else if(step===1){
  for(const d of DAYS)section(`${d} ${WEEK[d]}`,photos.filter(p=>p.day===d),p=>p.time);
  if(skipped.length)m.append(el('details',{},el('summary',{textContent:`略過 ${skipped.length} 張`}),...skipped.map(s=>el('div',{className:'note',textContent:s.join('：')}))));
  bar.append(btn('下一步：地點',()=>next('依定位（約 300 公尺內）做地點歸類？',cluster)));
 }else if(step===2){
  m.append(el('p',{className:'note',textContent:'點名稱欄可改地點名稱。'}));
  for(const g of places){
   section(g.name,g.items,p=>p.day.slice(5)+' '+p.time);
   if(g.id){const i=el('input',{value:g.name,ariaLabel:'地點名稱'});
    i.onchange=async()=>{const v=i.value.trim();if(v&&await ask(`將「${g.name}」改名為「${v}」？`)){g.name=v;store.set('@'+g.id,{name:v})}render()};
    m.lastChild.before(i)}
  }
  bar.append(btn('下一步：人物',()=>next('地點歸類完成，開始人物歸類？',()=>sel.clear())));
 }else if(step===3){
  m.append(el('p',{className:'note',textContent:'點選相片（橘框），再按「標記人名」。不需標記可直接下一步。'}));
  section('全部相片',photos,p=>p.people.join('、')||p.time,{on:p=>sel.has(p),run:(p,b)=>{sel.has(p)?sel.delete(p):sel.add(p);b.classList.toggle('sel')}});
  for(const n of [...new Set(photos.flatMap(p=>p.people))])section('人物：'+n,photos.filter(p=>p.people.includes(n)),p=>p.day.slice(5));
  const name=el('input',{placeholder:'輸入人名'});
  const tag=async add=>{const n=name.value.trim();if(!n||!sel.size)return status('請先選相片並輸入人名。');
   if(!await ask(`${add?'在':'從'} ${sel.size} 張相片${add?'加上':'移除'}「${n}」？`))return;
   for(const p of sel){p.people=p.people.filter(x=>x!==n);if(add)p.people.push(n);store.set(p.key,{people:p.people})}sel.clear();render()};
  bar.prepend(name);
  bar.append(btn('標記人名',()=>tag(true),'s'),btn('移除',()=>tag(false),'s'),btn('下一步：精選',()=>next('每日自動精選最多 10 張（依清晰度、亮度，排除相似照）？',pickBest)));
 }else if(step===4){
  m.append(el('p',{className:'note',textContent:'橘框為精選。點相片可換入或換出，每日最多 10 張。'}));
  for(const d of DAYS){const list=photos.filter(p=>p.day===d);
   section(`${d} ${WEEK[d]}・已選 ${list.filter(p=>p.pick).length}`,list,p=>p.time,{on:p=>p.pick,run:async p=>{
    if(!p.pick&&list.filter(q=>q.pick).length>=10)return ask('這天已有 10 張，請先取消一張。');
    if(await ask(p.pick?`取消精選 ${p.time} 這張？`:`加入精選 ${p.time} 這張？`)){const y=scrollY;p.pick=!p.pick;render();scrollTo(0,y)}}})}
  bar.append(btn('下一步：問候語',()=>{if(!photos.some(p=>p.pick))return status('請至少選 1 張。');next('為精選相片套用簡短親切的問候語？',greet)}));
 }else{
  m.append(el('p',{className:'note',textContent:'問候語可直接修改。按「製作圖片」後即可分享或儲存。'}));
  for(const p of photos.filter(p=>p.pick)){
   const t=el('textarea',{value:p.text,rows:2,ariaLabel:'問候語'});
   t.onchange=async()=>{if(await ask('儲存修改後的問候語？')){p.text=t.value;store.set(p.key,{text:p.text});output=[]}else t.value=p.text};
   m.append(el('div',{className:'card'},el('img',{src:p.thumb,alt:''}),el('div',{className:'note',textContent:[p.day+' '+p.time,p.place.name,p.people.join('、')].filter(Boolean).join('｜')}),t))
  }
  bar.append(btn('製作圖片',async()=>{if(await ask('將問候語加到精選相片上（原相片不變）？'))await compose()}),
   btn('分享／儲存圖片',()=>share(output,'圖片')),btn('匯出清單',exportList,'s'));
 }
}

function wrap(x,text,w){const lines=[''];for(const ch of text){if(ch==='\n'){lines.push('');continue}
 const i=lines.length-1;if(x.measureText(lines[i]+ch).width>w&&lines[i])lines.push(ch);else lines[i]+=ch}return lines}
async function compose(){
 const list=photos.filter(p=>p.pick);output=[];let n=0;
 for(const p of list){status(`製作中 ${++n}/${list.length}`);
  try{const{img,url}=await load(p.file),c=canvas(img,1600),x=c.getContext('2d');URL.revokeObjectURL(url);
   const s=Math.round(Math.min(c.width,c.height)*.055);x.font=`600 ${s}px -apple-system,"PingFang TC",sans-serif`;
   const L=wrap(x,p.text,c.width-s*2),h=L.length*s*1.4+s;
   x.fillStyle='rgba(0,0,0,.5)';x.fillRect(0,c.height-h,c.width,h);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
   L.forEach((l,i)=>x.fillText(l,c.width/2,c.height-h+s*.5+s*1.4*(i+.5)));
   const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));
   output.push(new File([blob],`${p.day}_${String(n).padStart(2,'0')}.jpg`,{type:'image/jpeg'}));
  }catch(e){status('有一張相片製作失敗：'+p.day+' '+p.time)}
 }
 status(`完成 ${output.length}/${list.length} 張，請按「分享／儲存圖片」。`);
}
async function share(list,what){
 if(!list.length)return status('請先按「製作圖片」。');
 if(!await ask(`開啟分享畫面，處理 ${list.length} 個${what}檔案？\n傳給誰、是否儲存由您決定。`))return;
 try{if(navigator.canShare?.({files:list}))return await navigator.share({files:list})}
 catch(e){if(e.name!=='AbortError')status('分享失敗，請再按一次。');return}
 for(const f of list){const a=el('a',{href:URL.createObjectURL(f),download:f.name});a.click()}
}
function exportList(){
 const q=v=>{v=String(v);if(/^[=+\-@]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
 const rows=[['日期','時間','地點','人物','精選','問候語'],...photos.map(p=>[p.day,p.time,p.place?.name||'',p.people.join('、'),p.pick?'是':'',p.pick?p.text:''])];
 share([new File(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n')],'相片歸類清單.csv',{type:'text/csv'})],'清單');
}

$('#file').onchange=async e=>{
 files=[...e.target.files];e.target.value='';if(!files.length)return;
 if(!await ask(`分析這 ${files.length} 張相片，依拍攝日期歸類？`))return;
 $('#bar').textContent='';await importFiles();
 if(photos.length)step=1;render();
};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{if(!photos.length)status('可離線使用。相片只在這支手機上處理，不會上傳。')}).catch(()=>{});
render();
