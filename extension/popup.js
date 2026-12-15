const I18N = {
  zh: {
    tabPrompts: "提示词库",
    tabExport: "对话导出",
    tabPacks: "导入/备份",
    btnNew: "+ 新建",
    searchPlaceholder: "搜索提示词或分类...",
    allCategory: "全部",
    btnInsert: "填入网页",
    btnCopy: "复制",
    btnEdit: "编辑",
    exportTitle: "一键导出当前 AI 对话",
    exportDesc: "支持 ChatGPT、Claude、Gemini、DeepSeek、Kimi 等主流 AI 网页，自动整理为干净的 Markdown 文档。",
    btnDownloadMd: "下载 Markdown (.md)",
    btnCopyMd: "复制为 Markdown",
    packImportTitle: "导入提示词包 (.json)",
    packImportDesc: "支持批量导入你购买或自定义的提示词 JSON 文件（自动去重合并）。",
    btnImportJson: "选择 JSON 文件导入",
    packBackupTitle: "导出当前提示词库",
    packBackupDesc: "将你整理的提示词导出为 JSON，方便备份或分享给他人。",
    btnExportJson: "导出备份 (.json)",
    editorNew: "新建提示词",
    editorEdit: "编辑提示词",
    labelTitle: "标题",
    labelCategory: "分类",
    labelContent: "内容（支持 {{变量名}} 占位符）",
    btnDelete: "删除",
    btnSave: "保存",
    varModalTitle: "填写模板变量",
    toastCopied: "已复制到剪贴板",
    toastInserted: "已填入当前页面输入框",
    toastInsertFallback: "未检测到输入框，已自动复制到剪贴板",
    toastSaved: "已保存",
    toastDeleted: "已删除",
    toastExported: "Markdown 导出成功",
    emptyState: "没有找到匹配的提示词",
    importSuccess: (n) => `成功导入 ${n} 条新提示词`,
    importError: "JSON 格式不正确，请检查文件",
    exportError: "当前页面无法读取内容，请切换到普通网页或 AI 对话页重试"
  },
  en: {
    tabPrompts: "Prompts",
    tabExport: "Export Chat",
    tabPacks: "Import/Backup",
    btnNew: "+ New",
    searchPlaceholder: "Search prompts or category...",
    allCategory: "All",
    btnInsert: "Insert",
    btnCopy: "Copy",
    btnEdit: "Edit",
    exportTitle: "Export Current AI Chat",
    exportDesc: "Works with ChatGPT, Claude, Gemini, DeepSeek, Kimi and more. Exports cleanly to Markdown.",
    btnDownloadMd: "Download Markdown (.md)",
    btnCopyMd: "Copy as Markdown",
    packImportTitle: "Import Prompt Pack (.json)",
    packImportDesc: "Bulk import curated or custom prompt packs (auto-deduplicated).",
    btnImportJson: "Choose JSON File",
    packBackupTitle: "Backup Prompt Library",
    packBackupDesc: "Export your entire prompt library to a portable JSON file.",
    btnExportJson: "Export Backup (.json)",
    editorNew: "New Prompt",
    editorEdit: "Edit Prompt",
    labelTitle: "Title",
    labelCategory: "Category",
    labelContent: "Content (supports {{variable}} placeholders)",
    btnDelete: "Delete",
    btnSave: "Save",
    varModalTitle: "Fill Template Variables",
    toastCopied: "Copied to clipboard",
    toastInserted: "Inserted into page input",
    toastInsertFallback: "No input found — copied to clipboard",
    toastSaved: "Saved",
    toastDeleted: "Deleted",
    toastExported: "Markdown exported",
    emptyState: "No matching prompts found",
    importSuccess: (n) => `Imported ${n} new prompt(s)`,
    importError: "Invalid JSON file format",
    exportError: "Cannot read this page. Switch to an AI chat or regular webpage."
  }
};

let state = {
  lang: "zh",
  prompts: [],
  activeCategory: "__ALL__",
  search: "",
  editingId: null,
  activeVarPrompt: null
};

const $ = (id) => document.getElementById(id);

function t(key) {
  return I18N[state.lang][key];
}

function showToast(msg) {
  const toast = $("toast");
  toast.textContent = msg;
  toast.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.add("hidden"), 2000);
}

async function loadState() {
  const data = await chrome.storage.local.get(["prompts", "lang"]);
  if (data.lang) state.lang = data.lang;
  if (Array.isArray(data.prompts) && data.prompts.length > 0) {
    state.prompts = data.prompts;
  } else {
    state.prompts = window.DEFAULT_PROMPTS || [];
    await chrome.storage.local.set({ prompts: state.prompts });
  }
  applyI18n();
  renderAll();
}

async function savePrompts() {
  await chrome.storage.local.set({ prompts: state.prompts });
}

function applyI18n() {
  $("langToggle").textContent = state.lang === "zh" ? "EN" : "中文";
  $("searchInput").placeholder = t("searchPlaceholder");
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (I18N[state.lang][key] && typeof I18N[state.lang][key] === "string") {
      el.textContent = I18N[state.lang][key];
    }
  });
}

function extractVariables(text) {
  const regex = /\{\{([^}]+)\}\}/g;
  const vars = [];
  let m;
  while ((m = regex.exec(text)) !== null) {
    const name = m[1].trim();
    if (name && !vars.includes(name)) vars.push(name);
  }
  return vars;
}

function renderCategories() {
  const bar = $("categoryBar");
  const cats = Array.from(new Set(state.prompts.map((p) => p.category || "General")));
  bar.innerHTML = "";

  const allPill = document.createElement("button");
  allPill.className = `cat-pill ${state.activeCategory === "__ALL__" ? "active" : ""}`;
  allPill.textContent = t("allCategory");
  allPill.onclick = () => {
    state.activeCategory = "__ALL__";
    renderAll();
  };
  bar.appendChild(allPill);

  cats.forEach((cat) => {
    const btn = document.createElement("button");
    btn.className = `cat-pill ${state.activeCategory === cat ? "active" : ""}`;
    btn.textContent = cat;
    btn.onclick = () => {
      state.activeCategory = cat;
      renderAll();
    };
    bar.appendChild(btn);
  });
}

function renderPromptList() {
  const list = $("promptList");
  const q = state.search.trim().toLowerCase();

  const filtered = state.prompts.filter((p) => {
    const catOk = state.activeCategory === "__ALL__" || p.category === state.activeCategory;
    const qOk =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.content.toLowerCase().includes(q) ||
      (p.category || "").toLowerCase().includes(q);
    return catOk && qOk;
  });

  if (filtered.length === 0) {
    list.innerHTML = `<div class="empty-state">${t("emptyState")}</div>`;
    return;
  }

  list.innerHTML = "";
  filtered.forEach((p) => {
    const card = document.createElement("div");
    card.className = "prompt-card";

    const top = document.createElement("div");
    top.className = "prompt-top";

    const title = document.createElement("div");
    title.className = "prompt-title";
    title.textContent = p.title;

    const cat = document.createElement("span");
    cat.className = "prompt-cat";
    cat.textContent = p.category || "General";

    top.appendChild(title);
    top.appendChild(cat);

    const preview = document.createElement("div");
    preview.className = "prompt-preview";
    preview.textContent = p.content;

    const actions = document.createElement("div");
    actions.className = "prompt-actions";

    const insertBtn = document.createElement("button");
    insertBtn.className = "mini-btn accent";
    insertBtn.textContent = t("btnInsert");
    insertBtn.onclick = () => handleUsePrompt(p, "insert");

    const copyBtn = document.createElement("button");
    copyBtn.className = "mini-btn";
    copyBtn.textContent = t("btnCopy");
    copyBtn.onclick = () => handleUsePrompt(p, "copy");

    const editBtn = document.createElement("button");
    editBtn.className = "mini-btn";
    editBtn.textContent = t("btnEdit");
    editBtn.onclick = () => openEditor(p);

    actions.appendChild(insertBtn);
    actions.appendChild(copyBtn);
    actions.appendChild(editBtn);

    card.appendChild(top);
    card.appendChild(preview);
    card.appendChild(actions);
    list.appendChild(card);
  });
}

function renderAll() {
  renderCategories();
  renderPromptList();
}

function handleUsePrompt(prompt, mode) {
  const vars = extractVariables(prompt.content);
  if (vars.length > 0) {
    openVarModal(prompt, vars);
    return;
  }
  if (mode === "insert") {
    insertIntoActiveTab(prompt.content);
  } else {
    copyText(prompt.content);
  }
}

async function copyText(text) {
  await navigator.clipboard.writeText(text);
  showToast(t("toastCopied"));
}

async function insertIntoActiveTab(text) {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) throw new Error("No active tab");

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      args: [text],
      func: (promptText) => {
        const selectors = [
          "#prompt-textarea",
          'div[contenteditable="true"][role="textbox"]',
          'div[contenteditable="true"].ProseMirror',
          'rich-textarea div[contenteditable="true"]',
          "textarea:not([disabled]):not([readonly])",
          'div[contenteditable="true"]'
        ];
        let el = document.activeElement;
        const isEditable = (node) =>
          node &&
          (node.tagName === "TEXTAREA" ||
            (node.tagName === "INPUT" && node.type === "text") ||
            node.isContentEditable);

        if (!isEditable(el)) {
          for (const sel of selectors) {
            const candidate = document.querySelector(sel);
            if (candidate && candidate.offsetParent !== null) {
              el = candidate;
              break;
            }
          }
        }
        if (!isEditable(el)) return false;

        el.focus();
        if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
          const setter = Object.getOwnPropertyDescriptor(
            el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
            "value"
          )?.set;
          const nextVal = el.value ? el.value + "\n" + promptText : promptText;
          if (setter) setter.call(el, nextVal);
          else el.value = nextVal;
          el.dispatchEvent(new Event("input", { bubbles: true }));
        } else {
          document.execCommand("insertText", false, promptText);
        }
        return true;
      }
    });

    if (results?.[0]?.result) {
      showToast(t("toastInserted"));
    } else {
      await navigator.clipboard.writeText(text);
      showToast(t("toastInsertFallback"));
    }
  } catch (e) {
    await navigator.clipboard.writeText(text);
    showToast(t("toastInsertFallback"));
  }
}

function openEditor(prompt = null) {
  state.editingId = prompt ? prompt.id : null;
  $("editorTitle").textContent = prompt ? t("editorEdit") : t("editorNew");
  $("editTitle").value = prompt ? prompt.title : "";
  $("editCategory").value = prompt ? prompt.category : "";
  $("editContent").value = prompt ? prompt.content : "";
  $("deletePromptBtn").classList.toggle("hidden", !prompt);
  $("editorModal").classList.remove("hidden");
}

function openVarModal(prompt, vars) {
  state.activeVarPrompt = prompt;
  $("varModalTitle").textContent = `${t("varModalTitle")} — ${prompt.title}`;
  const container = $("varFields");
  container.innerHTML = "";

  vars.forEach((v) => {
    const group = document.createElement("div");
    group.className = "form-group";
    const label = document.createElement("label");
    label.textContent = v;
    const input = document.createElement("textarea");
    input.rows = 2;
    input.dataset.varName = v;
    input.placeholder = v;
    group.appendChild(label);
    group.appendChild(input);
    container.appendChild(group);
  });

  $("varModal").classList.remove("hidden");
}

function buildFilledPrompt() {
  let content = state.activeVarPrompt.content;
  $("varFields")
    .querySelectorAll("textarea")
    .forEach((input) => {
      const name = input.dataset.varName;
      const val = input.value;
      content = content.split(`{{${name}}}`).join(val);
    });
  return content;
}

async function extractChatMarkdown() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) throw new Error("No active tab");

  const results = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const title = document.title || "AI Chat Export";
      const url = location.href;
      const messages = [];

      // ChatGPT
      const gptTurns = document.querySelectorAll("[data-message-author-role]");
      if (gptTurns.length > 0) {
        gptTurns.forEach((node) => {
          const role = node.getAttribute("data-message-author-role") === "user" ? "User" : "Assistant";
          const text = node.innerText.trim();
          if (text) messages.push({ role, text });
        });
      }

      // Gemini
      if (messages.length === 0) {
        const gemTurns = document.querySelectorAll("user-query, model-response");
        if (gemTurns.length > 0) {
          gemTurns.forEach((node) => {
            const role = node.tagName.toLowerCase() === "user-query" ? "User" : "Assistant";
            const text = node.innerText.trim();
            if (text) messages.push({ role, text });
          });
        }
      }

      // Claude / DeepSeek / generic article fallback
      if (messages.length === 0) {
        const claudeTurns = document.querySelectorAll('[data-testid="user-message"], .font-claude-message');
        if (claudeTurns.length > 0) {
          claudeTurns.forEach((node) => {
            const role = node.matches('[data-testid="user-message"]') ? "User" : "Assistant";
            const text = node.innerText.trim();
            if (text) messages.push({ role, text });
          });
        }
      }

      const now = new Date().toISOString().slice(0, 16).replace("T", " ");
      let md = `# ${title}\n\n- Source: ${url}\n- Exported: ${now}\n\n---\n\n`;

      if (messages.length > 0) {
        messages.forEach((m) => {
          md += `## ${m.role}\n\n${m.text}\n\n---\n\n`;
        });
      } else {
        const main = document.querySelector("main") || document.body;
        md += main.innerText.trim();
      }
      return { title, md, count: messages.length };
    }
  });

  return results?.[0]?.result;
}

function downloadFile(filename, content, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Event Bindings
document.querySelectorAll(".tab").forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    $(`tab-${btn.dataset.tab}`).classList.add("active");
  };
});

$("langToggle").onclick = async () => {
  state.lang = state.lang === "zh" ? "en" : "zh";
  await chrome.storage.local.set({ lang: state.lang });
  applyI18n();
  renderAll();
};

$("searchInput").oninput = (e) => {
  state.search = e.target.value;
  renderPromptList();
};

$("addPromptBtn").onclick = () => openEditor(null);
$("closeEditorBtn").onclick = () => $("editorModal").classList.add("hidden");
$("closeVarBtn").onclick = () => $("varModal").classList.add("hidden");

$("savePromptBtn").onclick = async () => {
  const title = $("editTitle").value.trim();
  const category = $("editCategory").value.trim() || "General";
  const content = $("editContent").value.trim();
  if (!title || !content) return;

  if (state.editingId) {
    const idx = state.prompts.findIndex((p) => p.id === state.editingId);
    if (idx !== -1) state.prompts[idx] = { ...state.prompts[idx], title, category, content };
  } else {
    state.prompts.unshift({
      id: "p-" + Date.now(),
      title,
      category,
      content
    });
  }
  await savePrompts();
  $("editorModal").classList.add("hidden");
  renderAll();
  showToast(t("toastSaved"));
};

$("deletePromptBtn").onclick = async () => {
  if (!state.editingId) return;
  state.prompts = state.prompts.filter((p) => p.id !== state.editingId);
  await savePrompts();
  $("editorModal").classList.add("hidden");
  renderAll();
  showToast(t("toastDeleted"));
};

$("varCopyBtn").onclick = () => {
  const text = buildFilledPrompt();
  $("varModal").classList.add("hidden");
  copyText(text);
};

$("varInsertBtn").onclick = () => {
  const text = buildFilledPrompt();
  $("varModal").classList.add("hidden");
  insertIntoActiveTab(text);
};

$("exportMdBtn").onclick = async () => {
  try {
    const res = await extractChatMarkdown();
    const safeName = (res.title || "ai-chat").replace(/[\\/:*?"<>|]/g, "_").slice(0, 50);
    downloadFile(`${safeName}.md`, res.md, "text/markdown;charset=utf-8");
    $("exportStatus").textContent = t("toastExported");
    showToast(t("toastExported"));
  } catch (e) {
    $("exportStatus").textContent = t("exportError");
  }
};

$("copyMdBtn").onclick = async () => {
  try {
    const res = await extractChatMarkdown();
    await copyText(res.md);
    $("exportStatus").textContent = t("toastCopied");
  } catch (e) {
    $("exportStatus").textContent = t("exportError");
  }
};

$("exportJsonBtn").onclick = () => {
  const json = JSON.stringify(state.prompts, null, 2);
  downloadFile("promptdock-backup.json", json, "application/json;charset=utf-8");
  showToast(t("toastExported"));
};

$("importBtn").onclick = () => $("importFileInput").click();

$("importFileInput").onchange = async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const arr = JSON.parse(text);
    if (!Array.isArray(arr)) throw new Error("Not array");
    const existingKeys = new Set(state.prompts.map((p) => p.title + "::" + p.content));
    let added = 0;
    arr.forEach((item) => {
      if (item && item.title && item.content) {
        const key = item.title + "::" + item.content;
        if (!existingKeys.has(key)) {
          state.prompts.push({
            id: item.id || "imp-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
            title: String(item.title),
            category: String(item.category || "Imported"),
            content: String(item.content)
          });
          existingKeys.add(key);
          added++;
        }
      }
    });
    await savePrompts();
    renderAll();
    $("packStatus").textContent = t("importSuccess")(added);
    showToast(t("importSuccess")(added));
  } catch (err) {
    $("packStatus").textContent = t("importError");
  } finally {
    e.target.value = "";
  }
};

loadState();
