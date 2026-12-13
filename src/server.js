require("dotenv").config();
const express = require("express");
const cors = require("cors");
const admin = require("firebase-admin");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "../public")));

let db;
try {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT is missing. Copy .env.example to .env and configure Firebase.");
  const serviceAccount = JSON.parse(raw);
  if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  db = admin.firestore();
} catch (error) {
  console.error("Firebase setup:", error.message);
}

const requireUser = async (req, res, next) => {
  try {
    if (!db) return res.status(503).json({ error: "Server Firebase is not configured yet." });
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) return res.status(401).json({ error: "Sign in to continue." });
    req.user = await admin.auth().verifyIdToken(token);
    next();
  } catch {
    res.status(401).json({ error: "Your session has expired. Please sign in again." });
  }
};
const clean = (value, max = 160) => String(value || "").trim().slice(0, max);
const workspaceRef = (id) => db.collection("workspaces").doc(id);
const memberRef = (workspaceId, uid) => workspaceRef(workspaceId).collection("members").doc(uid);

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "NEXUS API", firebaseReady: Boolean(db) }));
app.use("/api", requireUser);

app.post("/api/workspaces", async (req, res) => {
  try {
    const name = clean(req.body.name, 60);
    if (!name) return res.status(400).json({ error: "Workspace name is required." });
    const ref = db.collection("workspaces").doc();
    const inviteCode = Math.random().toString(36).slice(2, 8).toUpperCase();
    await ref.set({ name, ownerId: req.user.uid, inviteCode, createdAt: admin.firestore.FieldValue.serverTimestamp() });
    await memberRef(ref.id, req.user.uid).set({ uid: req.user.uid, email: req.user.email || "", role: "owner", joinedAt: admin.firestore.FieldValue.serverTimestamp() });
    res.status(201).json({ workspace: { id: ref.id, name, inviteCode, role: "owner" } });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post("/api/workspaces/join", async (req, res) => {
  try {
    const code = clean(req.body.inviteCode, 12).toUpperCase();
    const snap = await db.collection("workspaces").where("inviteCode", "==", code).limit(1).get();
    if (snap.empty) return res.status(404).json({ error: "That invite code was not found." });
    const doc = snap.docs[0];
    await memberRef(doc.id, req.user.uid).set({ uid: req.user.uid, email: req.user.email || "", role: "member", joinedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    res.json({ workspace: { id: doc.id, name: doc.data().name, inviteCode: code, role: "member" } });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get("/api/workspaces", async (req, res) => {
  try {
    const memberships = await db.collectionGroup("members").where("uid", "==", req.user.uid).get();
    const workspaces = await Promise.all(memberships.docs.map(async m => {
      const ws = await workspaceRef(m.ref.parent.parent.id).get();
      return ws.exists ? { id: ws.id, name: ws.data().name, inviteCode: ws.data().inviteCode, role: m.data().role } : null;
    }));
    res.json({ workspaces: workspaces.filter(Boolean) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

const checkMember = async (workspaceId, uid) => {
  const snap = await memberRef(workspaceId, uid).get();
  return snap.exists;
};
app.get("/api/workspaces/:id/tasks", async (req, res) => {
  try {
    if (!(await checkMember(req.params.id, req.user.uid))) return res.status(403).json({ error: "You are not a member of this workspace." });
    const snap = await workspaceRef(req.params.id).collection("tasks").orderBy("createdAt", "desc").get();
    res.json({ tasks: snap.docs.map(d => ({ id: d.id, ...d.data() })) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.post("/api/workspaces/:id/tasks", async (req, res) => {
  try {
    if (!(await checkMember(req.params.id, req.user.uid))) return res.status(403).json({ error: "You are not a member of this workspace." });
    const title = clean(req.body.title, 120);
    if (!title) return res.status(400).json({ error: "Task title is required." });
    const status = ["todo", "progress", "done"].includes(req.body.status) ? req.body.status : "todo";
    const priority = ["low", "medium", "high"].includes(req.body.priority) ? req.body.priority : "medium";
    const ref = await workspaceRef(req.params.id).collection("tasks").add({
      title, description: clean(req.body.description, 500), status, priority,
      createdBy: req.user.uid, createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    res.status(201).json({ task: { id: ref.id, title, description: clean(req.body.description, 500), status, priority } });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.patch("/api/workspaces/:id/tasks/:taskId", async (req, res) => {
  try {
    if (!(await checkMember(req.params.id, req.user.uid))) return res.status(403).json({ error: "Not a workspace member." });
    const patch = {};
    if (["todo", "progress", "done"].includes(req.body.status)) patch.status = req.body.status;
    if (["low", "medium", "high"].includes(req.body.priority)) patch.priority = req.body.priority;
    if (typeof req.body.title === "string") patch.title = clean(req.body.title, 120);
    if (!Object.keys(patch).length) return res.status(400).json({ error: "No valid changes supplied." });
    await workspaceRef(req.params.id).collection("tasks").doc(req.params.taskId).update(patch);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.delete("/api/workspaces/:id/tasks/:taskId", async (req, res) => {
  try {
    if (!(await checkMember(req.params.id, req.user.uid))) return res.status(403).json({ error: "Not a workspace member." });
    await workspaceRef(req.params.id).collection("tasks").doc(req.params.taskId).delete();
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`NEXUS server running at http://localhost:${port}`));
