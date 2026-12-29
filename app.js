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

  function updateSubmit(finished) {
    submit.disabled = uploading || finished !== data.length;
    if (!uploading && finished !== data.length) {
      message.textContent = "还剩 " + (data.length - finished) + " 题，进度仅保存在本机。";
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
  function done(a) {
    if (!a) return false;
    if (a.quality === "revise") return !!a.notes.trim();
    return (
      a.quality === "ok" &&
      ["yes", "no"].includes(a.lower_answer) &&
      ["yes", "no"].includes(a.upper_answer) &&
      ["ask", "answer"].includes(a.action) &&
      fields.slice(0, 6).every((f) => a[f]) &&
      ["lower_total", "upper_total"].every((k) => /^\d+$/.test(a[k])) &&
      Number(a.lower_total) <= Number(a.upper_total) &&
      (Number(a.lower_total) !== Number(a.upper_total) || a.lower_answer === a.upper_answer)
    );
  }
  function count() {
    let n = data.filter((r) => done(answers[r.review_id])).length;
    el("status").textContent =
      "第 " + (position + 1) + " / " + data.length + " 题　·　已完成 " + n + " 题";
    el("progress").value = n;
    el("warning").textContent = done(answers[data[position].review_id])
      ? "本题已完成"
      : "待填写。需修改的题目请注明原因。";
    updateSubmit(n);
    return n;
  }
  function snapshot() {
    return JSON.stringify({ key, position, answers });
  }
  function save() {
    try {
      localStorage.setItem(key, snapshot());
      el("save").textContent = "已保存在当前浏览器，请定期备份";
    } catch {
      el("save").textContent = "浏览器未提供本地存储，请备份进度";
    }
    count();
  }
  function restore(raw) {
    const x = JSON.parse(raw);
    if (
      x.key !== key ||
      !Number.isInteger(x.position) ||
      !data[x.position] ||
      !x.answers ||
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
    position = x.position;
    answers = x.answers;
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
    el("prev").disabled = n === 0;
    el("next").disabled = n === data.length - 1;
    el("jump").value = n + 1;
    count();
  }
  function change() {
    changed();
    answers[data[position].review_id] = Object.fromEntries(fields.map((f) => [f, el(f).value]));
    save();
  }
  for (const f of fields) el(f).oninput = change;
  function jump(n) {
    display(n);
    save();
    window.scrollTo(0, 0);
  }
  el("prev").onclick = () => jump(position - 1);
  el("next").onclick = () => jump(position + 1);
  el("go").onclick = () => jump(+el("jump").value - 1);
  el("missing").onclick = () => {
    for (let i = 1; i <= data.length; i++) {
      const n = (position + i) % data.length;
      if (!done(answers[data[n].review_id])) return jump(n);
    }
    alert("已全部完成，可点击「完成并上传」。");
  };
  document.onkeydown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") el("next").click();
  };
  function file(name, body) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: "application/octet-stream" }));
    a.download = "reviewer" + role + "-" + name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  el("backup").onclick = () => file("progress.json", snapshot());
  el("file").onchange = async (e) => {
    try {
      const raw = await e.target.files[0].text();
      if (Object.keys(answers).length && !confirm("用导入的备份替换当前进度？")) return;
      restore(raw);
      changed();
      display(position);
      save();
    } catch (err) {
      alert(err.message);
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
    if (count() !== data.length && !confirm("仍有题目未填完，导出当前进度？")) return;
    file("results.csv", exportCSV());
  };
  try {
    const old = localStorage.getItem(key);
    if (old) restore(old);
  } catch {
    el("save").textContent = "请使用进度备份文件";
  }
  display(position);
  restoreReceipt();
}
