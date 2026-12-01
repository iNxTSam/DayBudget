import {
  budget,
  activePriorities,
  categoryTotals,
  review,
  liberatedMinutes,
  sortActivitiesByStart,
  duration,
  formatMinutes,
  DECISIONS,
  MAX_PRIORITIES,
  MIN_PRIORITIES,
} from "./validators.js";

const $ = (selector, root = document) => root.querySelector(selector);

const CATEGORY_NOTES = {
  Académica: "Aporta a tus prioridades académicas",
  Laboral: "Aporta a tus prioridades laborales",
  Personal: "Tiempo personal y descanso",
  Ocio: "Candidata a reducir o eliminar",
};

const CATEGORY_COLORS = {
  Académica: "#2457a6",
  Laboral: "#173b73",
  Personal: "#247a57",
  Ocio: "#a76500",
};

function createNode(tag, className, text) {
  const createdElement = document.createElement(tag);
  if (className) createdElement.className = className;
  if (text !== undefined) createdElement.textContent = text;
  return createdElement;
}

function setTextContent(selector, value) {
  const targetElement = $(selector);
  if (targetElement) targetElement.textContent = value;
}

function renderDailySummary(appState) {
  const budgetSummary = budget(appState);
  setTextContent("#kpi-disponible", Math.max(0, budgetSummary.free).toLocaleString("es-CO"));
  setTextContent("#kpi-disponible-nota", `${Math.round(budgetSummary.freePct)} % del día`);
  const availableCard = $(".kpi-highlight");
  if (availableCard) availableCard.classList.toggle("is-alert", Boolean(budgetSummary.exceeded));
  setTextContent("#kpi-prioridades", `${activePriorities(appState.priorities).length} / ${MAX_PRIORITIES}`);
  setTextContent("#kpi-actividades", appState.activities.length);

  const sleepSegment = $("#seg-sueno");
  const fixedSegment = $("#seg-fijos");
  const freeSegment = $("#seg-libre");
  if (sleepSegment) sleepSegment.style.width = `${budgetSummary.sleepPct}%`;
  if (fixedSegment) fixedSegment.style.width = `${budgetSummary.fixedPct}%`;
  if (freeSegment) freeSegment.style.width = `${budgetSummary.freePct}%`;

  setTextContent("#legend-sueno", formatMinutes(budgetSummary.sleep));
  setTextContent("#legend-fijos", formatMinutes(budgetSummary.fixed));
  setTextContent("#legend-libre", formatMinutes(Math.max(0, budgetSummary.free)));
}

function renderProfileForm(appState) {
  const name = $("#perfil-nombre");
  const sleep = $("#perfil-sueno");
  if (name && document.activeElement !== name) name.value = appState.profile.name || "";
  if (sleep && document.activeElement !== sleep) sleep.value = appState.profile.sleep ?? 480;
  const sleepValue = Number(appState.profile.sleep) || 0;
  const hours = sleepValue / 60;
  const hoursLabel = Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
  setTextContent("#hint-sueno", `${sleepValue} min equivalen a ${hoursLabel} horas.`);
}

function renderCommitmentList(appState) {
  const commitmentList = $("#lista-compromisos");
  if (!commitmentList) return;
  commitmentList.replaceChildren();

  if (!appState.commitments.length) {
    const emptyMessage = createNode("li", "empty", "Aún no hay compromisos fijos registrados.");
    commitmentList.append(emptyMessage);
  } else {
    appState.commitments.forEach((commitment) => {
      const rowElement = createNode("li");
      const details = createNode("div", "item-main");
      details.append(createNode("span", "item-title", commitment.name));
      details.append(createNode("span", "item-meta", `${formatMinutes(commitment.minutes)} por día`));
      const removeButton = createNode("button", "item-action", "Eliminar");
      removeButton.type = "button";
      removeButton.dataset.action = "remove-commitment";
      removeButton.dataset.id = commitment.id;
      rowElement.append(details, removeButton);
      commitmentList.append(rowElement);
    });
  }

  const budgetSummary = budget(appState);
  setTextContent("#total-compromisos", `Total comprometido: ${formatMinutes(budgetSummary.fixed)} por día`);
  setTextContent("#calc-sueno", budgetSummary.sleep);
  setTextContent("#calc-fijos", budgetSummary.fixed);
  setTextContent("#calc-libre", `${Math.max(0, budgetSummary.free).toLocaleString("es-CO")} min libres`);
  setTextContent("#chip-sueno", formatMinutes(budgetSummary.sleep));
  setTextContent("#chip-fijos", formatMinutes(budgetSummary.fixed));
  setTextContent("#chip-libre", formatMinutes(Math.max(0, budgetSummary.free)));
  setTextContent(
    "#distribucion-dia",
    `Distribución del día: ${Math.round(budgetSummary.sleepPct)} % sueño · ${Math.round(budgetSummary.fixedPct)} % fijos · ${Math.round(budgetSummary.freePct)} % libre.`
  );
}

function renderPriorityList(appState) {
  const priorityList = $("#lista-prioridades");
  if (!priorityList) return;
  priorityList.replaceChildren();
  const activePrioritiesList = activePriorities(appState.priorities);
  const purposeInput = $("#proposito");
  if (purposeInput && document.activeElement !== purposeInput) purposeInput.value = appState.purpose || "";

  if (!activePrioritiesList.length) {
    priorityList.append(createNode("li", "empty", "Todavía no hay prioridades activas."));
  } else {
    activePrioritiesList.forEach((priority, index) => {
      const rowElement = createNode("li");
      const details = createNode("div", "item-main");
      details.append(createNode("span", "item-title", `P${index + 1} · ${priority.name}`));
      details.append(
        createNode("span", "item-meta", `${priority.category} · meta ${formatMinutes(priority.goal)}`)
      );
      const removeButton = createNode("button", "item-action", "Quitar");
      removeButton.type = "button";
      removeButton.dataset.action = "remove-priority";
      removeButton.dataset.id = priority.id;
      rowElement.append(details, removeButton);
      priorityList.append(rowElement);
    });
  }

  setTextContent("#contador-prioridades", `${activePrioritiesList.length} / ${MAX_PRIORITIES}`);
  const limitAlert = $("#alerta-prioridades");
  if (limitAlert) limitAlert.hidden = activePrioritiesList.length < MAX_PRIORITIES;

  const rangeNotice = $("#aviso-rn04");
  if (rangeNotice) {
    if (activePrioritiesList.length >= MAX_PRIORITIES) {
      rangeNotice.textContent = "Ya tienes 4 prioridades activas. Desactiva una antes de crear otra (RN-04).";
    } else if (activePrioritiesList.length < MIN_PRIORITIES) {
      rangeNotice.textContent = `Te faltan ${MIN_PRIORITIES - activePrioritiesList.length} prioridad(es) para el mínimo de 2 (RN-04).`;
    } else {
      rangeNotice.textContent = "Cumples el rango de 2 a 4 prioridades activas (RN-04).";
    }
  }
}

function renderPrioritySelects(appState) {
  const activePrioritiesList = activePriorities(appState.priorities);
  ["#actividad-prioridad", "#filtro-prioridad"].forEach((selector) => {
    const selectElement = $(selector);
    if (!selectElement) return;
    const currentValue = selectElement.value;
    const placeholderOption = selectElement.options[0];
    selectElement.replaceChildren(placeholderOption);
    activePrioritiesList.forEach((priority, index) => {
      const option = document.createElement("option");
      option.value = priority.id;
      option.textContent = `P${index + 1} · ${priority.name}`;
      selectElement.append(option);
    });
    if ([...selectElement.options].some((option) => option.value === currentValue)) {
      selectElement.value = currentValue;
    }
  });
}

function renderAgenda(appState, agendaFilters = {}) {
  const activityList = $("#lista-actividades");
  if (!activityList) return;
  activityList.replaceChildren();

  const visibleActivities = sortActivitiesByStart(appState.activities).filter((activity) => {
    if (agendaFilters.date && activity.date !== agendaFilters.date) return false;
    if (agendaFilters.category && activity.category !== agendaFilters.category) return false;
    if (agendaFilters.priority && activity.priorityId !== agendaFilters.priority) return false;
    return true;
  });

  if (!visibleActivities.length) {
    activityList.append(createNode("li", "empty", "No hay bloques para los filtros seleccionados."));
    return;
  }

  visibleActivities.forEach((activity) => {
    const rowElement = createNode("li");
    const timeLabel = createNode("span", "activity-time", `${activity.start}–${activity.end}`);
    const details = createNode("div", "item-main");
    details.append(createNode("div", "activity-name", activity.name));
    const metadata = createNode("div", "activity-meta", activity.category);
    if (activity.priorityId) {
      const priority = appState.priorities.find((entry) => entry.id === activity.priorityId);
      if (priority) {
        const priorityTag = createNode("span", "tag", priority.name);
        metadata.append(" · ");
        metadata.append(priorityTag);
      }
    }
    details.append(metadata);
    const removeButton = createNode("button", "item-action", "Eliminar");
    removeButton.type = "button";
    removeButton.dataset.action = "remove-activity";
    removeButton.dataset.id = activity.id;
    rowElement.append(timeLabel, details, removeButton);
    activityList.append(rowElement);
  });
}

function renderAuditBoard(appState) {
  const categoryContainer = $("#categorias");
  if (categoryContainer) {
    categoryContainer.replaceChildren();
    const categorySummary = categoryTotals(appState.activities);
    if (!categorySummary.length) {
      categoryContainer.append(createNode("p", "empty", "Registra actividades para ver la distribución por categoría."));
    } else {
      categorySummary.forEach((category) => {
        const categoryCard = createNode("article", "cat");
        categoryCard.style.setProperty("--cat-color", CATEGORY_COLORS[category.name] || "#2457a6");
        categoryCard.append(createNode("span", "cat-name", category.name));
        const categoryValue = createNode("p", "cat-value", formatMinutes(category.minutes));
        categoryValue.append(createNode("span", "cat-pct", `${Math.round(category.pct)} %`));
        categoryCard.append(categoryValue);
        categoryCard.append(createNode("p", "cat-note", CATEGORY_NOTES[category.name] || "Tiempo registrado"));
        const progressTrack = createNode("div", "cat-track");
        const progressFill = createNode("span", "cat-fill");
        progressFill.style.width = `${category.pct}%`;
        progressTrack.append(progressFill);
        categoryCard.append(progressTrack);
        categoryContainer.append(categoryCard);
      });
    }
  }

  const auditTableBody = $("#auditoria-body");
  if (!auditTableBody) return;
  auditTableBody.replaceChildren();
  const activities = sortActivitiesByStart(appState.activities);

  if (!activities.length) {
    const rowElement = createNode("tr");
    const emptyCell = createNode("td", "", "Sin actividades registradas.");
    emptyCell.colSpan = 4;
    rowElement.append(emptyCell);
    auditTableBody.append(rowElement);
    setTextContent("#total-auditado", "Total auditado: 0 min");
    return;
  }

  let totalAuditedMinutes = 0;
  activities.forEach((activity) => {
    const activityMinutes = duration(activity.start, activity.end);
    totalAuditedMinutes += Number.isFinite(activityMinutes) && activityMinutes > 0 ? activityMinutes : 0;
    const auditDecision = appState.audit[activity.id] || {};
    const rowElement = createNode("tr");

    rowElement.append(createNode("td", "", activity.name));
    rowElement.append(createNode("td", "num", formatMinutes(activityMinutes)));

    const decisionCell = createNode("td");
    const decisionOptions = createNode("div", "audit-options");
    Object.entries(DECISIONS).forEach(([decisionType, decisionLabel]) => {
      const optionLabel = createNode("label");
      const decisionInput = document.createElement("input");
      decisionInput.type = "radio";
      decisionInput.name = `audit-${activity.id}`;
      decisionInput.value = decisionType;
      decisionInput.dataset.id = activity.id;
      decisionInput.checked = auditDecision.type === decisionType;
      optionLabel.append(decisionInput, document.createTextNode(decisionLabel));
      decisionOptions.append(optionLabel);
    });
    decisionCell.append(decisionOptions);
    rowElement.append(decisionCell);

    const targetCell = createNode("td");
    const targetInput = document.createElement("input");
    targetInput.type = "number";
    targetInput.min = "1";
    targetInput.className = "audit-target";
    targetInput.dataset.id = activity.id;
    targetInput.placeholder = "min";
    targetInput.value = auditDecision.target ?? "";
    targetInput.disabled = auditDecision.type !== "reducir";
    targetInput.setAttribute("aria-label", `Nueva meta para ${activity.name}`);
    targetCell.append(targetInput);
    rowElement.append(targetCell);

    auditTableBody.append(rowElement);
  });

  setTextContent("#total-auditado", `Total auditado: ${formatMinutes(totalAuditedMinutes)} · ${activities.length} actividades`);
}

function renderWeeklyReview(appState) {
  const reviewTableBody = $("#revision-body");
  const reviewRows = review(appState.priorities, appState.activities);

  if (reviewTableBody) {
    reviewTableBody.replaceChildren();
    if (!reviewRows.length) {
      const rowElement = createNode("tr");
      const emptyCell = createNode("td", "", "Define prioridades para ver el comparativo.");
      emptyCell.colSpan = 5;
      rowElement.append(emptyCell);
      reviewTableBody.append(rowElement);
    } else {
      reviewRows.forEach((priorityReview) => {
        const rowElement = createNode("tr");
        rowElement.append(createNode("td", "", priorityReview.name));
        rowElement.append(createNode("td", "num", formatMinutes(priorityReview.planned)));
        rowElement.append(createNode("td", "num", formatMinutes(priorityReview.executed)));
        const differenceCell = createNode(
          "td",
          `num ${priorityReview.diff < 0 ? "diff-neg" : priorityReview.diff > 0 ? "diff-pos" : ""}`,
          `${priorityReview.diff > 0 ? "+" : ""}${priorityReview.diff} min`
        );
        rowElement.append(differenceCell);
        rowElement.append(createNode("td", "num pct", `${priorityReview.pct.toFixed(1)} %`));
        reviewTableBody.append(rowElement);
      });
    }
  }

  const plannedTotal = reviewRows.reduce((totalMinutes, priorityReview) => totalMinutes + priorityReview.planned, 0);
  const executedTotal = reviewRows.reduce((totalMinutes, priorityReview) => totalMinutes + priorityReview.executed, 0);
  const liberatedTotal = liberatedMinutes(appState.activities, appState.audit);
  setTextContent("#balance-planeado", formatMinutes(plannedTotal));
  setTextContent("#balance-ejecutado", formatMinutes(executedTotal));
  setTextContent("#balance-liberados", formatMinutes(liberatedTotal));
}

function renderAll(appState, agendaFilters) {
  renderDailySummary(appState);
  renderProfileForm(appState);
  renderCommitmentList(appState);
  renderPriorityList(appState);
  renderPrioritySelects(appState);
  renderAgenda(appState, agendaFilters);
  renderAuditBoard(appState);
  renderWeeklyReview(appState);
}

const VIEW_ORDER = ["presupuesto", "prioridades", "planificador", "auditoria", "revision"];

let toastTimer = null;

function toast(message, type = "info") {
  const toastElement = $("#toast");
  if (!toastElement) return;
  toastElement.textContent = message;
  toastElement.hidden = false;
  toastElement.className = `toast is-visible${type === "error" ? " is-error" : type === "success" ? " is-success" : ""}`;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastElement.classList.remove("is-visible");
    window.setTimeout(() => {
      toastElement.hidden = true;
    }, 220);
  }, 3400);
}

export { VIEW_ORDER, renderAll, renderAgenda, toast };
