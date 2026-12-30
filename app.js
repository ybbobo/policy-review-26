const endpoint = "https://review-inbox-6s1lp.aster-sync-probe.workers.dev";
const el = (id) => document.getElementById(id);
const role = document.body.dataset.reviewer;

async function openBook() {
  const secret = location.hash.slice(1);
  if (!/^[0-9a-f]{64}$/.test(secret)) throw Error("请打开标注员专属链接，保留 # 和后面的全部字符。");
  const response = await fetch("./book.bin");
  if (!response.ok) throw Error("题本暂时无法下载，请检查网络后刷新。");
  const buffer = await response.arrayBuffer();
  const rawKey = Uint8Array.from(secret.match(/../g), (hex) => parseInt(hex, 16));
  const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, ["decrypt"]);
  const bytes = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: buffer.slice(0, 12) },
    key,
    buffer.slice(12),
  );
  return JSON.parse(new TextDecoder().decode(bytes));
}

openBook()
  .then((book) => {
    start(book);
    el("loading").hidden = true;
    el("form").hidden = false;
  })
  .catch((error) => {
    el("loading").textContent =
      error.name === "OperationError"
        ? "专属链接与题本不符，请重新打开收到的完整链接。"
        : error.name === "Error"
          ? error.message
          : "题本加载失败，请用系统浏览器重新打开完整链接。";
  });

function start({ data, key, token }) {
  const fields = Object.keys(data[0]).slice(4);
  // 保留离线版的 key、进度文件、判定规则和导出格式。只在主动提交时上传。
  let uploading = false;
  const receiptKey = key + "-receipt";
  const submit = el("submit");
  const message = el("receipt");

  function updateSubmit(finished, pending) {
    submit.disabled = uploading || finished !== data.length;
    if (!uploading && finished !== data.length) {
      message.textContent = (data.length - finished - pending) + " 题未作答" +
        (pending ? " · " + pending + " 题待补" : "") + " · 尚未上传";
    }
  }

  function changed() {
    message.textContent = "当前版本尚未上传。";
    try {
      localStorage.removeItem(receiptKey);
    } catch {}
  }

  function receiptText(receipt) {
    const when = new Date(receipt.saved).toLocaleString("zh-CN", { hour12: false });
    return receipt.count + " 题已上传 · " + when + " · 回执 " + receipt.id.slice(0, 12);
  }

  function restoreReceipt() {
    if (count() !== data.length) return;
    message.textContent = "已全部填写，请点击「完成并上传」。";
    try {
      const receipt = JSON.parse(localStorage.getItem(receiptKey));
      if (receipt) message.textContent = receiptText(receipt);
    } catch {}
  }

  submit.onclick = async () => {
    if (uploading || count() !== data.length) return;
    if (!confirm("确认上传全部 " + data.length + " 题的判断和备注？本机仍会保留进度。")) return;
    const content = JSON.stringify({ key, answers });
    uploading = true;
    submit.disabled = true;
    submit.textContent = "正在上传…";
    message.textContent = "请等待回执后再关闭网页。";
    const control = new AbortController();
    const timeout = setTimeout(() => control.abort(), 30000);
    try {
      const response = await fetch(endpoint + "/submit/" + role, {
        method: "POST",
        body: content,
        signal: control.signal,
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      });
      if (response.status === 422) {
        message.textContent = "题本版本或作答字段不匹配，请先导出 CSV 并联系研究者。";
        return;
      }
      if (!response.ok) throw Error();
      const receipt = await response.json();
      if (receipt.reviewer !== Number(role) || receipt.count !== data.length || !receipt.id)
        throw Error();
      if (content !== JSON.stringify({ key, answers })) {
        message.textContent = "上一版已上传。填写内容已变化，请再次提交。";
        return;
      }
      message.textContent = receiptText(receipt);
      try {
        if (localStorage.getItem(key) === snapshot()) {
          localStorage.setItem(receiptKey, JSON.stringify(receipt));
        }
      } catch {}
    } catch {
      message.textContent = "未收到上传回执。请重试，或导出 CSV 单独交给研究者。";
    } finally {
      clearTimeout(timeout);
      uploading = false;
      submit.textContent = "完成并上传";
      count();
    }
  };

  let position = 0,
    answers = {};
  function setup(id, arr) {
    const field = el(id);
    field.replaceChildren(new Option("请选择", ""));
    for (const [v, t] of arr) field.add(new Option(t, v));
  }
  for (const id of ["lower_answer", "upper_answer"])
    setup(id, [
      ["yes", "Yes"],
      ["no", "No"],
    ]);
  setup("action", [
    ["ask", "追问"],
    ["answer", "直答"],
  ]);
  setup("quality", [
    ["ok", "清楚"],
    ["revise", "需修改"],
  ]);
  // 同时兼容仍缓存旧版 HTML 的浏览器。控件和事件随同一个脚本更新。
  el("file").parentElement.remove();
  el("backup").insertAdjacentHTML("afterend",
    '<button id="manage" aria-haspopup="dialog" aria-controls="backupDialog">恢复进度</button>');
  el("form").insertAdjacentHTML("beforeend", `
    <dialog id="backupDialog" aria-labelledby="backupTitle">
      <div class="row">
        <h2 id="backupTitle">恢复进度</h2>
        <button id="closeBackup" autofocus>关闭</button>
      </div>
      <h3>上次本机备份</h3>
      <p id="backupInfo" role="status"></p>
      <button id="restoreBackup" class="main" disabled>恢复此备份</button>
      <h3>换设备或浏览器</h3>
      <p>下载当前进度，到新设备用原链接打开后导入。清除网站数据会同时删除自动保存和本机备份。</p>
      <div class="row">
        <button id="downloadProgress">下载当前进度 JSON</button>
        <button id="importProgress">导入 JSON</button>
        <input type="file" accept=".json" id="file" hidden />
      </div>
    </dialog>
  `);
  el("status").parentElement.id = "progressInfo";
  el("status").insertAdjacentHTML("afterend", '<button id="repair" hidden></button>');
  el("next").insertAdjacentHTML("afterend", '<button id="skip" hidden>暂时跳过</button>');
  el("warning").setAttribute("role", "status");
  el("save").setAttribute("role", "status");
  el("progress").setAttribute("aria-label", "已完成题数");
  const instructions = document.querySelector("#form details p:last-of-type");
  if (instructions) instructions.textContent = "填过任一栏就计入“已作答”，填齐才计入“已完成”。点“待补”可定位漏填栏。进度自动保存在当前浏览器。“备份进度”在本机另存一份，再点会更新。换设备可在“恢复进度”下载或导入 JSON。填完 480 题后点“完成并上传”，看到回执才算交回。请勿填写个人信息。";

  const backupKey = key + "-manual-backup";
  const backupDialog = el("backupDialog");
  const currentAnswer = () => answers[data[position].review_id];
  const started = (a) => !!a && fields.some((name) => a[name].trim());
  const labels = {
    policy_id: "适用条款",
    lower_total: "原始时长小值",
    upper_total: "原始时长大值",
    lower_answer: "小值对应的回答",
    upper_answer: "大值对应的回答",
    action: "首轮动作",
    quality: "题目质量",
  };
  // 让进度、查漏和交卷使用同一套条件。草稿保留，不把浏览题号算成作答。
  function issue(a) {
    if (!a) return ["policy_id", "请先选择适用条款。"];
    if (a.quality === "revise") {
      return a.notes.trim() ? null : ["notes", "选了“需修改”，请在备注里写明原因。"];
    }
    const missing = Object.keys(labels).filter((name) => !a[name]);
    if (missing.length) return [missing[0], "还需填写 " + missing.map((k) => labels[k]).join("、") + "。"];
    for (const field of ["lower_total", "upper_total"]) {
      if (!/^\d+$/.test(a[field]) || !Number.isSafeInteger(Number(a[field])))
        return [field, labels[field] + "请填非负整数，不写单位。"];
    }
    if (+a.lower_total > +a.upper_total)
      return ["lower_total", "小值不能大于大值，请检查两栏的顺序。"];
    for (const field of ["lower_answer", "upper_answer"]) {
      if (!["yes", "no"].includes(a[field])) return [field, "请重新选择" + labels[field] + "。"];
    }
    if (+a.lower_total === +a.upper_total && a.lower_answer !== a.upper_answer)
      return ["upper_answer", "两个时长相同，对应的回答也应相同。"];
    if (!["ask", "answer"].includes(a.action)) return ["action", "请选择首轮动作。"];
    if (a.quality !== "ok") return ["quality", "请选择题目质量。"];
    return null;
  }
  const done = (a) => !!a && !issue(a);

  function stats(entries) {
    let finished = 0;
    const drafts = [];
    data.forEach((row, index) => {
      const a = entries[row.review_id];
      if (done(a)) finished++;
      else if (started(a)) drafts.push(index);
    });
    return { finished, drafts, attempted: finished + drafts.length };
  }
  function count() {
    const { finished, drafts, attempted } = stats(answers);
    el("status").textContent =
      "第 " + (position + 1) + " / " + data.length + " 题 · 已作答 " + attempted + " 题 · 已完成 " + finished + " 题";
    el("repair").hidden = !drafts.length;
    if (drafts.length) el("repair").textContent = drafts.length + " 题待补 · 去补第 " + (drafts[0] + 1) + " 题";
    el("progress").value = finished;
    el("progress").classList.toggle("started", finished > 0);
    const current = currentAnswer();
    const problem = issue(current);
    el("warning").textContent = !problem ? "本题已完成" :
      started(current) ? "本题待补 · " + problem[1] : "请填写本题，拿不准时可选“需修改”并备注。";
    el("warning").classList.toggle("complete", !problem);
    el("skip").hidden = !problem || !started(current) || position === data.length - 1;
    for (const field of fields) {
      if (el(field).hasAttribute("aria-invalid") && problem?.[0] !== field)
        el(field).removeAttribute("aria-invalid");
    }
    updateSubmit(finished, drafts.length);
    return finished;
  }
  function snapshot() {
    return JSON.stringify({ key, position, answers });
  }
  function save() {
    try {
      localStorage.setItem(key, snapshot());
      el("save").textContent = "已自动保存在此浏览器";
    } catch {
      el("save").textContent = "未能自动保存，请点“恢复进度”下载 JSON 保留作答。";
    }
    count();
  }
  function parseSnapshot(raw) {
    const x = JSON.parse(raw);
    if (
      x.key !== key ||
      !Number.isInteger(x.position) ||
      !data[x.position] ||
      !x.answers || typeof x.answers !== "object" || Array.isArray(x.answers) ||
      Object.keys(x.answers).some(
        (k) =>
          !data.some(
            (r) =>
              r.review_id === k &&
              (!x.answers[k].policy_id ||
                [r.policy_1, r.policy_2].some((p) => p.split(" ")[0] === x.answers[k].policy_id)),
          ) ||
          Object.keys(x.answers[k]).length !== fields.length ||
          fields.some((f) => typeof x.answers[k][f] !== "string"),
      )
    )
      throw Error("备份与当前题本不符");
    return x;
  }
  function display(n) {
    if (!data[n]) return;
    position = n;
    const r = data[n],
      a = answers[r.review_id] || {};
    el("ident").textContent = r.review_id;
    el("question").textContent = r.question;
    el("clauses").replaceChildren();
    const opts = [];
    for (const text of [r.policy_1, r.policy_2]) {
      const p = document.createElement("p");
      p.textContent = text;
      el("clauses").append(p);
      const code = text.split(" ")[0];
      opts.push([code, code]);
    }
    setup("policy_id", opts);
    for (const f of fields) el(f).value = a[f] || "";
    for (const field of fields) el(field).removeAttribute("aria-invalid");
    el("prev").disabled = n === 0;
    el("next").disabled = n === data.length - 1;
    el("jump").value = n + 1;
    count();
  }
  function change() {
    const a = Object.fromEntries(fields.map((f) => [f, el(f).value]));
    const old = currentAnswer();
    if (!old ? !started(a) : fields.every((f) => old[f] === a[f])) return;
    answers[data[position].review_id] = a;
    changed();
    save();
  }
  for (const f of fields) {
    el(f).oninput = change;
    el(f).onchange = change;
  }
  function jump(n) {
    if (!data[n]) return;
    change();
    display(n);
    save();
    window.scrollTo(0, 0);
  }
  function focusIssue() {
    const problem = issue(currentAnswer());
    if (!problem) return;
    const field = el(problem[0]);
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", "warning");
    field.focus();
    field.scrollIntoView({ block: "center" });
  }
  el("prev").onclick = () => jump(position - 1);
  el("next").onclick = () => {
    change();
    if (started(currentAnswer()) && !done(currentAnswer())) return focusIssue();
    jump(position + 1);
  };
  el("skip").onclick = () => jump(position + 1);
  el("repair").onclick = () => {
    change();
    const first = stats(answers).drafts[0];
    if (first !== undefined) {
      jump(first);
      focusIssue();
    }
  };
  el("go").onclick = () => jump(+el("jump").value - 1);
  el("missing").onclick = () => {
    change();
    for (let i = 1; i <= data.length; i++) {
      const n = (position + i) % data.length;
      if (!done(answers[data[n].review_id])) return jump(n);
    }
    alert("已全部完成，可点击「完成并上传」。");
  };
  document.onkeydown = (e) => {
    if (!backupDialog.open && (e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      el("next").click();
    }
  };
  function file(name, body) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: "application/octet-stream" }));
    a.download = "reviewer" + role + "-" + name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function describe(saved) {
    const when = new Date(saved.savedAt).toLocaleString("zh-CN", { hour12: false });
    const { finished, drafts } = stats(saved.answers);
    return when + " · 已完成 " + finished + " 题，待补 " + drafts.length + " 题";
  }
  function readBackup() {
    const raw = localStorage.getItem(backupKey);
    return raw ? parseSnapshot(raw) : null;
  }
  // 手动备份与持续自动保存相互独立，翻页和修改答案都不会覆盖备份。
  el("backup").onclick = () => {
    change();
    const saved = { key, position, answers, savedAt: Date.now() };
    try {
      const old = readBackup();
      if (old && stats(old.answers).finished > stats(answers).finished &&
          !confirm("上次备份完成的题目更多，确认替换这份本机备份？")) return;
      localStorage.setItem(backupKey, JSON.stringify(saved));
      el("save").textContent = "已备份到此浏览器 · " + describe(saved);
    } catch {
      el("save").textContent = "本机备份失败，请点“恢复进度”下载 JSON 保留作答。";
    }
  };
  el("manage").onclick = () => {
    change();
    el("restoreBackup").disabled = true;
    try {
      const saved = readBackup();
      el("backupInfo").textContent = saved ? describe(saved) : "此浏览器还没有手动备份。";
      el("restoreBackup").disabled = !saved;
    } catch {
      el("backupInfo").textContent = "无法读取本机备份，仍可使用 JSON 文件。";
    }
    backupDialog.showModal();
  };
  el("closeBackup").onclick = () => backupDialog.close();
  function restore(saved) {
    if (Object.keys(answers).length && !confirm("恢复会替换当前作答，不能合并。确认恢复？")) return;
    const different = JSON.stringify(answers) !== JSON.stringify(saved.answers);
    answers = saved.answers;
    if (different) changed();
    display(saved.position);
    save();
    if (!different) restoreReceipt();
    backupDialog.close();
    window.scrollTo(0, 0);
  }
  el("restoreBackup").onclick = () => {
    try {
      const saved = readBackup();
      if (!saved) throw Error();
      restore(saved);
    } catch {
      el("backupInfo").textContent = "未能恢复本机备份，请检查浏览器存储或导入 JSON。";
    }
  };
  el("downloadProgress").onclick = () => file("progress.json", snapshot());
  el("importProgress").onclick = () => el("file").click();
  el("file").onchange = async (e) => {
    const selected = e.target.files[0];
    if (!selected) return;
    try {
      restore(parseSnapshot(await selected.text()));
    } catch {
      alert("文件无效或与当前题本不符，已保留当前进度。");
    } finally {
      e.target.value = "";
    }
  };
  function exportCSV() {
    const cols = Object.keys(data[0]),
      quote = (s) => '"' + String(s).replaceAll('"', '""') + '"';
    return (
      "\uFEFF" +
      [
        cols.join(","),
        ...data.map((row) => {
          const obj = { ...row, ...answers[row.review_id] };
          if (/^[=+@-]/.test(obj.notes)) obj.notes = "'" + obj.notes;
          return cols.map((c) => quote(obj[c])).join(",");
        }),
      ].join("\r\n")
    );
  }
  el("csv").onclick = () => {
    change();
    if (count() !== data.length && !confirm("仍有题目未填完，导出当前进度？")) return;
    file("results.csv", exportCSV());
  };
  try {
    const old = localStorage.getItem(key);
    if (old) {
      const saved = parseSnapshot(old);
      position = saved.position;
      answers = saved.answers;
      el("save").textContent = "已恢复此浏览器的进度";
      if (Object.keys(answers).length) document.querySelector("#form details").open = false;
    }
  } catch {
    el("save").textContent = "无法读取自动保存，请点“恢复进度”检查本机备份或导入 JSON。";
  }
  display(position);
  restoreReceipt();
}
