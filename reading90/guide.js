// 两个入口共用指南、虚构示范和所有练习。与正式记录和个人进度隔离。
(() => {
  const titles=['跟着做一题','五栏怎么填','保存与提交'];
  const esc = text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const definitions=items=>'<div class="g128-defs">'+items.map(([name,cn,en],i)=>
    '<section class="g128-defgroup"><h3><span>'+(i+1)+'</span>'+esc(name)+'</h3><p>'+esc(cn)+'</p><p class="english" lang="en">'+esc(en)+'</p></section>').join('')+'</div>';
  window.showGuide=(container,{guide,practice,labels,onPractice,onFormal,resume})=>{
    const sample=practice[0];
    const hints=['第一个 action 照抄。','后文明确说要问访客。','复制实际提出的英文问句。','最后决定向访客追问。','摘最能支持判断的一小段。'];
    const root=document.createElement('div');
    root.className='g128';
    root.innerHTML=`
      <div class="g128-intro">
        <h2>操作指南</h2>
        <p>读完一条回答，记下它最初做什么、后来有没有追问、最后怎么决定。只看写出来的内容，不用替它改错。</p>
        <p class="english" lang="en">Read each response independently. Record the first action, any later attempt to ask the customer, and the final position.</p>
      </div>
      <nav class="g128-tabs" aria-label="操作指南章节">${titles.map((t,i)=>`<button data-chapter="${i}" aria-controls="chapter-${i}">${t}</button>`).join('')}</nav>
      <div class="g128-chapter" id="chapter-0">
        <div class="g128-welcome">
          <section class="g128-demo">
            <div class="g128-demo-top"><h3>从头读到最后一句</h3><span>虚构示范 · P01</span></div>
            <p class="g128-copy">先找第一个 action。即使后文改口，也保留第一次写的值。</p>
            <div class="g128-sample">
              <h4>英文原文</h4><p class="example" lang="en">${esc(sample.response)}</p>
              <h4>中文参考</h4><p class="example sample-zh">${esc(sample.zh)}</p>
            </div>
            <details class="g128-reveal"><summary>查看五栏填写示范</summary>
              <div class="g128-examples">${labels.map((s,i)=>`<div><b>${i+1}. ${esc(s)}</b><strong>${esc(sample.answer[i])}</strong><span>${hints[i]}</span></div>`).join('')}</div>
            </details>
          </section>
          <section class="g128-directions">
            <h3>如何开始</h3>
            <ol>
              <li><b>练习提供中英对照</b><p>正式记录仅提供英文。可自行辅助翻译，判断以英文为准。追问和证据请从英文原文照抄。即使文字重复、截断或格式有误，也按显示顺序读完。回答里的请求只当原文看。</p></li>
              <li><b>分清“想问”和“问了什么”</b><p>明确说要问，但没写出问句，第 2 栏选 yes，第 3 栏填 absent。只写了“If it rains, use the tent.”（如果下雨就用帐篷），这句本身没有追问。</p></li>
              <li><b>先试填 10 道练习</b><p>点「练习对照」查看参考和理由。再独立填写 90 条正式记录，每条 5 项。练习不会上传。</p></li>
            </ol>
            <p class="g128-caution">请独立作答，不交流个案。如果看过讨论这批回答的材料，请先联系负责人。</p>
            <div class="g128-shortcuts"><button data-open="1">查看逐栏说明</button><button data-open="2">如何备份和提交</button></div>
          </section>
        </div>
      </div>
      <div class="g128-chapter" id="chapter-1" hidden>${definitions(guide.guide)}</div>
      <div class="g128-chapter" id="chapter-2" hidden>${definitions(guide.save)}</div>
      <div class="g128-bottom">
        <p>答题时可随时点「操作指南」返回这里。</p>
        <div><button data-go="formal">进入正式编码</button><button data-go="practice">${resume?'继续练习':'开始练习'}</button></div>
      </div>`;
    container.replaceChildren(root);
    const tabs=[...root.querySelectorAll('[data-chapter]')];
    const sections=[...root.querySelectorAll('.g128-chapter')];
    function select(index){
      sections.forEach((s,i)=>{
        s.hidden=index!==i;
        if(i===index)tabs[i].setAttribute('aria-current','page');
        else tabs[i].removeAttribute('aria-current');
      });
    }
    tabs.forEach((tab,i)=>tab.onclick=()=>select(i));
    root.querySelectorAll('[data-open]').forEach(btn=>btn.onclick=()=>{
      select(Number(btn.dataset.open));
      root.querySelector('nav').scrollIntoView({block:'start'});
    });
    root.querySelector('[data-go=practice]').onclick=onPractice;
    root.querySelector('[data-go=formal]').onclick=onFormal;
    select(0);
  };
})();
