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
const cosmos = $("nexus-cosmos");
if (cosmos && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const ctx = cosmos.getContext("2d"); let width=0,height=0,dpr=1,stars=[];
  const resizeCosmos=()=>{dpr=Math.min(window.devicePixelRatio||1,2);width=window.innerWidth;height=window.innerHeight;cosmos.width=width*dpr;cosmos.height=height*dpr;cosmos.style.width=width+"px";cosmos.style.height=height+"px";ctx.setTransform(dpr,0,0,dpr,0,0);stars=Array.from({length:Math.min(105,Math.floor(width*height/14500))},()=>({x:Math.random()*width,y:Math.random()*height,r:Math.random()*1.25+.25,a:Math.random()*.55+.12,s:Math.random()*.22+.04,p:Math.random()*Math.PI*2}));};
  resizeCosmos();window.addEventListener("resize",resizeCosmos,{passive:true});
  let frame=0;const drawCosmos=()=>{ctx.clearRect(0,0,width,height);for(const s of stars){s.p+=.012; s.y-=s.s;if(s.y< -3){s.y=height+3;s.x=Math.random()*width;}const alpha=s.a*(.65+.35*Math.sin(s.p));ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fillStyle="rgba(190,197,255,"+alpha+")";ctx.fill();}frame=requestAnimationFrame(drawCosmos);};drawCosmos();
}
window.addEventListener("pointermove",e=>{document.documentElement.style.setProperty("--spot-x",e.clientX+"px");document.documentElement.style.setProperty("--spot-y",e.clientY+"px");},{passive:true});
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

/* NEXUS // command palette, search and invite flow */
const joinDialog=$("join-dialog"),commandDialog=$("command-dialog"),searchInput=$("task-search");
$("join-workspace").addEventListener("click",()=>joinDialog.showModal());
$("close-join").addEventListener("click",()=>joinDialog.close());
$("join-form").addEventListener("submit",async event=>{event.preventDefault();const inviteCode=$("invite-code").value.trim().toUpperCase();try{const data=await api("/workspaces/join",{method:"POST",body:JSON.stringify({inviteCode})});if(!workspaces.some(w=>w.id===data.workspace.id))workspaces.push(data.workspace);activeWorkspace=data.workspace;renderWorkspaceOptions();$("workspace-select").value=activeWorkspace.id;joinDialog.close();$("join-form").reset();await loadTasks();toast("Welcome to "+data.workspace.name+".");}catch(e){toast(e.message);}});
function filterTasks(query){const q=query.trim().toLowerCase();document.querySelectorAll(".task-card").forEach(card=>{const match=!q||card.textContent.toLowerCase().includes(q);card.classList.toggle("search-hidden",!match);card.classList.toggle("search-match",!!q&&match);});document.querySelectorAll(".task-list").forEach(list=>{const visible=[...list.querySelectorAll(".task-card")].filter(card=>!card.classList.contains("search-hidden"));let empty=list.querySelector(".search-empty");if(q&&!visible.length){if(!empty){empty=document.createElement("div");empty.className="empty search-empty";empty.textContent="No matching tasks.";list.append(empty);}}else empty?.remove();});}
searchInput.addEventListener("input",()=>filterTasks(searchInput.value));
const openCommands=()=>{commandDialog.showModal();$("command-input").value="";filterCommands("");$("command-input").focus();};
function filterCommands(q){document.querySelectorAll("[data-command]").forEach(btn=>btn.hidden=!btn.textContent.toLowerCase().includes(q.toLowerCase()));}
$("command-input").addEventListener("input",e=>filterCommands(e.target.value));
$("command-list").addEventListener("click",e=>{const btn=e.target.closest("[data-command]");if(!btn)return;const command=btn.dataset.command;commandDialog.close();if(command==="new-task")$("add-task").click();if(command==="new-workspace")$("new-workspace").click();if(command==="join")joinDialog.showModal();if(command==="search"){searchInput.focus();searchInput.scrollIntoView({behavior:"smooth",block:"center"});}});
document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();if(!appView.classList.contains("hidden"))openCommands();}if(e.key==="/"&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&!appView.classList.contains("hidden")){e.preventDefault();searchInput.focus();}if(e.key==="Escape"){if(commandDialog.open)commandDialog.close();if(joinDialog.open)joinDialog.close();}});

/* NEXUS // cinematic intro lifecycle */
const cinematicIntro=$("cinematic-intro");
if(cinematicIntro){
  const finishIntro=()=>{cinematicIntro.classList.add("is-skipping");cinematicIntro.addEventListener("animationend",()=>cinematicIntro.remove(),{once:true});};
  $("intro-skip").addEventListener("click",finishIntro);
  cinematicIntro.addEventListener("animationend",event=>{if(event.animationName==="introCurtain")cinematicIntro.remove();});
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)finishIntro();
}
