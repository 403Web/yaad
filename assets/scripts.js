/* Table page: loads the table from the API, shows envelopes, lets visitors write letters. */
const $=s=>document.getElementById(s),fa=n=>Number(n).toLocaleString('fa-IR'),Y=window.Yaad;
const K=matchMedia('(prefers-reduced-motion:reduce)').matches?.01:1,wait=ms=>new Promise(r=>setTimeout(r,ms*K));
const SLOTS=[[82,62,20],[79,57,-8],[84.5,66,8]],MAX=14; // visual centres, % of the photo
let letters=[],ready=false,busy=false,fresh=false,mode='public',ref='',sofre=null,failed=false;
const OWNER_PAGE=document.body.dataset.sofreMode==='mine';
const REF=/^[A-Za-z0-9_-]{1,64}$/;
/* ---------- rendering ---------- */
const canRead=()=>mode==='owner'&&(!Y.config.lockLettersUntilNowruz||Y.isNowruz());
const fmtDate=d=>{const t=new Date(d);return isNaN(t)?'':t.toLocaleDateString('fa-IR',{month:'long',day:'numeric'})};
function slot(i,n){if(n<=3||i<3)return SLOTS[i]||SLOTS[0];return[81+((i*7)%7)-3,62+((i*5)%7)-3,((i*37)%44)-22]}
function setStatus(text,retry){
  const st=$('status');st.textContent=text;
  if(retry){const b=document.createElement('button');b.type='button';b.className='btns ghost ms-2';b.textContent='تلاش دوباره';b.onclick=()=>load();st.append(' ',b)}
}
function render(){
  const n=letters.length,L=$('layer');L.textContent='';
  const first=Math.max(0,n-MAX);
  for(let i=first;i<n;i++){
    const idx=i-first,[x,y,r]=slot(n<=3?i:idx,n);
    const d=document.createElement('div');d.className='env'+(fresh&&i===n-1?' new':'');
    d.style.cssText=`left:${x-1.15}%;top:${y+4.17}%;--r:${r}deg`;
    d.innerHTML='<svg viewBox="0 0 32 22"><use href="#e"/></svg>';L.append(d);
  }
  fresh=false;
  $('zone').hidden=!n;
  if(ready){
    setStatus(n?(mode==='owner'?`${fa(n)} نامه برات گذاشتن!`:`${fa(n)} نامه روی این سفره گذاشتن!`):(mode==='owner'?'هنوز کسی برات نامه نذاشته :( لینک سفره‌ات رو برای دوستات بفرست!':'هنوز کسی نامه نذاشته :( '));
  }
  const p=$('pop');p.textContent='';
  const h=document.createElement('h2');
  h.textContent=mode==='owner'?(canRead()?'نامه‌ها؛ یکی را بخوان':'نامه‌ها با سال تحویل باز می‌شن'):'کسانی که نامه گذاشتن';p.append(h);
  [...letters].reverse().forEach(l=>{
    const b=document.createElement('button');b.type='button';b.setAttribute('role','menuitem');
    const nm=document.createElement('span');
    if(l.anon||!l.name){nm.textContent='ناشناس';nm.className='an'}else{const bd=document.createElement('bdi');bd.textContent=l.name;nm.append(bd)}
    const dt=document.createElement('span');dt.className='d';dt.textContent=fmtDate(l.date);
    b.append(nm,dt);b.onclick=()=>{showPop(false);openRead(l)};p.append(b);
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
document.addEventListener('yaad:nowruz',render);

function toast(t,bad){const e=$('toast');e.textContent=t;e.className='toast on'+(bad?' bad':'');clearTimeout(toast.t);toast.t=setTimeout(()=>e.className='toast',4200)}

/* ---------- scene (envelope animation) ---------- */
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
  if(sceneOpen||!ready||failed)return;
  $('form').hidden=false;$('read').hidden=true;$('err').textContent='';
  if(Y.auth.token&&Y.auth.name&&!$('fa').checked&&!$('fn').value)$('fn').value=Y.auth.name;
  syncSend();
  openScene().then(()=>$('fn').readOnly?$('ft').focus():$('fn').focus());
}
function openRead(l){
  if(sceneOpen)return;
  if(mode!=='owner')return toast('فقط صاحب سفره می‌تونه نامه‌ها رو بخونه.');
  if(!canRead())return toast('نامه‌ها با سال تحویل باز می‌شن؛ کمی صبر کن!');
  if(typeof l.text!=='string')return toast('این نامه هنوز در دسترس نیست.',true);
  $('form').hidden=true;$('read').hidden=false;$('err').textContent='';
  const anon=l.anon||!l.name;
  $('rf').textContent=anon?'از طرف: ناشناس':'از طرف: ';
  if(!anon){const b=document.createElement('bdi');b.textContent=l.name;$('rf').append(b)}
  $('rt').textContent=l.text;openScene();
}
$('cta').onclick=openWrite;
$('rc').onclick=()=>closeScene(false);
$('fc').onclick=()=>{if(!busy)closeScene(false)};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sceneOpen&&!busy&&S.classList.contains('expand'))closeScene(false)});

/* ---------- form ---------- */
function canSend(){return $('ft').value.trim().length>0&&($('fa').checked||$('fn').value.trim().length>0)}
function syncSend(){$('fs').disabled=busy||!canSend();$('ft').classList.remove('bad');$('fn').classList.remove('bad')}
['ft','fn','fa'].forEach(id=>$(id).addEventListener('input',syncSend));
const isAnonName=v=>/^(ناشناس|anonymous)$/i.test(v.trim());
let savedName='';
function setAnon(on){
  const f=$('fn');
  if(on){if(!isAnonName(f.value))savedName=f.value;f.value='ناشناس';f.readOnly=true;$('fa').checked=true}
  else{f.readOnly=false;f.value=savedName;savedName='';$('fa').checked=false}
  syncSend();
}
$('fa').onchange=e=>setAnon(e.target.checked);
$('fn').addEventListener('input',()=>{if(!$('fa').checked&&isAnonName($('fn').value))setAnon(true)});

$('form').addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;
  const anon=$('fa').checked||isAnonName($('fn').value),name=anon?'ناشناس':$('fn').value.trim().slice(0,40),text=$('ft').value.trim().slice(0,800);
  const er=$('err');
  if(!anon&&!name){er.textContent='لطفاً نام خود را بنویسید یا گزینه «ارسال ناشناس» را بزنید.';$('fn').focus();return}
  if(!text){er.textContent='نوشتن متن نامه الزامی است.';$('ft').classList.add('bad');$('ft').focus();return}
  if(text.length<3){er.textContent='متن نامه کمی کوتاه است؛ چند کلمه‌ی دیگر بنویسید.';$('ft').classList.add('bad');$('ft').focus();return}
  er.textContent='';busy=true;$('fs').disabled=true;$('fs').textContent='در حال ارسال…';
  let ok=true;
  try{await Y.api('/v1/sofre/'+encodeURIComponent(ref)+'/',{method:'POST',body:{name,content:text,anonymous:anon}})}
  catch(x){ok=false;er.textContent=x.status===404?'این سفره دیگه وجود نداره.':x.message}
  if(ok){
    await closeScene(true);
    const refreshed=await refresh();
    toast(refreshed?'نامه نوروزی شما با موفقیت به سفره هفت سین اضافه شد!':'نامه ارسال شد، اما به‌روزرسانی سفره ناموفق بود.',!refreshed);
    $('form').reset();savedName='';$('fn').readOnly=false;syncSend();
  }
  busy=false;$('fs').textContent='ارسال نامه';syncSend();
});

/* ---------- loading from the API ---------- */
const mapLetters=a=>(a||[]).map(l=>({name:l.name,anon:!!l.anonymous,date:l.date,text:l.content}));
function apply(data,asOwner){
  sofre=data.sofre||{};ref=sofre.public_ref||ref;mode=asOwner?'owner':'public';
  const was=letters.length;letters=mapLetters(data.letters);
  if(ready&&letters.length>was)fresh=true;
  const nm=sofre.name||'';
  const h=$('title');h.textContent='هفت سین ';if(nm){const b=document.createElement('bdi');b.textContent=nm;h.append(b)}
  const sub=$('sub');sub.textContent='';
  if(asOwner)sub.textContent='نامه‌هایی که برات گذاشتن این‌جاست';
  else{sub.append('برای ');if(nm){const b=document.createElement('bdi');b.textContent=nm;sub.append(b)}sub.append(' یه نامه بذار')}
  document.title=(nm?`سفره هفت‌سین ${nm}`:'سفره هفت‌سین')+' | یاد';
  const own=asOwner;
  if(ownerAuthCta)ownerAuthCta.hidden=true;
  $('cta').hidden=own;$('create-link').hidden=own;$('share').hidden=!own;
  $('hint').textContent=own?(canRead()?'برای خوندن نامه‌ها روشون کلیک کن!':'نامه‌ها با سال تحویل باز می‌شن!'):'نامه‌ها رو فقط صاحب سفره می‌تونه بخونه.';
  if(own){$('share-code').textContent=ref;}
  failed=false;ready=true;$('cta').disabled=false;render();
}
function showAccountModal(){
  const modal=$('accountmodal');
  if(!modal||!window.bootstrap)return;
  window.bootstrap.Modal.getOrCreateInstance(modal).show();
}
const ownerAuthCta=$('owner-auth-cta');
if(ownerAuthCta)ownerAuthCta.addEventListener('click',showAccountModal);
function clearOwnerView(message){
  letters=[];ready=false;busy=false;fresh=false;mode='owner';ref='';sofre=null;failed=true;
  $('layer').textContent='';$('zone').hidden=true;$('pop').textContent='';$('pop').hidden=true;
  $('share').hidden=true;$('share-code').textContent='';$('cta').hidden=true;$('create-link').hidden=true;
  $('hint').textContent='';$('title').textContent='هفت سین';$('sub').textContent='';
  document.title='سفره هفت‌سین | یاد';
  if(ownerAuthCta)ownerAuthCta.hidden=false;
  setStatus(message||'برای دیدن سفره خودت، ثبت‌نام کن یا وارد شو.');
}
async function fetchTable(){
  const params=new URLSearchParams(location.search);
  const publicRef=params.get('public_ref')||params.get('ref')||params.get('code');

  // If the requested public reference belongs to the signed-in user, always use
  // the authenticated owner page instead of the public endpoint.
  if(!OWNER_PAGE&&publicRef&&Y.auth.token&&Y.auth.publicRef&&
     String(Y.auth.publicRef).toUpperCase()===String(publicRef).toUpperCase()&&
     await Y.checkSession()){   // the cached code alone does not prove we are still signed in
    window.location.replace('my-sofre.html');
    return null;
  }

  // my-sofre.html is always the authenticated owner view. On sofre.html,
  // a public code selects a public table; without a code, load the current user's table.
  if(!OWNER_PAGE&&publicRef){
    if(!REF.test(publicRef)){const e=new Y.ApiError(404,'');throw e}
    const r=await Y.api('/v1/sofre/'+encodeURIComponent(publicRef)+'/',{cache:'no-store'});
    const owner=r.redirected&&/my-sofre/.test(r.url)||(r.data.letters||[]).some(l=>typeof l.content==='string');
    ref=publicRef;return{data:r.data,owner:!!owner};
  }

  if(!Y.auth.token){const e=new Y.ApiError(401,'برای دیدن سفره خودت وارد شو.');e.ownerAccess=true;throw e;}
  const r=await Y.api('/v1/my-sofre/',{auth:true,cache:'no-store'});
  if(r.status!==200)throw new Y.ApiError(r.status,'دریافت سفره با خطا مواجه شد.');
  return{data:r.data,owner:true};
}
async function load(attempt){
  attempt=attempt||0;
  const params=new URLSearchParams(location.search);
  const requestedRef=params.get('public_ref')||params.get('ref')||params.get('code');
  const hasPublicRef=!!requestedRef;
  const ownerView=OWNER_PAGE||!hasPublicRef;
  ready=false;failed=false;if(ownerAuthCta)ownerAuthCta.hidden=true;$('cta').disabled=true;setStatus('در حال بارگذاری سفره…');
  if(ownerView&&!Y.auth.token){
    clearOwnerView();showAccountModal();return;
  }
  try{
    const r=await fetchTable();
    if(r)apply(r.data,r.owner);
  }
  catch(x){
    if(ownerView){
      if(x.sessionValid){failed=true;ready=false;setStatus('وارد شدی، ولی سرور اجازه‌ی دریافت سفره رو نداد.',true);return}
      if(x.status===401||x.ownerAccess){clearOwnerView('برای دیدن سفره خودت، ثبت‌نام کن یا وارد شو.');showAccountModal();return;}
      // Not a sign-in problem (server unreachable, 5xx, ...): the session is fine, so do NOT show the login modal.
      // Retry by itself a couple of times (right after login the first request can race), then offer a button.
      if(attempt<2){setStatus('در حال تلاش مجدد…');setTimeout(()=>load(attempt+1),1200*(attempt+1));return}
      failed=true;ready=false;$('layer').textContent='';$('zone').hidden=true;
      setStatus(x.message,true);return;
    }
    failed=true;ready=false;letters=[];sofre=null;ref='';$('layer').textContent='';$('zone').hidden=true;
    setStatus(x.status===404?'سفره‌ای با این کد پیدا نشد.':x.message,x.status!==404);
    if(x.status===404){$('cta').hidden=true;$('hint').textContent='';}
  }
}
async function refresh(){   // after posting a letter
  try{const r=await fetchTable();if(r){apply(r.data,r.owner);return true}}
  catch(x){}
  return false;
}

/* ---------- share box (owner) ---------- */
const shareUrl=()=>{
  const publicRef=(sofre&&sofre.public_ref)||ref||Y.auth.publicRef;
  if(!publicRef)return '';
  const base=String(Y.config.baseUrl||location.origin).replace(/\/+$/,'');
  return base+'/sofre?public_ref='+encodeURIComponent(publicRef);
};
async function copyToClipboard(value){
  if(navigator.clipboard&&window.isSecureContext){
    try{await navigator.clipboard.writeText(value);return true}catch(e){}
  }
  const t=document.createElement('textarea');
  t.value=value;t.setAttribute('readonly','');
  t.style.position='fixed';t.style.opacity='0';t.style.pointerEvents='none';
  document.body.append(t);t.select();t.setSelectionRange(0,t.value.length);
  let copied=false;
  try{copied=document.execCommand('copy')}catch(e){}
  t.remove();
  if(!copied)throw new Error('clipboard unavailable');
  return true;
}
const copyButton=$('share-copy');
const originalCopyMarkup=copyButton.innerHTML;
let copyResetTimer=null;
copyButton.onclick=async()=>{
  const url=shareUrl();
  if(!url)return toast('لینک سفره در دسترس نیست.',true);
  copyButton.disabled=true;
  try{
    await copyToClipboard(url);
    copyButton.innerHTML='<i class="bi bi-check-lg" aria-hidden="true"></i>';
    copyButton.setAttribute('aria-label','لینک کپی شد');
    copyButton.classList.add('copied');
    toast('لینک سفره کپی شد! برای دوستات بفرستش.');
    clearTimeout(copyResetTimer);
    copyResetTimer=setTimeout(()=>{
      copyButton.innerHTML=originalCopyMarkup;
      copyButton.setAttribute('aria-label','کپی لینک');
      copyButton.classList.remove('copied');
      copyButton.disabled=false;
    },2200);
  }catch(e){
    copyButton.disabled=false;
    toast('کپی لینک انجام نشد؛ دسترسی کلیپ‌بورد مرورگر را بررسی کن.',true);
  }
};

// A page restored from the back-forward cache must never reveal a previous
// owner's letters after sign-out. Re-fetch the private page only with a token.
if(OWNER_PAGE||!/[?&](public_ref|ref|code)=[^&]/.test(location.search)){
  document.addEventListener('yaad:signedout',function(){clearOwnerView();if(!Y.leaving)showAccountModal();}); // no login popup while leaving
  // Another tab switched to a different account: never keep the previous owner's letters on screen.
  window.addEventListener('storage',function(e){if(e.key==='yaad.token'&&e.oldValue&&e.newValue&&e.oldValue!==e.newValue)location.reload()});
  window.addEventListener('pagehide',function(){clearOwnerView();});
  window.addEventListener('pageshow',function(e){
    if(!e.persisted)return;
    if(Y.auth.token)load();
    else{clearOwnerView();showAccountModal();}
  });
}

// Signed in from another tab while this page still shows the signed-out view.
document.addEventListener('yaad:signedin',function(){
  if(ready||!failed||!(OWNER_PAGE||!location.search))return;
  const m=$('accountmodal');if(m&&window.bootstrap){const i=window.bootstrap.Modal.getInstance(m);if(i)i.hide()}
  load();
});

load();
