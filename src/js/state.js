import { demoAccounts } from "./users.js";

const SESSION_KEY = "daybudget_session";
const STORAGE_PREFIX = "daybudget_v1";

const createDefaultState = () => ({
  profile: { name: "", sleep: 480 },
  commitments: [],
  purpose: "",
  priorities: [],
  activities: [],
  audit: {},
});

const createId = () => Math.random().toString(36).slice(2, 10);

const readStoredSession = () => {
  try {
    const serializedSession = localStorage.getItem(SESSION_KEY);
    if (!serializedSession) return null;
    const session = JSON.parse(serializedSession);
    if (!session || !session.id) return null;
    return { id: session.id, name: session.name, email: session.email };
  } catch {
    return null;
  }
};

let sessionUser = readStoredSession();

const getStorageKey = () => (sessionUser ? `${STORAGE_PREFIX}_${sessionUser.id}` : STORAGE_PREFIX);

function loadState() {
  const defaults = createDefaultState();
  try {
    const serializedState = localStorage.getItem(getStorageKey());
    if (!serializedState) return defaults;
    const storedState = JSON.parse(serializedState);
    return {
      ...defaults,
      ...storedState,
      profile: { ...defaults.profile, ...(storedState.profile || {}) },
      commitments: Array.isArray(storedState.commitments) ? storedState.commitments : [],
      priorities: Array.isArray(storedState.priorities) ? storedState.priorities : [],
      activities: Array.isArray(storedState.activities) ? storedState.activities : [],
      audit: storedState.audit && typeof storedState.audit === "object" ? storedState.audit : {},
    };
  } catch {
    return defaults;
  }
}

let appState = sessionUser ? loadState() : createDefaultState();

function persistState() {
  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(appState));
    return true;
  } catch {
    return false;
  }
}

function login(email, password) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const account = demoAccounts.find(
    (candidate) => candidate.email.toLowerCase() === normalizedEmail && candidate.password === password
  );
  if (!account) return null;
  sessionUser = { id: account.id, name: account.name, email: account.email };
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
  } catch {
    return sessionUser;
  }
  appState = loadState();
  return sessionUser;
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
  sessionUser = null;
  appState = createDefaultState();
}

function getUser() {
  return sessionUser;
}

function getAppState() {
  return appState;
}

function updateState(applyChanges) {
  applyChanges(appState);
  persistState();
  return appState;
}

function startNewWeek() {
  appState.activities = [];
  appState.audit = {};
  persistState();
  return appState;
}

export {
  SESSION_KEY,
  STORAGE_PREFIX,
  createDefaultState,
  createId,
  login,
  logout,
  getUser,
  getAppState,
  updateState,
  persistState,
  startNewWeek,
};
