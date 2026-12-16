const $=s=>document.getElementById(s),fa=n=>Number(n).toLocaleString('fa-IR');
const K=matchMedia('(prefers-reduced-motion:reduce)').matches?.01:1,wait=ms=>new Promise(r=>setTimeout(r,ms*K));
const SLOTS=[[69,62,20],[65,57,-8],[58,66,8]],MAX=14;
let letters=[],ready=false,busy=false,db=null,fresh=false,lastId=null;
const LS='nowruz-letters-v1';
const loadLocal=()=>{try{return JSON.parse(localStorage.getItem(LS)||'[]')}catch{return[]}};
const saveLocal=a=>{try{localStorage.setItem(LS,JSON.stringify(a))}catch{}};
function slot(i,n){if(n<=3||i<3)return SLOTS[i]||SLOTS[0];return[78+((i*7)%7)-3,61+((i*5)%7)-3,((i*37)%44)-22]}
function render(){
  const n=letters.length,L=$('layer');L.textContent='';
  const first=Math.max(0,n-MAX);
  for(let i=first;i<n;i++){
    const idx=i-first,[x,y,r]=slot(n<=3?i:idx,n);
    const d=document.createElement('div');d.className='env'+(fresh&&i===n-1?' new':'');
    d.style.cssText=`left:${x}%;top:${y}%;--r:${r}deg`;
    d.innerHTML='<svg viewBox="0 0 32 22"><use href="#e"/></svg>';L.append(d);
  }
  fresh=false;
  $('zone').hidden=!n;
  const st=$('status');
  st.textContent=!ready?'در حال بارگذاری سفره…':n?`${fa(n)} تا نامه روی این سفره گذاشتن! `:'هنوز کسی نامه نذاشته :( ';
  const p=$('pop');p.textContent='';
  const h=document.createElement('h2');h.textContent='نامه‌ها؛ یکی را بخوانید';p.append(h);
  [...letters].reverse().forEach(l=>{
    const b=document.createElement('button');b.type='button';b.setAttribute('role','menuitem');
    const nm=l.anon||!l.name?null:l.name;
    if(nm){const bd=document.createElement('bdi');bd.textContent=nm;b.append(bd)}else{b.textContent='ناشناس';b.className='an'}
    b.onclick=()=>{showPop(false);openRead(l)};p.append(b);
  });
}
function showPop(v){$('pop').hidden=!v;$('zone').setAttribute('aria-expanded',v)}
let pt;const z=$('zone');
z.addEventListener('mouseenter',()=>{if(matchMedia('(click:click)').matches){clearTimeout(pt);showPop(true)}});
z.addEventListener('mouseleave',()=>{pt=setTimeout(()=>showPop(false),350)});
$('pop').addEventListener('mouseenter',()=>clearTimeout(pt));
$('pop').addEventListener('mouseleave',()=>{pt=setTimeout(()=>showPop(false),350)});
z.addEventListener('click',()=>showPop($('pop').hidden));
document.addEventListener('click',e=>{if(!e.target.closest('#pop,#zone'))showPop(false)});

function toast(t,bad){const e=$('toast');e.textContent=t;e.className='toast on'+(bad?' bad':'');clearTimeout(toast.t);toast.t=setTimeout(()=>e.className='toast',4200)}

const S=$('scene');let sceneOpen=false;
async function openScene(){
  sceneOpen=true;S.className='scene';S.hidden=false;await wait(20);S.classList.add('show');
  await wait(250);S.classList.add('open');await wait(750);S.classList.add('rise');await wait(850);S.classList.add('expand');await wait(850);
}
async function closeScene(leave){
  S.classList.remove('expand');await wait(850);S.classList.remove('rise');await wait(900);S.classList.remove('open');await wait(750);
  if(leave){S.classList.add('leave');await wait(950)}
  S.classList.remove('show');await wait(300);S.hidden=true;S.className='scene';sceneOpen=false;
}
function openWrite(){
  if(sceneOpen)return;
  $('form').hidden=false;$('read').hidden=true;$('err').textContent='';
  openScene().then(()=>$('fn').disabled?$('ft').focus():$('fn').focus());
}
function openRead(l){
  if(sceneOpen)return;
  $('form').hidden=true;$('read').hidden=false;
  const anon=l.anon||!l.name;
  $('rf').textContent=anon?'از طرف: ناشناس':'از طرف: ';
  if(!anon){const b=document.createElement('bdi');b.textContent=l.name;$('rf').append(b)}
  $('rt').textContent=l.text;openScene();
}
$('cta').onclick=openWrite;
$('rc').onclick=()=>closeScene(false);
$('fc').onclick=()=>{if(!busy)closeScene(false)};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sceneOpen&&!busy&&S.classList.contains('expand'))closeScene(false)});
$('fa').onchange=e=>{$('fn').disabled=e.target.checked};

$('form').addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;
  const anon=$('fa').checked,name=$('fn').value.trim().slice(0,40),text=$('ft').value.trim().slice(0,800);
  const er=$('err');
  if(!anon&&!name){er.textContent='لطفاً نام خود را بنویسید یا گزینه «ارسال ناشناس» را بزنید.';$('fn').focus();return}
  if(text.length<3){er.textContent='متن نامه کمی کوتاه است؛ چند کلمه‌ی دیگر بنویسید.';$('ft').focus();return}
  er.textContent='';busy=true;$('fs').disabled=true;$('fs').textContent='در حال ارسال…';
  const l={name:anon?'':name,anon,text,createdAt:Date.now()};
  let ok=true;
  try{
    if(db)await db.collection('letters').add(l);
    else{l.id='l'+l.createdAt;letters=[...letters,l];saveLocal(letters)}
  }catch(x){ok=false;er.textContent='ارسال نامه انجام نشد. اگر وارد حساب نشده‌اید یا اتصال قطع است، دوباره تلاش کنید.'}
  if(ok){
    await closeScene(true);fresh=true;
    if(!db)render();
    toast('نامه نوروزی شما با موفقیت به سفره هفت سین اضافه شد!');
    $('form').reset();$('fn').disabled=false;
  }
  busy=false;$('fs').disabled=false;$('fs').textContent='ارسال نامه';
});

(async()=>{
  let t=setTimeout(()=>{if(!ready){letters=loadLocal();ready=true;render()}},8000);
  try{
    db=typeof claude!=='undefined'?await claude.use('db'):null;
    if(db){
      db.collection('letters').orderBy('createdAt','asc').onSnapshot(s=>{
        const was=letters.length;letters=s.docs.map(d=>({id:d.id,...d.data()}));
        if(ready&&letters.length>was)fresh=true;ready=true;render();
      },()=>{ready=true;$('status').textContent='بارگذاری نامه‌ها ممکن نشد. صفحه را دوباره باز کنید.'});
    }else{letters=loadLocal();ready=true;render()}
  }catch{letters=loadLocal();ready=true;render()}
  clearTimeout(t);
})();
render();
