const STORAGE_KEY = "daybudget_v1";

const defaultState = () => ({
  profile: { name: "", sleep: 480 },
  commitments: [],
  purpose: "",
  priorities: [],
  activities: [],
  audit: {},
});

const uid = () => Math.random().toString(36).slice(2, 10);

function load() {
  const base = defaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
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

let state = load();

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    return false;
  }
  return true;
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

export { STORAGE_KEY, defaultState, uid, getState, update, save, resetWeek };
