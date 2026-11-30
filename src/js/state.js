import { demoUsers } from "./users.js";

const SESSION_KEY = "daybudget_session";
const STORAGE_PREFIX = "daybudget_v1";

const defaultState = () => ({
  profile: { name: "", sleep: 480 },
  commitments: [],
  purpose: "",
  priorities: [],
  activities: [],
  audit: {},
});

const uid = () => Math.random().toString(36).slice(2, 10);

const readSession = () => {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const user = JSON.parse(raw);
    if (!user || !user.id) return null;
    return { id: user.id, name: user.name, email: user.email };
  } catch (error) {
    return null;
  }
};

let currentUser = readSession();

const storageKey = () => (currentUser ? `${STORAGE_PREFIX}_${currentUser.id}` : STORAGE_PREFIX);

function load() {
  const base = defaultState();
  try {
    const raw = localStorage.getItem(storageKey());
    if (!raw) return base;
    const data = JSON.parse(raw);
    return {
      ...base,
      ...data,
      profile: { ...base.profile, ...(data.profile || {}) },
      commitments: Array.isArray(data.commitments) ? data.commitments : [],
      priorities: Array.isArray(data.priorities) ? data.priorities : [],
      activities: Array.isArray(data.activities) ? data.activities : [],
      audit: data.audit && typeof data.audit === "object" ? data.audit : {},
    };
  } catch (error) {
    return base;
  }
}

let state = currentUser ? load() : defaultState();

function save() {
  try {
    localStorage.setItem(storageKey(), JSON.stringify(state));
    return true;
  } catch (error) {
    return false;
  }
}

function login(email, password) {
  const normalized = String(email || "").trim().toLowerCase();
  const user = demoUsers.find(
    (item) => item.email.toLowerCase() === normalized && item.password === password
  );
  if (!user) return null;
  currentUser = { id: user.id, name: user.name, email: user.email };
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(currentUser));
  } catch (error) {
    return currentUser;
  }
  state = load();
  return currentUser;
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
  currentUser = null;
  state = defaultState();
}

function getUser() {
  return currentUser;
}

function getState() {
  return state;
}

function update(mutator) {
  mutator(state);
  save();
  return state;
}

function resetWeek() {
  state.activities = [];
  state.audit = {};
  save();
  return state;
}

export {
  SESSION_KEY,
  STORAGE_PREFIX,
  defaultState,
  uid,
  login,
  logout,
  getUser,
  getState,
  update,
  save,
  resetWeek,
};
