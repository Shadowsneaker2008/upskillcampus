import { initializeApp } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCh_FYSzNXoE-NyOa-dlvpuS0240efb1hI",
  authDomain: "nexus-team-workspace.firebaseapp.com",
  projectId: "nexus-team-workspace",
  storageBucket: "nexus-team-workspace.firebasestorage.app",
  messagingSenderId: "149622092071",
  appId: "1:149622092071:web:ee0295b75e6d72cf9a3902"
};
const $ = (id) => document.getElementById(id);
const authView = $("auth-view"), appView = $("app-view"), authForm = $("auth-form");
let auth, user, workspaces = [], activeWorkspace = null, tasks = [], creatingAccount = false;
const clock = $("live-clock");
const tickClock = () => { if (clock) clock.textContent = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()); };
tickClock(); setInterval(tickClock, 30000);
const toast = (message) => { $("toast").textContent = message; $("toast").classList.add("show"); setTimeout(() => $("toast").classList.remove("show"), 2600); };
const configReady = !firebaseConfig.apiKey.startsWith("YOUR_");
if (configReady) {
  const firebaseApp = initializeApp(firebaseConfig);
  auth = getAuth(firebaseApp);
  onAuthStateChanged(auth, async (nextUser) => {
    user = nextUser;
    authView.classList.toggle("hidden", !!user);
    appView.classList.toggle("hidden", !user);
    $("signout").classList.toggle("hidden", !user);
    if (user) await loadWorkspaces();
  });
} else {
  toast("Add your Firebase web config in public/app.js to enable sign-in.");
}
const api = async (path, options = {}) => {
  const token = await user.getIdToken();
  const response = await fetch("/api" + path, { ...options, headers: { "Content-Type": "application/json", Authorization: "Bearer " + token, ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
};
$("auth-switch").addEventListener("click", () => {
  creatingAccount = !creatingAccount;
  $("auth-title").textContent = creatingAccount ? "Create your account." : "Sign in to your space.";
  $("auth-subtitle").textContent = creatingAccount ? "Start building a better team rhythm." : "Pick up where your team left off.";
  $("auth-submit").innerHTML = creatingAccount ? 'Create account <span>↗</span>' : 'Continue <span>↗</span>';
  $("switch-copy").textContent = creatingAccount ? "Already have an account?" : "New to NEXUS?";
  $("auth-switch").textContent = creatingAccount ? "Sign in" : "Create account";
});
authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!auth) return toast("Configure Firebase first. See README.md.");
  const email = $("email").value.trim(), password = $("password").value;
  try {
    $("auth-submit").disabled = true;
    if (creatingAccount) await createUserWithEmailAndPassword(auth, email, password);
    else await signInWithEmailAndPassword(auth, email, password);
  } catch (e) { toast(e.message); }
  finally { $("auth-submit").disabled = false; }
});
$("signout").addEventListener("click", () => signOut(auth));
async function loadWorkspaces() {
  try {
    const data = await api("/workspaces"); workspaces = data.workspaces;
    if (!workspaces.length) {
      const name = prompt("Name your first NEXUS workspace:");
      if (name && name.trim()) { const created = await api("/workspaces", { method: "POST", body: JSON.stringify({ name }) }); workspaces = [created.workspace]; }
    }
    renderWorkspaceOptions();
    if (workspaces.length) { activeWorkspace = workspaces[0]; $("workspace-select").value = activeWorkspace.id; await loadTasks(); }
    else { $("workspace-title").textContent = "Create your workspace."; renderBoard([]); }
  } catch (e) { toast(e.message); }
}
function renderWorkspaceOptions() {
  $("workspace-select").innerHTML = workspaces.map(w => '<option value="' + w.id + '">' + escapeHtml(w.name) + '</option>').join("");
}
$("workspace-select").addEventListener("change", async () => { activeWorkspace = workspaces.find(w => w.id === $("workspace-select").value); await loadTasks(); });
$("new-workspace").addEventListener("click", async () => {
  const name = prompt("Workspace name:");
  if (!name || !name.trim()) return;
  try { const data = await api("/workspaces", { method: "POST", body: JSON.stringify({ name }) }); workspaces.push(data.workspace); activeWorkspace = data.workspace; renderWorkspaceOptions(); $("workspace-select").value = activeWorkspace.id; await loadTasks(); toast("Workspace created."); }
  catch (e) { toast(e.message); }
});
$("invite-copy").addEventListener("click", async () => {
  if (!activeWorkspace?.inviteCode) return toast("No invite code available.");
  await navigator.clipboard.writeText(activeWorkspace.inviteCode); toast("Invite code copied: " + activeWorkspace.inviteCode);
});
async function loadTasks() {
  if (!activeWorkspace) return renderBoard([]);
  try { $("workspace-title").textContent = activeWorkspace.name; const data = await api("/workspaces/" + activeWorkspace.id + "/tasks"); tasks = data.tasks; renderBoard(tasks); }
  catch (e) { toast(e.message); }
}
function renderBoard(items) {
  const groups = { todo: [], progress: [], done: [] };
  items.forEach(t => (groups[t.status] || groups.todo).push(t));
  for (const status of Object.keys(groups)) {
    $("list-" + status).innerHTML = groups[status].map(t => '<article class="task-card"><h3>' + escapeHtml(t.title) + '</h3>' + (t.description ? '<p>' + escapeHtml(t.description) + '</p>' : '') + '<div class="task-meta"><span class="priority">' + escapeHtml(t.priority || "medium") + ' priority</span><div class="task-actions"><select aria-label="Change task status" data-status="' + t.id + '"><option value="todo" ' + (t.status === "todo" ? "selected" : "") + '>To do</option><option value="progress" ' + (t.status === "progress" ? "selected" : "") + '>In progress</option><option value="done" ' + (t.status === "done" ? "selected" : "") + '>Done</option></select><button data-delete="' + t.id + '" aria-label="Delete task">✕</button></div></div></article>').join("") || '<div class="empty">Nothing here yet.</div>';
    $("count-" + status).textContent = groups[status].length;
  }
  $("stat-total").textContent = items.length; $("stat-progress").textContent = groups.progress.length; $("stat-done").textContent = groups.done.length;
  document.querySelectorAll("[data-status]").forEach(el => el.addEventListener("change", async () => { try { await api("/workspaces/" + activeWorkspace.id + "/tasks/" + el.dataset.status, { method: "PATCH", body: JSON.stringify({ status: el.value }) }); await loadTasks(); } catch (e) { toast(e.message); } }));
  document.querySelectorAll("[data-delete]").forEach(el => el.addEventListener("click", async () => { if (!confirm("Delete this task?")) return; try { await api("/workspaces/" + activeWorkspace.id + "/tasks/" + el.dataset.delete, { method: "DELETE" }); await loadTasks(); } catch (e) { toast(e.message); } }));
}
$("add-task").addEventListener("click", () => { if (!activeWorkspace) return toast("Create a workspace first."); $("task-dialog").showModal(); });
$("close-dialog").addEventListener("click", () => $("task-dialog").close());
$("task-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    await api("/workspaces/" + activeWorkspace.id + "/tasks", { method: "POST", body: JSON.stringify({ title: $("task-title").value, description: $("task-description").value, priority: $("task-priority").value, status: $("task-status").value }) });
    $("task-dialog").close(); $("task-form").reset(); await loadTasks(); toast("Task added.");
  } catch (e) { toast(e.message); }
});
function escapeHtml(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
