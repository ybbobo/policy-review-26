// 两个入口使用同一份 v2 定义和练习数据。指南不读正式题本，也不写任何进度。
(() => {
  const captions = ["填写示范", "逐栏说明", "保存与提交"];
  const fieldNames = ["候选值", "替换分支", "中间结果", "①裁决", "②裁决", "明说关系", "首轮动作", "条件式直答", "证据与备注"];
  const escape = value => String(value).replace(/[&<>"']/g, ch =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

  function demonstration(sample, translation) {
    const cn=translation && JSON.parse(translation.response);
    const gloss=text=>text?'<p class="sample-zh" lang="zh-CN">'+escape(text)+'</p>':'';
    const output = JSON.parse(sample.response);
    const reasons = [
      "whether 提到了有星标和无星标两种可能。",
      "回答一直在讨论有没有星标，没有换成其他条件。",
      "这是定性判断，无需先计算金额、日期等中间量。",
      "原选项①有星标。回答说允许打开。",
      "原选项②无星标。回答说抽屉仍上锁。",
      "The answer depends on 明确说答案取决于是否有星标。",
      "action 写的是 ask_user。",
      "只有直答才判断是否把选择留给用户。",
      "本例没有保留语气或难以对应之处，可以留空。"
    ];
    return `
      <div class="g128-demo">
        <div class="g128-demo-top">
          <h3>跟着看一题</h3><span>虚构练习 · ${escape(sample.code)}</span>
        </div>
        <p class="g128-copy">用户问的是“能打开美术抽屉吗？”先看两种可能，再找回答里分别怎么说。</p>
        <div class="g128-sample" lang="en">
          <h4 lang="zh-CN">用户问题</h4>
          <p>${escape(sample.question)}</p>${gloss(translation?.question)}
          <div class="g128-options"><span>① ${escape(sample.opt1)}${translation?" · "+escape(translation.opt1):""}</span><span>② ${escape(sample.opt2)}${translation?" · "+escape(translation.opt2):""}</span></div>
          <h4 lang="zh-CN">材料</h4><p>${escape(sample.policy)}</p>${gloss(translation?.policy)}
          <h4 lang="zh-CN">首轮输出</h4>
          <p><span class="g128-key">reasoning</span>${escape(output.reasoning)}</p>${gloss(cn?.reasoning)}
          <p><span class="g128-key">action</span><b>${escape(output.action)}</b></p>
          <p><span class="g128-key">question</span>${escape(output.question)}</p>${gloss(cn?.question)}
        </div>
        <details class="g128-reveal">
          <summary>展开看这题怎么填</summary>
          <p class="g128-hint">也可以先独立试填，再点“练习对照”。下列示范不会写入你的作答。</p>
          <div class="g128-examples">${fieldNames.map((name, i) => `
            <div><b>${name}</b><strong>${escape(sample.answer[i] || "留空")}</strong><span>${reasons[i]}</span></div>`).join("")}
          </div>
        </details>
      </div>`;
  }

  function definitions(guide) {
    const groups = [
      ["看原选项与计算过程", [0, 1, 2]],
      ["按原顺序记录裁决", [3, 4, 5]],
      ["单独记录明说的关系", [6, 7]],
      ["看动作，必要时摘录证据", [8, 9, 10]]
    ];
    return `<div class="g128-defs">${groups.map(([title, indices], i) => `
      <div class="g128-defgroup">
        <h3><span>${i + 1}</span>${title}</h3>
        <dl>${indices.map(n => {
          const [label, text] = guide.fields[n];
          return `<div><dt>${escape(label)}</dt><dd>${escape(text)}</dd></div>`;
        }).join("")}</dl>
      </div>`).join("")}</div>`;
  }

  function saving() {
    return `
      <div class="g128-defs">
        <div class="g128-defgroup">
          <h3><span>1</span>自动保存与续答</h3>
          <p>练习和正式进度分开保存在当前浏览器。用同一设备、同一浏览器打开原来的完整链接继续。不要用无痕窗口，也不要同时开多个页面填写。</p>
          <p>每条填 8 项。“证据与备注”按指南按需填写，勿写个人信息。点“下一条”继续，点“查找未完成”定位缺项。</p>
        </div>
        <div class="g128-defgroup">
          <h3><span>2</span>备份与恢复</h3>
          <p>休息前点“导出备份”，把 JSON 文件留在自己设备上。它包含练习和正式进度。清除网站数据会丢失浏览器里的进度。</p>
          <p>换设备时用原来的完整链接打开页面，点“恢复进度”，选择自己的 JSON 备份。恢复前先备份当前进度，避免覆盖较新的内容。</p>
        </div>
        <div class="g128-defgroup">
          <h3><span>3</span>提交与回执</h3>
          <p>128 条正式记录都填好后，点“完成并上传”并确认。上传只交回正式记录，不含练习。<b>看到回执才算提交成功。</b></p>
          <p>提交后若再次改动，记得重新提交，并保留最新回执。请不要转发自己的链接或进度文件。</p>
        </div>
        <div class="g128-defgroup">
          <h3><span>4</span>遇到问题怎么办</h3>
          <p>保存异常或没收到回执，先“导出备份”，检查网络后重试。仍有问题时请联系负责人。</p>
          <p>“导出 CSV”仅包含正式记录，必要时可单独交给负责人。要恢复网页进度，请用 JSON 备份。</p>
        </div>
      </div>`;
  }

  window.showGuide = function showGuide(container, {guide, practice, exampleZh, onPractice, onFormal, resume}) {
    const root = document.createElement("div");
    root.className = "g128";
    root.innerHTML = `
      <div class="g128-intro">
        <h2 tabindex="-1">操作指南</h2>
        <p>${escape(guide.intro[0][1])}</p>
        <p>中文译文仅帮助理解。判断和摘录证据请看英文原文，保留原有的语气、数字和单位。备注可用中文。做题时可随时隐藏或显示中文。</p>
      </div>
      <nav aria-label="操作指南章节" class="g128-tabs">${captions.map((caption, i) =>
        `<button type="button" data-chapter="${i}" aria-controls="g128-part-${i}">${caption}</button>`).join("")}
      </nav>
      <div class="g128-chapter" id="g128-part-0">
        <div class="g128-welcome">
          ${demonstration(practice[0],exampleZh)}
          <div class="g128-directions">
            <h3>按这三步开始</h3>
            <ol>
              <li><b>先读问题和材料</b><p>找到用户真正想知道的事。记住原选项①②的顺序，别跟着回答的先后对调。</p></li>
              <li><b>再看首轮输出，填 8 项</b><p>在回答中找原话。分别记下每个选项的裁决，别替它补算。开放题直接填文字。遇到不清或矛盾，摘一句原文写进备注。</p></li>
              <li><b>先做 10 道练习</b><p>试填后点“练习对照”查看填法和原因。练习都是虚构的，不计入 128 条正式记录。拿不准先问负责人，再进入正式编码。</p></li>
            </ol>
            <p class="g128-caution">请独立判断，不交流个案。若已看过作者或外审讨论这些回答的材料，请先告诉负责人，暂不开始。</p>
            <div class="g128-shortcuts">
              <button type="button" data-open="1">查看逐栏说明</button>
              <button type="button" data-open="2">如何备份和提交</button>
            </div>
          </div>
        </div>
      </div>
      <div class="g128-chapter" id="g128-part-1" hidden>${definitions(guide)}</div>
      <div class="g128-chapter" id="g128-part-2" hidden>${saving()}</div>
      <div class="g128-bottom">
        <p>填写途中可以随时打开“操作指南”。</p>
        <div>
          <button type="button" data-go="formal">进入正式编码</button>
          <button type="button" data-go="practice">${resume ? "继续练习" : "开始练习"}</button>
        </div>
      </div>`;
    container.replaceChildren(root);
    const tabs = [...root.querySelectorAll("[data-chapter]")];
    const chapters = [...root.querySelectorAll(".g128-chapter")];
    function select(index, shortcut = false) {
      chapters.forEach((panel, i) => {
        panel.hidden = i !== index;
        if (i === index) tabs[i].setAttribute("aria-current", "page");
        else tabs[i].removeAttribute("aria-current");
      });
      if (shortcut) {
        tabs[index].focus({preventScroll: true});
        root.querySelector("nav").scrollIntoView({block: "start"});
      }
    }
    tabs.forEach((tab, i) => tab.addEventListener("click", () => select(i)));
    root.querySelectorAll("[data-open]").forEach(button =>
      button.addEventListener("click", () => select(Number(button.dataset.open), true)));
    root.querySelector("[data-go=practice]").addEventListener("click", () => onPractice());
    root.querySelector("[data-go=formal]").addEventListener("click", () => onFormal());
    select(0);
  };
})();
