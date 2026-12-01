const DAY_MINUTES = 1440;
const MAX_PRIORITIES = 4;
const MIN_PRIORITIES = 2;

const DECISIONS = {
  mantener: "Mantener",
  reducir: "Reducir",
  eliminar: "Eliminar",
};

function toMinutes(value) {
  if (typeof value !== "string" || !/^\d{1,2}:\d{2}$/.test(value)) return NaN;
  const [hours, minutes] = value.split(":").map(Number);
  if (hours > 23 || minutes > 59) return NaN;
  return hours * 60 + minutes;
}

function duration(start, end) {
  const from = toMinutes(start);
  const to = toMinutes(end);
  if (Number.isNaN(from) || Number.isNaN(to)) return NaN;
  return to - from;
}

function clampPct(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

function budget(state) {
  const sleep = Math.max(0, Number(state.profile.sleep) || 0);
  const fixed = state.commitments.reduce((total, item) => total + (Number(item.minutes) || 0), 0);
  const free = DAY_MINUTES - sleep - fixed;
  return {
    sleep,
    fixed,
    free,
    exceeded: free < 0,
    sleepPct: clampPct((sleep / DAY_MINUTES) * 100),
    fixedPct: clampPct((fixed / DAY_MINUTES) * 100),
    freePct: clampPct((free / DAY_MINUTES) * 100),
  };
}

function activePriorities(priorities) {
  return priorities.filter((item) => item.active !== false);
}

function canAddPriority(priorities) {
  return activePriorities(priorities).length < MAX_PRIORITIES;
}

function validateActivity(candidate, activities) {
  const required = ["name", "date", "start", "end", "category"];
  const missing = required.filter((field) => !String(candidate[field] || "").trim());
  if (missing.length) {
    return { ok: false, code: "RN-02", message: "Completa nombre, fecha, hora inicial, hora final y categoría." };
  }

  const total = duration(candidate.start, candidate.end);
  if (!Number.isFinite(total) || total <= 0) {
    return { ok: false, code: "RN-03", message: "La hora final debe ser posterior a la hora inicial." };
  }

  const collision = activities.find((item) => {
    if (item.id === candidate.id) return false;
    if (item.date !== candidate.date) return false;
    const start = toMinutes(candidate.start);
    const end = toMinutes(candidate.end);
    const otherStart = toMinutes(item.start);
    const otherEnd = toMinutes(item.end);
    return start < otherEnd && end > otherStart;
  });

  if (collision) {
    return {
      ok: false,
      code: "RN-05",
      message: `El bloque se cruza con «${collision.name}» (${collision.start}–${collision.end}).`,
      collision,
    };
  }

  return { ok: true, code: null, message: "", minutes: total };
}

function categoryTotals(activities) {
  const totals = new Map();
  let total = 0;
  activities.forEach((item) => {
    const minutes = duration(item.start, item.end);
    if (!Number.isFinite(minutes) || minutes <= 0) return;
    const key = item.category || "Sin categoría";
    totals.set(key, (totals.get(key) || 0) + minutes);
    total += minutes;
  });
  return [...totals.entries()]
    .map(([name, minutes]) => ({
      name,
      minutes,
      pct: total ? clampPct((minutes / total) * 100) : 0,
    }))
    .sort((a, b) => b.minutes - a.minutes);
}

function review(priorities, activities) {
  return activePriorities(priorities).map((priority) => {
    const planned = Number(priority.goal) || 0;
    const executed = activities
      .filter((item) => item.priorityId === priority.id)
      .reduce((sum, item) => {
        const minutes = duration(item.start, item.end);
        return sum + (Number.isFinite(minutes) && minutes > 0 ? minutes : 0);
      }, 0);
    const diff = executed - planned;
    const pct = planned > 0 ? (executed / planned) * 100 : 0;
    return { id: priority.id, name: priority.name, planned, executed, diff, pct };
  });
}

function liberatedMinutes(activities, audit) {
  return activities.reduce((total, item) => {
    const decision = audit[item.id];
    if (!decision) return total;
    const minutes = duration(item.start, item.end);
    if (!Number.isFinite(minutes) || minutes <= 0) return total;
    if (decision.type === "eliminar") return total + minutes;
    if (decision.type === "reducir") {
      const target = Number(decision.target);
      if (!Number.isFinite(target) || target < 0) return total;
      return total + Math.max(0, minutes - target);
    }
    return total;
  }, 0);
}

function sortByStart(activities) {
  return [...activities].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return toMinutes(a.start) - toMinutes(b.start);
  });
}

function formatMinutes(value) {
  const number = Number(value) || 0;
  return `${number.toLocaleString("es-CO")} min`;
}

export {
  DAY_MINUTES,
  MAX_PRIORITIES,
  MIN_PRIORITIES,
  DECISIONS,
  toMinutes,
  duration,
  budget,
  activePriorities,
  canAddPriority,
  validateActivity,
  categoryTotals,
  review,
  liberatedMinutes,
  sortByStart,
  formatMinutes,
};
