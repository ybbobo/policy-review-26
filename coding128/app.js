import {labels,menu,validEntry} from "./rules.js";
const endpoint = "https://review-coding128-x93rgh6t.aster-sync-probe.workers.dev";
const el = id => document.getElementById(id);
const role = Number(document.body.dataset.reviewer);
const read = async path => {
  const res = await fetch(path,{credentials:'omit',referrerPolicy:'no-referrer'});
  if (!res.ok) throw Error('load');
  return res;
};
const digest = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))]
  .map(x=>x.toString(16).padStart(2,'0')).join('');
function node(tag,content) {
  const item = document.createElement(tag);
  item.textContent = content;
  return item;
}
// 译文只参与显示。以原题本的摘要核对密文，防止不同版本、不同入口的译文串用。
async function loadChinese(book,encrypted,cipher,download) {
  const bytes=await download;
  if (!bytes) return null;
  try {
    const additionalData=await crypto.subtle.digest('SHA-256',encrypted);
    const clear=await crypto.subtle.decrypt({
      name:'AES-GCM',iv:bytes.slice(0,12),additionalData
    },cipher,bytes.slice(12));
    const table=JSON.parse(new TextDecoder().decode(clear));
    const fields=['question','opt1','opt2','policy','response'];
    if (!book.every(item=>fields.every(k=>typeof table[item.code]?.[k]==='string'))) return null;
    return table;
  } catch {return null;}
}
async function boot() {
  const secret=location.hash.slice(1);
  if(!/^[0-9a-f]{64}$/.test(secret)){
    el('loading').textContent='请使用收到的完整专属链接，保留 # 及后面的全部字符。';
    return;
  }
  const download=el('toggleZh') ? read('./zh-v1.bin').then(r=>r.arrayBuffer()).catch(()=>null) : null;
  const [bookResponse,guideResponse,practiceResponse] = await Promise.all([read('./book.bin'),read('../guide.json'),read('../practice.json')]);
  const [encrypted,guide,practice] = await Promise.all([bookResponse.arrayBuffer(),guideResponse.json(),practiceResponse.json()]);
  const raw = Uint8Array.from(secret.match(/../g), v=>parseInt(v,16));
  const cipher=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
  const plaintext=await crypto.subtle.decrypt({name:'AES-GCM',iv:encrypted.slice(0,12)},cipher,encrypted.slice(12));
  const book=JSON.parse(new TextDecoder().decode(plaintext));
  if(book.role!==role || book.data.length!==128 || practice.length!==10)throw Error('edition');
  const translations=await loadChinese([...book.data,...practice],encrypted,cipher,download);
  start(book,guide,practice,translations);
  el('loading').hidden=true;
}
window.addEventListener('hashchange',()=>location.reload());
boot().catch(err=>{
  el('loading').textContent=err.name==='OperationError'?'链接与这份记录不符。请重新打开收到的完整专属链接。':'题本加载失败。请检查网络，在系统浏览器中打开原链接并刷新。';
});

function start({key,token,data},guide,practice,translations) {
  if (el('toggleZh')) {
    const toggle=el('toggleZh');
    toggle.hidden=!translations;
    if(!translations)el('readHint').textContent='中文未载入，当前仅显示英文。请确认进度已保存后刷新。';
    el('editor').classList.toggle('english-only',!translations);
    toggle.onclick=()=>{
      const english=el('editor').classList.toggle('english-only');
      toggle.textContent=english?'显示中文':'隐藏中文';
      toggle.setAttribute('aria-pressed',String(!english));
    };
  }
  const backupKey=key+'-backup';
  const receiptKey=key+'-receipt';
  const fresh=()=>({key,position:0,exercise:0,mode:'formal',answers:{},practice:{}});
  const blank=()=>Array(9).fill('');
  const training=()=>state.mode==='practice';
  const list=()=>training()?practice:data;
  const responses=()=>training()?state.practice:state.answers;
  const position=()=>training()?state.exercise:state.position;
  const current=()=>list()[position()];
  const values=item=>responses()[item.code] || blank();
  const done=item=>validEntry(values(item),item.open);
  const touched=item=>values(item).some(x=>x.trim());
  const form=()=>JSON.stringify({key,answers:Object.fromEntries(data.map(x=>[x.code,state.answers[x.code]]))});
  let state=fresh(), resumed=false, busy=false, receipt=null, pending='',lastSaved=null, blocked=false;
  function notice(text,ok=false) {
    el('notice').textContent=text;
    el('notice').hidden=!text;
    el('notice').dataset.ok=String(ok);
  }
  function checked(raw) {
    const doc=JSON.parse(raw);
    if(doc?.key!==key || !['practice','formal'].includes(doc.mode) ||
       !Number.isInteger(doc.position) || doc.position<0 || doc.position>=data.length ||
       !Number.isInteger(doc.exercise) || doc.exercise<0 || doc.exercise>=practice.length)throw Error('wrong backup');
    function validated(map,items){
      if(!map || typeof map!=='object' || Array.isArray(map))throw Error('invalid map');
      for(const [id,entry] of Object.entries(map)){
        const item=items.find(t=>t.code===id);
        if(!item || !validEntry(entry,item.open,true))throw Error('invalid row');
      }
      return map;
    }
    return {key,position:doc.position,exercise:doc.exercise,mode:doc.mode,answers:validated(doc.answers,data),practice:validated(doc.practice,practice)};
  }
  try {
    lastSaved=localStorage.getItem(key);
    if(lastSaved){state=checked(lastSaved);resumed=true;}
  }catch{
    blocked=true;notice('无法读取此浏览器的原进度。请从备份恢复，或在填写后用「导出备份」保存。');
  }
  function persist(override=false) {
    const save=el('save');
    try {
      if(!override && (blocked || localStorage.getItem(key)!==lastSaved))throw Error();
      const next=JSON.stringify(state);
      localStorage.setItem(key,next);
      lastSaved=next; blocked=false;
      save.textContent='已自动保存到本机 · '+new Date().toLocaleTimeString('zh-CN',{hour12:false});
      save.className='';
    }catch{
      save.className='warn';
      save.textContent='本机未保存，请导出备份并检查是否有其他标签页在作答。';
    }
  }
  window.addEventListener('storage',e=>{
    if(e.key===key && e.newValue!==lastSaved){
      blocked=true;
      notice('另一页更新了进度。请先导出当前备份，然后刷新，避免覆盖。');
      el('save').className='warn';el('save').textContent='已暂停本机自动保存';
    }
  });
  function showGuide() {
    el('editor').hidden=el('tabs').hidden=true;
    el('back').hidden=!resumed; el('guide').hidden=false;
    window.showGuide(el('guide'),{guide,practice,exampleZh:translations?.[practice[0].code],resume:Object.keys(state.practice).length>0,
      onPractice:()=>open('practice'),onFormal:()=>open('formal'),onClose:()=>open(state.mode)});
    window.scrollTo(0,0);
  }
  function open(mode) {
    state.mode=mode;resumed=true;
    el('editor').hidden=el('tabs').hidden=false;
    el('guide').hidden=el('back').hidden=true;
    el('guide').replaceChildren();
    el('toPractice').setAttribute('aria-current',String(training()));
    el('toFormal').setAttribute('aria-current',String(!training()));
    el('practiceNote').hidden=el('reference').hidden=el('practiceFinish').hidden=!training();
    el('submit').hidden=training();
    el('sectionTag').textContent=training()?'虚构练习':'正式编码';
    el('jump').replaceChildren(...list().map((item,i)=>new Option(item.code,String(i))));
    display(position());
  }
  function display(index) {
    if(index<0||index>=list().length)return;
    if (training())state.exercise=index;else state.position=index;
    el('jump').value=String(index);
    const item=current();
    el('counter').textContent=(training()?'练习 ':'记录 ')+ (index+1)+' / '+list().length;
    el('code').textContent=item.code;
    el('question').textContent=item.question;
    el('options').replaceChildren(node('div','① '+item.opt1),node('div','② '+item.opt2));
    el('policy').replaceChildren(...item.policy.split('\n').map(t=>node('p',t)));
    // 保留原文及其截断或无效状态，不能按 JSON 解析成败改变展示。
    el('response').textContent=item.response;
    const zh=translations?.[item.code];
    if(zh){
      el('questionZh').textContent=zh.question;
      el('optionsZh').replaceChildren(node('div','① '+zh.opt1),node('div','② '+zh.opt2));
      el('policyZh').replaceChildren(...zh.policy.split('\n').map(t=>node('p',t)));
      el('responseZh').textContent=zh.response;
    }
    el('solution').hidden=true;el('solution').replaceChildren();
    el('reference').textContent='练习对照';
    el('reference').setAttribute('aria-expanded','false');
    el('prev').disabled=index===0;
    el('next').textContent=index===list().length-1?'检查完成情况':'下一条';
    el('fields').replaceChildren(...labels.map((title,i)=>field(item,i,title)));
    refresh();persist();window.scrollTo(0,0);
  }
  function field(item,i,title) {
    const group=node('div','');group.className='field';
    const label=node('label',title);
    if(i===3 || i===4){
      const key=i===3?'opt1':'opt2';
      label.append(node('span',' · '+item[key]));
      const zh=translations?.[item.code]?.[key];
      if(zh && zh!==item[key]){
        const gloss=node('span',zh);
        gloss.className='zh';
        label.append(gloss);
      }
    }
    const options=menu(i,item.open);
    let control;
    if(options){
      control=document.createElement('select');
      control.add(new Option('请选择',''));
      options.forEach(v=>control.add(new Option(v,v)));
    }else{
      control=document.createElement(i===8?'textarea':'input');
      control.maxLength=i===8?2400:256;
      control.placeholder=i===8?'按需摘录关键短语，勿填个人信息':'原答单个结果 / 未写 / 不清';
      control.autocomplete='off';
    }
    control.id=label.htmlFor='f'+i;control.required=i!==8;
    control.value=values(item)[i];
    control.classList.toggle('filled',!!control.value.trim());
    control.addEventListener('input',()=>{
      const answer=responses()[item.code]??=blank();
      answer[i]=control.value;
      control.classList.toggle('filled',!!control.value.trim());
      group.classList.remove('mark');
      if(!training()){
        pending='';receipt=null;
        try{localStorage.removeItem(receiptKey)}catch{}
      }
      persist();refresh();
    });
    group.append(label,control);return group;
  }
  function refresh(){
    const items=list(), item=current();
    let complete=0,started=0;
    const dropdown=el('jump');
    items.forEach((row,i)=>{
      const filled=done(row), seen=touched(row);
      if(filled)complete++;
      if(seen)started++;
      const title=(i+1)+' · '+row.code+' · '+(filled?'完成':seen?'待补':'未填');
      if(dropdown.options[i].text!==title)dropdown.options[i].text=title;
    });
    el('progress').textContent='完成 '+complete+'/'+items.length+' · 已作答 '+started+' · 待补 '+(started-complete);
    el('bar').max=items.length;el('bar').value=complete;
    el('state').textContent=done(item)?'已完成':touched(item)?'待补':'未作答';
    el('state').dataset.partial=String(!done(item)&&touched(item));
    const a=values(item),missing=a.slice(0,8).filter(s=>!s.trim()).length;
    const note=a[1]==='是'||a.includes('不清')||a[5]==='矛盾';
    el('check').textContent=missing?'还需填写 '+missing+' 项':note&&!a[8].trim()?'请在备注写下判断依据。':'本条已填齐。';
    el('check').className=!missing&&note&&!a[8].trim()?'warn':'';
    const msg=el('receipt');
    el('submit').disabled=busy || training() || complete!==data.length;
    el('submit').textContent=busy?'正在上传…':receipt?'重新提交':'完成并上传';
    msg.className='';
    if(training())msg.textContent='练习不上传';
    else if(busy) msg.textContent='请等待回执再关闭。';
    else if(complete<data.length)msg.textContent='还剩 '+(data.length-complete)+' 条 · 尚未上传';
    else if(receipt){
      msg.textContent='128 条已上传 · 回执 '+receipt.id.slice(0,12)+' · '+new Date(receipt.saved).toLocaleString('zh-CN',{hour12:false});
      msg.className='ok';
    }else{
      msg.textContent=pending||'已填齐，请点击「完成并上传」。';
      msg.className=pending?'warn':'';
    }
  }
  function missing(){
    const all=list();
    for(let step=0;step<all.length;step++){
      const index=(position()+step)%all.length;
      if(done(all[index]))continue;
      display(index);
      const i=values(current()).slice(0,8).findIndex(s=>!s.trim());
      if(i!==-1){
        const focus=el('f'+i);focus.parentElement.classList.add('mark');
        focus.focus({preventScroll:true});focus.scrollIntoView({block:'center'});
      }
      return;
    }
    if(training())el('practiceFinish').focus();else el('submit').focus();
    el('receipt').scrollIntoView({block:'center'});
  }
  function reference(){
    if(!training())return;
    const box=el('solution'),item=current();
    box.hidden=!box.hidden;
    el('reference').setAttribute('aria-expanded',String(!box.hidden));
    el('reference').textContent=box.hidden?'练习对照':'收起练习对照';
    if(box.hidden)return;
    const rows=labels.map((label,i)=>{
      const row=node('div','');row.className='comparison';
      row.append(node('span',label),node('b',item.answer[i]||'留空'));return row;
    });
    box.replaceChildren(node('h3','练习参考 · '+item.code),...rows,node('p',item.why));
    box.scrollIntoView({block:'nearest'});
  }
  function download(filename,content,type) {
    const url=URL.createObjectURL(new Blob([content],{type}));
    const link=document.createElement('a');
    link.download='coding128-'+role+'-'+filename;
    link.href=url;
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function backup() {
    const saved=JSON.stringify({...state,saved:new Date().toISOString()});
    let local=false;
    try{
      const prev=localStorage.getItem(backupKey);
      if(!prev || JSON.parse(prev).key===key && confirm('同时更新本机备份？取消后仍会下载 JSON 文件。')){
        localStorage.setItem(backupKey,saved); local=true;
      }
    }catch{}
    download('backup-'+Date.now()+'.json',saved,'application/json');
    notice((local?'本机备份已更新。':'')+'请保管下载的 JSON 文件，换设备时可从原专属链接恢复。',true);
  }
  function csv(){
    const quote=value=>{
      const safe=/^\s*[=+@-]/.test(value)?"'"+value:value;
      return '"'+safe.replaceAll('"','""')+'"';
    };
    const rows=[['编号',...labels],...data.map(item=>[item.code,...(state.answers[item.code]||blank())])];
    download('results.csv','\uFEFF'+rows.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n','text/csv;charset=utf-8');
  }
  function restore(input){
    try{
      const parsed=checked(input);
      const n=data.filter(item=>validEntry(parsed.answers[item.code],item.open)).length;
      if(!confirm('恢复这份备份（已完成 '+n+'/128）？将替换当前正式和练习进度。'))return;
      const changed=JSON.stringify(state.answers)!==JSON.stringify(parsed.answers);
      state=parsed;
      if(changed){receipt=null;try{localStorage.removeItem(receiptKey)}catch{}}
      pending='';persist(true);open(state.mode);
      notice('已恢复进度。',true);
    }catch{notice('备份无效或不属于这个入口，当前进度未改变。');window.scrollTo(0,0);}
    finally{el('recovery').close();}
  }
  el('manage').onclick=()=>{
    let local=null;
    try{local=localStorage.getItem(backupKey);if(local)checked(local)}catch{local=null}
    el('localInfo').textContent=local?'上次本机备份 · '+new Date(JSON.parse(local).saved).toLocaleString('zh-CN'):'此浏览器还没有本机备份。';
    el('localRestore').disabled=!local;
    el('localRestore').onclick=()=>restore(local);
    el('recovery').showModal();
  };
  el('cancel').onclick=()=>el('recovery').close();
  el('restore').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file)return;
    try{if(file.size>8000000)throw Error();restore(await file.text())}catch{restore('')}
  };
  async function submit(){
    if(busy||training()||!data.every(done)||!confirm('确认提交 128 条正式编码和备注？练习与备份不上传。请等待回执。'))return;
    const body=form();busy=true;pending='';refresh();
    const signal=new AbortController();
    const timer=setTimeout(()=>signal.abort(),30000);
    try{
      const req=await fetch(endpoint+'/submit/'+role,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',
        body,signal:signal.signal,headers:{'Content-Type':'application/json','Authorization':'Bearer '+token}});
      if(!req.ok)throw Error('server');
      const result=await req.json();
      if(result.reviewer!==role||result.id!==await digest(body)||result.count!==128||!Number.isFinite(Date.parse(result.saved)))throw Error('receipt');
      if(body!==form()){pending='上一版已上传，当前内容有变化，请再次提交。';return;}
      receipt=result;
      try{if(localStorage.getItem(key)===lastSaved)localStorage.setItem(receiptKey,JSON.stringify(receipt));}catch{}
    }catch{pending='未收到上传回执，请重试或导出备份。';}
    finally{clearTimeout(timer);busy=false;refresh();}
  }
  el('showGuide').onclick=showGuide;
  el('back').onclick=()=>open(state.mode);
  el('toPractice').onclick=()=>open('practice');
  el('toFormal').onclick=el('practiceFinish').onclick=()=>open('formal');
  el('prev').onclick=()=>display(position()-1);
  el('next').onclick=()=>position()===list().length-1?missing():display(position()+1);
  el('jump').onchange=e=>display(Number(e.target.value));
  el('missing').onclick=missing;
  el('reference').onclick=reference;
  el('backup').onclick=backup;el('csv').onclick=csv;el('submit').onclick=submit;
  if(resumed){
    open(state.mode);
    (async()=>{
      try{
        const old=JSON.parse(localStorage.getItem(receiptKey)),body=form();
        if(old?.reviewer===role && old.count===128 && old.id===await digest(body)&&body===form()){
          receipt=old;refresh();
        }
      }catch{}
    })();
  }else showGuide();
}
