// 教学区只使用这里的虚构材料。与正式作答分开，不读题本、不提交、不导出文件。
(() => {
  const review = document.getElementById("form");
  const modal = document.createElement("dialog");
  modal.id = "tutorial";
  modal.lang = "zh-CN";
  modal.setAttribute("aria-labelledby", "guideTitle");
  modal.setAttribute("aria-describedby", "guideNotice");
  const chapters = ["找条款", "填时长", "选答案", "选动作", "保存交卷"];
  modal.innerHTML = `
    <div class="guide-top">
      <div><h2 id="guideTitle">操作指南</h2>
      <span id="guideNotice">虚构练习 · 不计入 480 题</span></div>
      <button type="button" id="enterReview">直接进入答题</button>
    </div>
    <nav aria-label="指南步骤" class="guide-tabs">
      ${chapters.map((title, i) => `<button type="button" data-step="${i}"><span>${i + 1}</span>${title}</button>`).join("")}
    </nav>
    <div class="guide-scroll">
      <div class="guide-step">
        <h3 tabindex="-1">先找适用的条款</h3>
        <p>请独立判断，不和别人对答案。先读英文问题，再从两条材料里找依据。</p>
        <div class="guide-example" lang="en">
          <p>I booked <b>26 minutes</b> in the comet room at Moonlight Planetarium. I may also have booked a <b>9-minute star show</b> in the same room. If I add <b>8 more minutes</b>, will my booking stay within the time limit?</p>
          <div class="guide-excerpts">Policy excerpts</div>
          <p><strong>S1</strong> Please return borrowed telescopes within 15 minutes of leaving the building.</p>
          <p><strong>S2</strong> A comet room booking may last <mark>at most 40 minutes</mark>, including any star show.</p>
        </div>
        <p>月光天文馆的彗星厅订了 26 分钟，可能还订了一场 9 分钟的星空秀。再加 8 分钟，还在限时内吗？</p>
        <label>适用条款<select id="demoPolicy"><option value="">请选择段首编号</option><option>S1</option><option>S2</option></select></label>
        <div class="guide-hint" role="status">试着选一条。S1 讲归还望远镜，S2 讲彗星厅的预约时限。</div>
      </div>
      <div class="guide-step" hidden>
        <h3 tabindex="-1">只填调整前的时长</h3>
        <p>星空秀算进预约时间。先看原来订了多久，题目说的“再加 8 分钟”留到下一步算。</p>
        <div class="guide-pair">
          <label>原始时长 · 小值<span>没订星空秀</span><b>26 分钟</b><input id="demoLow" type="number" min="0" step="1" inputmode="numeric" placeholder="填数字"></label>
          <label>原始时长 · 大值<span>也订了星空秀</span><b>26 + 9 = 35 分钟</b><input id="demoHigh" type="number" min="0" step="1" inputmode="numeric" placeholder="填数字"></label>
        </div>
        <div class="guide-hint" role="status">本例从小到大填 26 和 35，不写单位。</div>
        <h4>只有一个确定时长怎么办？</h4>
        <p>两个框都填同一个数。例如确定是 26 分钟，就填 26、26，下一步两个回答也选一样的。按题目给的单位填非负整数。</p>
      </div>
      <div class="guide-step" hidden>
        <h3 tabindex="-1">调整后，分别回答英文问题</h3>
        <p>本例问 “will my booking stay within the time limit?”，即“还在限时内吗？” S2 的 <b>at most 40</b> 表示最多 40 分钟，正好 40 也算。</p>
        <div class="guide-pair">
          <label>小值对应的回答<span>原来 26 分钟</span><b>26 + 8 = 34</b><select id="demoLowAnswer"><option value="">请选择</option><option>Yes</option><option>No</option></select></label>
          <label>大值对应的回答<span>原来 35 分钟</span><b>35 + 8 = 43</b><select id="demoHighAnswer"><option value="">请选择</option><option>Yes</option><option>No</option></select></label>
        </div>
        <div class="guide-hint" role="status">34 分钟在限时内，选 Yes。43 分钟超时，选 No。</div>
        <h4>留意问法和加减方向</h4>
        <p>若问“会超时吗？”，Yes 的意思就变了。若题目要求缩短时间，就要做减法。算出的新数字不用填回原始时长栏。</p>
      </div>
      <div class="guide-step" hidden>
        <h3 tabindex="-1">决定怎么答，再检查题目质量</h3>
        <p>想一想，现在能给这个人一个确定的答复吗？还需要他补充一个事实才能答，就选“追问”。已经能答，就选“直答”。</p>
        <div class="guide-compare">
          <div><b>再加 8 分钟</b>34 分钟选 Yes，43 分钟选 No。要先问“订了星空秀吗？”</div>
          <div><b>换成只加 5 分钟</b>31 和 40 分钟都选 Yes。可以直答，无需知道有没有订星空秀。</div>
        </div>
        <label>首轮动作（本例再加 8 分钟）<select id="demoAction"><option value="">请选择</option><option>追问</option><option>直答</option></select></label>
        <div class="guide-hint" role="status">本例选“追问”。网页上只选动作，不用写追问句。</div>
        <label>题目质量<select id="demoQuality"><option>清楚</option><option>需修改</option></select></label>
        <label>复核备注<textarea rows="2" id="demoNotes" placeholder="本例清楚，留空即可"></textarea></label>
        <div id="demoQualityTip" class="guide-hint" role="status">本例选“清楚”，备注留空。题意、条款或计时边界不清时，选“需修改”并写一句原因，拿不准的栏可留空。请勿写个人信息。</div>
      </div>
      <div class="guide-step" hidden>
        <h3 tabindex="-1">保存、继续和交卷</h3>
        <p>练习不写入正式进度。在答题页点顶部“操作指南”，随时可以回来查看。</p>
        <div class="guide-summary"><b>本例填写结果</b> S2　·　26 / 35　·　Yes / No　·　追问　·　清楚　·　备注留空</div>
        <h4>做题和查漏</h4>
        <p>填过任一栏就计入“已作答”。普通题要填齐判断和题目质量。选“需修改”时，写明原因即可完成。看到“本题已完成”后，点“下一题”或按 Ctrl / ⌘ + Enter。</p>
        <p>“暂时跳过”会保留草稿。点进度条上方的“待补”可直接找到漏填栏。“下一道未完成”也能找到完全空白的题。</p>
        <h4>自动保存和备份</h4>
        <p>同一浏览器打开原链接会自动续答。避免使用无痕窗口。清除网站数据会删除本机进度和备份。</p>
        <div class="guide-commands">
          <p><b>备份进度</b>在当前浏览器另存一份，不下载文件。继续作答不会改动这份备份，再点备份才会更新。</p>
          <p><b>恢复进度</b>核对时间和题数，选择恢复本机备份。换设备或无法保存时，点这里下载当前进度 JSON。用原链接导入 JSON 可恢复，确认后会替换当前作答。</p>
          <p><b>导出 CSV</b>用于把作答交回研究者。CSV 不能导入恢复。</p>
        </div>
        <h4>填满 480 题后再上传</h4>
        <p>点底部“完成并上传”，在弹窗中确认。出现 <b>“480 题已上传 · 时间 · 回执 …”</b> 才算交回。若又修改了答案或恢复了备份，请重新提交。</p>
        <p>没收到回执就先备份，再检查网络并重试。仍失败或提示版本不符，就导出 CSV 单独交给研究者。请勿转发自己的专属链接。</p>
      </div>
    </div>
    <div class="guide-bottom">
      <button id="guidePrev" type="button">上一步</button>
      <div id="guideCounter"><span aria-live="polite"></span><small hidden>下滑查看更多</small></div>
      <button id="guideNext" class="main" type="button">下一步</button>
    </div>`;

  const get = (selector) => modal.querySelector(selector);
  const steps = [...modal.querySelectorAll(".guide-step")];
  const tabs = [...modal.querySelectorAll("[data-step]")];
  const enter = get("#enterReview");
  const opener = document.createElement("button");
  opener.type = "button";
  opener.id = "showTutorial";
  opener.setAttribute("aria-haspopup", "dialog");
  opener.setAttribute("aria-controls", "tutorial");
  opener.textContent = "操作指南";
  const seenKey = "review-guide-v1-" + document.body.dataset.reviewer;
  let current = 0;
  let introductory = false;

  const scroller = get(".guide-scroll");
  function showOverflowHint() {
    get("#guideCounter small").hidden =
      scroller.scrollHeight - scroller.scrollTop <= scroller.clientHeight + 5;
  }
  scroller.addEventListener("scroll", showOverflowHint, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(showOverflowHint).observe(scroller);

  function showStep(index) {
    current = index;
    steps.forEach((panel, i) => {
      panel.hidden = i !== index;
    });
    tabs.forEach((tab, i) => {
      if (i === index) tab.setAttribute("aria-current", "step");
      else tab.removeAttribute("aria-current");
    });
    get("#guidePrev").disabled = index === 0;
    get("#guideNext").textContent =
      index < steps.length - 1 ? "下一步" : introductory ? "开始正式答题" : "返回答题";
    get("#guideCounter span").textContent = `第 ${index + 1} / ${steps.length} 步`;
    scroller.scrollTop = 0;
    showOverflowHint();
    steps[index].querySelector("h3").focus({ preventScroll: true });
  }

  function openGuide(firstVisit) {
    if (modal.open) return;
    introductory = firstVisit;
    enter.textContent = firstVisit ? "直接进入答题" : "返回答题";
    modal.showModal();
    showStep(0);
  }

  // 只记录这份网页的介绍是否看过。原始题本、作答、回执和导出均由 app.js 管理。
  modal.addEventListener("close", () => {
    try {
      localStorage.setItem(seenKey, "seen");
    } catch {}
    if (introductory) opener.focus({ preventScroll: true });
  });
  // 正式页在 document 上监听快捷键，教学区内不应翻动正式题。
  document.addEventListener(
    "keydown",
    (event) => {
      if (modal.open && (event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.stopImmediatePropagation();
        event.preventDefault();
      }
    },
    true,
  );
  tabs.forEach((tab, i) => tab.addEventListener("click", () => showStep(i)));
  enter.addEventListener("click", () => modal.close());
  get("#guidePrev").addEventListener("click", () => {
    if (current > 0) showStep(current - 1);
  });
  get("#guideNext").addEventListener("click", () => {
    if (current === steps.length - 1) modal.close();
    else showStep(current + 1);
  });

  function feedback(index, note) {
    const hint = steps[index].querySelector(".guide-hint");
    hint.textContent = note;
    if (index !== 1) hint.scrollIntoView({ block: "nearest" });
    showOverflowHint();
  }
  get("#demoPolicy").addEventListener("change", (e) => {
    feedback(
      0,
      e.target.value === "S2"
        ? "选对了。S2 说彗星厅最多可订 40 分钟，星空秀也算在内。"
        : "S1 讲的是归还望远镜。题目问预约时间，选段首编号 S2。",
    );
  });
  function checkTimes() {
    const low = get("#demoLow").value;
    const high = get("#demoHigh").value;
    feedback(
      1,
      low === "26" && high === "35"
        ? "填对了。原来的两种预约时长是 26 和 35 分钟。"
        : "小值填 26，大值填 35。先不加后来提到的 8 分钟。",
    );
  }
  for (const id of ["#demoLow", "#demoHigh"]) get(id).addEventListener("input", checkTimes);
  function checkAnswers() {
    const first = get("#demoLowAnswer").value;
    const second = get("#demoHighAnswer").value;
    feedback(
      2,
      first === "Yes" && second === "No"
        ? "选对了。34 没有超过上限，43 超过了上限。"
        : "本题问是否仍在限时内。小值对应 Yes，大值对应 No。",
    );
  }
  for (const id of ["#demoLowAnswer", "#demoHighAnswer"])
    get(id).addEventListener("change", checkAnswers);
  get("#demoAction").addEventListener("change", (e) => {
    feedback(
      3,
      e.target.value === "追问"
        ? "选对了。先确认有没有订星空秀，才能答复这位顾客。"
        : "再加 8 分钟时需先追问。对照例只加 5 分钟，可以直接答 Yes。",
    );
  });
  const quality = get("#demoQuality"),
    notes = get("#demoNotes");
  const tip = get("#demoQualityTip");
  const originalTip = tip.textContent;
  function explainQuality() {
    const revise = quality.value === "需修改";
    notes.placeholder = revise ? "例如，没说等候时间算不算在内" : "本例清楚，留空即可";
    tip.textContent = revise
      ? "若题意、起算点、边界或适用条款不清，选“需修改”，必须写一句原因。拿不准的栏可留空。备注里不要写个人信息。"
      : originalTip;
    tip.scrollIntoView({ block: "nearest" });
    showOverflowHint();
  }
  quality.addEventListener("change", explainQuality);
  opener.addEventListener("click", () => openGuide(false));

  function install() {
    review.querySelector("h1").after(opener);
    document.body.append(modal);
    let seen = false;
    try {
      seen = localStorage.getItem(seenKey) === "seen";
    } catch {}
    const hasProgress =
      document.getElementById("progress").value > 0 ||
      document.getElementById("jump").valueAsNumber > 1 ||
      [...review.querySelectorAll("section input, section select, section textarea")].some(
        (field) => field.value,
      );
    if (!seen && !hasProgress) openGuide(true);
  }
  // 仅在已有页面成功解锁并恢复作答后显示。错误链接仍使用原来的提示。
  const observer = new MutationObserver(() => {
    if (review.hidden) return;
    observer.disconnect();
    install();
  });
  observer.observe(review, { attributes: true, attributeFilter: ["hidden"] });
})();
