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
  const startMinutes = toMinutes(start);
  const endMinutes = toMinutes(end);
  if (Number.isNaN(startMinutes) || Number.isNaN(endMinutes)) return NaN;
  return endMinutes - startMinutes;
}

function clampPercentage(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

function budget(state) {
  const sleepMinutes = Math.max(0, Number(state.profile.sleep) || 0);
  const fixedMinutes = state.commitments.reduce(
    (totalMinutes, commitment) => totalMinutes + (Number(commitment.minutes) || 0),
    0
  );
  const freeMinutes = DAY_MINUTES - sleepMinutes - fixedMinutes;
  return {
    sleep: sleepMinutes,
    fixed: fixedMinutes,
    free: freeMinutes,
    exceeded: freeMinutes < 0,
    sleepPct: clampPercentage((sleepMinutes / DAY_MINUTES) * 100),
    fixedPct: clampPercentage((fixedMinutes / DAY_MINUTES) * 100),
    freePct: clampPercentage((freeMinutes / DAY_MINUTES) * 100),
  };
}

function activePriorities(priorities) {
  return priorities.filter((priority) => priority.active !== false);
}

function canAddPriority(priorities) {
  return activePriorities(priorities).length < MAX_PRIORITIES;
}

function validateActivity(candidate, activities) {
  const requiredFields = ["name", "date", "start", "end", "category"];
  const missingFields = requiredFields.filter((field) => !String(candidate[field] || "").trim());
  if (missingFields.length) {
    return { ok: false, code: "RN-02", message: "Completa nombre, fecha, hora inicial, hora final y categoría." };
  }

  const totalMinutes = duration(candidate.start, candidate.end);
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) {
    return { ok: false, code: "RN-03", message: "La hora final debe ser posterior a la hora inicial." };
  }

  const conflictingActivity = activities.find((activity) => {
    if (activity.id === candidate.id) return false;
    if (activity.date !== candidate.date) return false;
    const candidateStart = toMinutes(candidate.start);
    const candidateEnd = toMinutes(candidate.end);
    const activityStart = toMinutes(activity.start);
    const activityEnd = toMinutes(activity.end);
    return candidateStart < activityEnd && candidateEnd > activityStart;
  });

  if (conflictingActivity) {
    return {
      ok: false,
      code: "RN-05",
      message: `El bloque se cruza con «${conflictingActivity.name}» (${conflictingActivity.start}–${conflictingActivity.end}).`,
      collision: conflictingActivity,
    };
  }

  return { ok: true, code: null, message: "", minutes: totalMinutes };
}

function categoryTotals(activities) {
  const minutesByCategory = new Map();
  let totalMinutes = 0;
  activities.forEach((activity) => {
    const activityMinutes = duration(activity.start, activity.end);
    if (!Number.isFinite(activityMinutes) || activityMinutes <= 0) return;
    const categoryName = activity.category || "Sin categoría";
    minutesByCategory.set(categoryName, (minutesByCategory.get(categoryName) || 0) + activityMinutes);
    totalMinutes += activityMinutes;
  });
  return [...minutesByCategory.entries()]
    .map(([name, minutes]) => ({
      name,
      minutes,
      pct: totalMinutes ? clampPercentage((minutes / totalMinutes) * 100) : 0,
    }))
    .sort((first, second) => second.minutes - first.minutes);
}

function review(priorities, activities) {
  return activePriorities(priorities).map((priority) => {
    const planned = Number(priority.goal) || 0;
    const executed = activities
      .filter((activity) => activity.priorityId === priority.id)
      .reduce((totalMinutes, activity) => {
        const activityMinutes = duration(activity.start, activity.end);
        return totalMinutes + (Number.isFinite(activityMinutes) && activityMinutes > 0 ? activityMinutes : 0);
      }, 0);
    const diff = executed - planned;
    const pct = planned > 0 ? (executed / planned) * 100 : 0;
    return { id: priority.id, name: priority.name, planned, executed, diff, pct };
  });
}

function liberatedMinutes(activities, audit) {
  return activities.reduce((liberatedTotal, activity) => {
    const auditDecision = audit[activity.id];
    if (!auditDecision) return liberatedTotal;
    const activityMinutes = duration(activity.start, activity.end);
    if (!Number.isFinite(activityMinutes) || activityMinutes <= 0) return liberatedTotal;
    if (auditDecision.type === "eliminar") return liberatedTotal + activityMinutes;
    if (auditDecision.type === "reducir") {
      const targetMinutes = Number(auditDecision.target);
      if (!Number.isFinite(targetMinutes) || targetMinutes < 0) return liberatedTotal;
      return liberatedTotal + Math.max(0, activityMinutes - targetMinutes);
    }
    return liberatedTotal;
  }, 0);
}

function sortActivitiesByStart(activities) {
  return [...activities].sort((first, second) => {
    if (first.date !== second.date) return first.date.localeCompare(second.date);
    return toMinutes(first.start) - toMinutes(second.start);
  });
}

function formatMinutes(value) {
  const numericValue = Number(value) || 0;
  return `${numericValue.toLocaleString("es-CO")} min`;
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
  sortActivitiesByStart,
  formatMinutes,
};
