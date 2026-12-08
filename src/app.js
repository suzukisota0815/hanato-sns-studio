import { SAMPLE_THEME, STEPS, approveProject, createProject, formatDate, regenerateImage, updateDraft } from "./core.mjs";

const STORAGE_KEY = "hanato-sns-studio/v1";
const elements = Object.fromEntries([...document.querySelectorAll("[id]")].map(element => [element.id, element]));
let state = loadState();
let activeId = state.activeId || state.projects[0]?.id || null;

render();

elements["composer"].addEventListener("submit", async event => {
  event.preventDefault();
  clearError();
  const theme = elements["theme-input"].value.trim();
  setBusy(true);
  try {
    await wait(520);
    const project = createProject(theme);
    state.projects = [project, ...state.projects.filter(item => item.id !== project.id)];
    activeId = project.id;
    elements["theme-input"].value = "";
    saveState();
    render();
  } catch (error) {
    showError(error.message);
  } finally {
    setBusy(false);
  }
});

elements["use-sample"].addEventListener("click", () => {
  elements["theme-input"].value = SAMPLE_THEME;
  elements["theme-input"].focus();
});

elements["new-post"].addEventListener("click", () => {
  activeId = null;
  elements["theme-input"].value = "";
  clearError();
  render();
  elements["theme-input"].focus();
});

elements["history-list"].addEventListener("click", event => {
  const button = event.target.closest("button[data-project-id]");
  if (!button) return;
  activeId = button.dataset.projectId;
  saveState();
  render();
});

document.querySelectorAll("textarea[data-field]").forEach(textarea => {
  textarea.addEventListener("input", event => {
    const project = activeProject();
    if (!project) return;
    replaceActive(updateDraft(project, event.target.dataset.field, event.target.value));
    elements["save-state"].textContent = "保存しました";
    window.clearTimeout(textarea.saveTimer);
    textarea.saveTimer = window.setTimeout(() => (elements["save-state"].textContent = "自動保存"), 1100);
    updateApprovalArea();
    renderHistory();
    renderProgress();
    if (event.target.dataset.field === "caption") updateCount();
  });
});

elements["regenerate-image"].addEventListener("click", async () => {
  const project = activeProject();
  if (!project) return;
  clearError();
  elements["regenerate-image"].disabled = true;
  elements["regenerate-image"].textContent = "生成しています…";
  try {
    await wait(680);
    const latest = activeProject();
    if (!latest || latest.id !== project.id) return;
    replaceActive(regenerateImage(latest));
    renderEditor();
    renderMessages();
    renderProgress();
    renderHistory();
  } catch (error) {
    showError(error.message);
  } finally {
    elements["regenerate-image"].disabled = false;
    elements["regenerate-image"].textContent = "画像を再生成";
  }
});

elements["approve-button"].addEventListener("click", () => elements["approval-dialog"].showModal());
elements["approval-dialog"].addEventListener("close", () => {
  if (elements["approval-dialog"].returnValue !== "confirm") return;
  try {
    replaceActive(approveProject(activeProject()));
    render();
    showToast("承認を記録しました。実投稿はしていません。");
  } catch (error) {
    showError(error.message);
  }
});

elements["download-bundle"].addEventListener("click", () => {
  const project = activeProject();
  if (!project?.approved || !project.handoff) return showError("先に内容を明示承認してください。");
  const blob = new Blob([JSON.stringify(project.handoff, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${project.id}-muse-handoff.json`;
  link.click();
  URL.revokeObjectURL(link.href);
});

elements["download-image"].addEventListener("click", () => {
  const project = activeProject();
  if (!project?.imageUrl) return showError("保存できる画像案がありません。");
  downloadUrl(project.imageUrl, `${project.id}-image-${project.imageVersion}.svg`);
});

elements["dismiss-error"].addEventListener("click", clearError);

for (const button of document.querySelectorAll('[role="tab"]')) {
  button.addEventListener("click", () => selectTab(button.id));
  button.addEventListener("keydown", event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const nextId = event.key === 'Home'
      ? "draft-tab-button"
      : event.key === 'End'
        ? "image-tab-button"
        : button.id === "draft-tab-button" ? "image-tab-button" : "draft-tab-button";
    selectTab(nextId);
    elements[nextId].focus();
  });
}

function render() {
  const project = activeProject();
  elements["project-title"].textContent = project?.title || "投稿をつくる";
  elements["editor-empty"].hidden = Boolean(project);
  elements["editor-content"].hidden = !project;
  renderHistory();
  renderProgress();
  renderMessages();
  if (project) renderEditor();
}

function renderHistory() {
  elements["history-count"].textContent = `${state.projects.length}件`;
  if (!state.projects.length) {
    elements["history-list"].innerHTML = '<p class="history-empty">まだ投稿はありません。</p>';
    return;
  }
  elements["history-list"].innerHTML = state.projects.map(project => `
    <button type="button" data-project-id="${project.id}" class="history-item ${project.id === activeId ? "is-active" : ""}" aria-current="${project.id === activeId ? "page" : "false"}">
      <span class="history-thumb"><img src="${project.imageUrl}" alt="" /></span>
      <span><strong>${escapeHtml(project.title)}</strong><small>${formatDate(project.updatedAt)} · ${project.approved ? "承認済み" : "編集中"}</small></span>
    </button>`).join("");
}

function renderProgress() {
  const project = activeProject();
  const current = project?.currentStep ?? -1;
  elements["progress-copy"].textContent = project ? (project.approved ? "承認済み・書き出し可能" : "内容を確認中") : "テーマを待っています";
  elements["stepper"].innerHTML = STEPS.map((step, index) => {
    const stateName = index < current ? "done" : index === current ? "active" : "pending";
    return `<li class="${stateName}"><span>${index < current ? "✓" : index + 1}</span><small>${step.label}</small></li>`;
  }).join("");
}

function renderMessages() {
  const project = activeProject();
  elements["empty-chat"].hidden = Boolean(project);
  elements["message-list"].innerHTML = project ? project.messages.map(message => `
    <article class="message ${message.role}"><span>${message.role === "user" ? "YOU" : "H"}</span><p>${escapeHtml(message.text)}</p></article>`).join("") : "";
  elements["chat"].scrollTop = elements["chat"].scrollHeight;
}

function renderEditor() {
  const project = activeProject();
  if (!project) return;
  for (const textarea of document.querySelectorAll("textarea[data-field]")) textarea.value = project.draft[textarea.dataset.field] || "";
  elements["preview-image"].src = project.imageUrl;
  elements["preview-image"].alt = project.draft.altText;
  elements["image-version"].textContent = `画像案 ${project.imageVersion}`;
  updateCount();
  updateApprovalArea();
}

function updateApprovalArea() {
  const project = activeProject();
  if (!project) return;
  elements["approval-copy"].textContent = project.approved ? "承認済み・Muse用に書き出せます" : "本文と画像を確認してください";
  elements["approve-button"].textContent = project.approved ? "再承認する" : "承認して書き出す";
  elements["download-bundle"].hidden = !project.approved;
}

function updateCount() {
  const project = activeProject();
  elements["caption-count"].textContent = `${project?.draft.caption.length || 0}文字`;
}

function selectTab(buttonId) {
  const draftSelected = buttonId === "draft-tab-button";
  elements["draft-tab-button"].setAttribute("aria-selected", String(draftSelected));
  elements["image-tab-button"].setAttribute("aria-selected", String(!draftSelected));
  elements["draft-tab-button"].tabIndex = draftSelected ? 0 : -1;
  elements["image-tab-button"].tabIndex = draftSelected ? -1 : 0;
  elements["draft-tab"].hidden = !draftSelected;
  elements["image-tab"].hidden = draftSelected;
}

function replaceActive(project) {
  state.projects = state.projects.map(item => item.id === project.id ? project : item);
  saveState();
}

function activeProject() {
  return state.projects.find(project => project.id === activeId) || null;
}

function loadState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(parsed?.projects)) return parsed;
  } catch {}
  return { projects: [], activeId: null };
}

function saveState() {
  state.activeId = activeId;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function showError(message) {
  elements["error-text"].textContent = message;
  elements["error-banner"].hidden = false;
}

function clearError() {
  elements["error-banner"].hidden = true;
  elements["error-text"].textContent = "";
}

function setBusy(busy) {
  const button = elements["composer"].querySelector('button[type="submit"]');
  button.disabled = busy;
  button.querySelector("span").textContent = busy ? "下書きを考えています…" : "下書きをつくる";
}

function showToast(message) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  document.body.append(toast);
  setTimeout(() => toast.remove(), 3200);
}

function downloadUrl(url, filename) {
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'\"]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]);
}

const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
