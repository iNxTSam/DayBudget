import {
  budget,
  activePriorities,
  categoryTotals,
  review,
  liberatedMinutes,
  sortByStart,
  duration,
  formatMinutes,
  DECISIONS,
  MAX_PRIORITIES,
  MIN_PRIORITIES,
} from "./validators.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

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

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function setText(selector, value) {
  const element = $(selector);
  if (element) element.textContent = value;
}

function renderStatus(state) {
  const summary = budget(state);
  setText("#kpi-disponible", Math.max(0, summary.free).toLocaleString("es-CO"));
  setText("#kpi-disponible-nota", `${Math.round(summary.freePct)} % del día`);
  setText("#kpi-prioridades", `${activePriorities(state.priorities).length} / ${MAX_PRIORITIES}`);
  setText("#kpi-actividades", state.activities.length);

  const sleepSeg = $("#seg-sueno");
  const fixedSeg = $("#seg-fijos");
  const freeSeg = $("#seg-libre");
  if (sleepSeg) sleepSeg.style.width = `${summary.sleepPct}%`;
  if (fixedSeg) fixedSeg.style.width = `${summary.fixedPct}%`;
  if (freeSeg) freeSeg.style.width = `${summary.freePct}%`;

  setText("#legend-sueno", formatMinutes(summary.sleep));
  setText("#legend-fijos", formatMinutes(summary.fixed));
  setText("#legend-libre", formatMinutes(Math.max(0, summary.free)));
}

function renderProfile(state) {
  const name = $("#perfil-nombre");
  const sleep = $("#perfil-sueno");
  if (name && document.activeElement !== name) name.value = state.profile.name || "";
  if (sleep && document.activeElement !== sleep) sleep.value = state.profile.sleep ?? 480;
  const sleepValue = Number(state.profile.sleep) || 0;
  const hours = sleepValue / 60;
  const hoursLabel = Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
  setText("#hint-sueno", `${sleepValue} min equivalen a ${hoursLabel} horas.`);
}

function renderCommitments(state) {
  const list = $("#lista-compromisos");
  if (!list) return;
  list.replaceChildren();

  if (!state.commitments.length) {
    const empty = node("li", "empty", "Aún no hay compromisos fijos registrados.");
    list.append(empty);
  } else {
    state.commitments.forEach((item) => {
      const row = node("li");
      const main = node("div", "item-main");
      main.append(node("span", "item-title", item.name));
      main.append(node("span", "item-meta", `${formatMinutes(item.minutes)} por día`));
      const action = node("button", "item-action", "Eliminar");
      action.type = "button";
      action.dataset.action = "remove-commitment";
      action.dataset.id = item.id;
      row.append(main, action);
      list.append(row);
    });
  }

  const summary = budget(state);
  setText("#total-compromisos", `Total comprometido: ${formatMinutes(summary.fixed)} por día`);
  setText("#calc-sueno", summary.sleep);
  setText("#calc-fijos", summary.fixed);
  setText("#calc-libre", `${Math.max(0, summary.free).toLocaleString("es-CO")} min libres`);
  setText("#chip-sueno", formatMinutes(summary.sleep));
  setText("#chip-fijos", formatMinutes(summary.fixed));
  setText("#chip-libre", formatMinutes(Math.max(0, summary.free)));
  setText(
    "#distribucion-dia",
    `Distribución del día: ${Math.round(summary.sleepPct)} % sueño · ${Math.round(summary.fixedPct)} % fijos · ${Math.round(summary.freePct)} % libre.`
  );
}

function renderPriorities(state) {
  const list = $("#lista-prioridades");
  if (!list) return;
  list.replaceChildren();
  const active = activePriorities(state.priorities);
  const purpose = $("#proposito");
  if (purpose && document.activeElement !== purpose) purpose.value = state.purpose || "";

  if (!active.length) {
    list.append(node("li", "empty", "Todavía no hay prioridades activas."));
  } else {
    active.forEach((item, index) => {
      const row = node("li");
      const main = node("div", "item-main");
      main.append(node("span", "item-title", `P${index + 1} · ${item.name}`));
      main.append(
        node("span", "item-meta", `${item.category} · meta ${formatMinutes(item.goal)}`)
      );
      const action = node("button", "item-action", "Quitar");
      action.type = "button";
      action.dataset.action = "remove-priority";
      action.dataset.id = item.id;
      row.append(main, action);
      list.append(row);
    });
  }

  setText("#contador-prioridades", `${active.length} / ${MAX_PRIORITIES}`);
  const alert = $("#alerta-prioridades");
  if (alert) alert.hidden = active.length < MAX_PRIORITIES;

  const notice = $("#aviso-rn04");
  if (notice) {
    if (active.length >= MAX_PRIORITIES) {
      notice.textContent = "Ya tienes 4 prioridades activas. Desactiva una antes de crear otra (RN-04).";
    } else if (active.length < MIN_PRIORITIES) {
      notice.textContent = `Te faltan ${MIN_PRIORITIES - active.length} prioridad(es) para el mínimo de 2 (RN-04).`;
    } else {
      notice.textContent = "Cumples el rango de 2 a 4 prioridades activas (RN-04).";
    }
  }
}

function renderPriorityOptions(state) {
  const active = activePriorities(state.priorities);
  ["#actividad-prioridad", "#filtro-prioridad"].forEach((selector) => {
    const select = $(selector);
    if (!select) return;
    const current = select.value;
    const first = select.options[0];
    select.replaceChildren(first);
    active.forEach((item, index) => {
      const option = document.createElement("option");
      option.value = item.id;
      option.textContent = `P${index + 1} · ${item.name}`;
      select.append(option);
    });
    if ([...select.options].some((option) => option.value === current)) {
      select.value = current;
    }
  });
}

function renderAgenda(state, filters = {}) {
  const list = $("#lista-actividades");
  if (!list) return;
  list.replaceChildren();

  const filtered = sortByStart(state.activities).filter((item) => {
    if (filters.date && item.date !== filters.date) return false;
    if (filters.category && item.category !== filters.category) return false;
    if (filters.priority && item.priorityId !== filters.priority) return false;
    return true;
  });

  if (!filtered.length) {
    list.append(node("li", "empty", "No hay bloques para los filtros seleccionados."));
    return;
  }

  filtered.forEach((item) => {
    const row = node("li");
    const time = node("span", "activity-time", `${item.start}–${item.end}`);
    const main = node("div", "item-main");
    main.append(node("div", "activity-name", item.name));
    const meta = node("div", "activity-meta", item.category);
    if (item.priorityId) {
      const priority = state.priorities.find((entry) => entry.id === item.priorityId);
      if (priority) {
        const tag = node("span", "tag", priority.name);
        meta.append(" · ");
        meta.append(tag);
      }
    }
    main.append(meta);
    const action = node("button", "item-action", "Eliminar");
    action.type = "button";
    action.dataset.action = "remove-activity";
    action.dataset.id = item.id;
    row.append(time, main, action);
    list.append(row);
  });
}

function renderAudit(state) {
  const container = $("#categorias");
  if (container) {
    container.replaceChildren();
    const totals = categoryTotals(state.activities);
    if (!totals.length) {
      container.append(node("p", "empty", "Registra actividades para ver la distribución por categoría."));
    } else {
      totals.forEach((item) => {
        const card = node("article", "cat");
        card.style.setProperty("--cat-color", CATEGORY_COLORS[item.name] || "#2457a6");
        card.append(node("span", "cat-name", item.name));
        const value = node("p", "cat-value", formatMinutes(item.minutes));
        value.append(node("span", "cat-pct", `${Math.round(item.pct)} %`));
        card.append(value);
        card.append(node("p", "cat-note", CATEGORY_NOTES[item.name] || "Tiempo registrado"));
        const track = node("div", "cat-track");
        const fill = node("span", "cat-fill");
        fill.style.width = `${item.pct}%`;
        track.append(fill);
        card.append(track);
        container.append(card);
      });
    }
  }

  const tbody = $("#auditoria-body");
  if (!tbody) return;
  tbody.replaceChildren();
  const activities = sortByStart(state.activities);

  if (!activities.length) {
    const row = node("tr");
    const cell = node("td", "", "Sin actividades registradas.");
    cell.colSpan = 4;
    row.append(cell);
    tbody.append(row);
    setText("#total-auditado", "Total auditado: 0 min");
    return;
  }

  let total = 0;
  activities.forEach((item) => {
    const minutes = duration(item.start, item.end);
    total += Number.isFinite(minutes) && minutes > 0 ? minutes : 0;
    const decision = state.audit[item.id] || {};
    const row = node("tr");

    row.append(node("td", "", item.name));
    row.append(node("td", "num", formatMinutes(minutes)));

    const decisionCell = node("td");
    const options = node("div", "audit-options");
    Object.entries(DECISIONS).forEach(([value, label]) => {
      const wrapper = node("label");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = `audit-${item.id}`;
      input.value = value;
      input.dataset.id = item.id;
      input.checked = decision.type === value;
      wrapper.append(input, document.createTextNode(label));
      options.append(wrapper);
    });
    decisionCell.append(options);
    row.append(decisionCell);

    const targetCell = node("td");
    const target = document.createElement("input");
    target.type = "number";
    target.min = "1";
    target.className = "audit-target";
    target.dataset.id = item.id;
    target.placeholder = "min";
    target.value = decision.target ?? "";
    target.disabled = decision.type !== "reducir";
    target.setAttribute("aria-label", `Nueva meta para ${item.name}`);
    targetCell.append(target);
    row.append(targetCell);

    tbody.append(row);
  });

  setText("#total-auditado", `Total auditado: ${formatMinutes(total)} · ${activities.length} actividades`);
}

function renderReview(state) {
  const tbody = $("#revision-body");
  const rows = review(state.priorities, state.activities);

  if (tbody) {
    tbody.replaceChildren();
    if (!rows.length) {
      const row = node("tr");
      const cell = node("td", "", "Define prioridades para ver el comparativo.");
      cell.colSpan = 5;
      row.append(cell);
      tbody.append(row);
    } else {
      rows.forEach((item) => {
        const row = node("tr");
        row.append(node("td", "", item.name));
        row.append(node("td", "num", formatMinutes(item.planned)));
        row.append(node("td", "num", formatMinutes(item.executed)));
        const diff = node("td", `num ${item.diff < 0 ? "diff-neg" : item.diff > 0 ? "diff-pos" : ""}`,
          `${item.diff > 0 ? "+" : ""}${item.diff} min`);
        row.append(diff);
        row.append(node("td", "num pct", `${item.pct.toFixed(1)} %`));
        tbody.append(row);
      });
    }
  }

  const planned = rows.reduce((sum, item) => sum + item.planned, 0);
  const executed = rows.reduce((sum, item) => sum + item.executed, 0);
  const freed = liberatedMinutes(state.activities, state.audit);
  setText("#balance-planeado", formatMinutes(planned));
  setText("#balance-ejecutado", formatMinutes(executed));
  setText("#balance-liberados", formatMinutes(freed));
}

function renderAll(state, filters, view) {
  renderStatus(state);
  renderProfile(state);
  renderCommitments(state);
  renderPriorities(state);
  renderPriorityOptions(state);
  renderAgenda(state, filters);
  renderAudit(state);
  renderReview(state);
  if (view) renderStepper(view, state);
}

const VIEW_ORDER = ["presupuesto", "prioridades", "planificador", "auditoria", "revision"];

const VIEW_LABELS = {
  presupuesto: "Presupuesto",
  prioridades: "Prioridades",
  planificador: "Planificador",
  auditoria: "Auditoría",
  revision: "Revisión",
};

function viewCompletion(state) {
  const active = activePriorities(state.priorities).length;
  return {
    presupuesto: Boolean(state.profile.name),
    prioridades: active >= MIN_PRIORITIES,
    planificador: state.activities.length > 0,
    auditoria: Object.keys(state.audit).length > 0,
    revision: state.activities.length > 0 && active >= MIN_PRIORITIES,
  };
}

function renderStepper(currentView, state) {
  const done = viewCompletion(state);
  document.querySelectorAll(".step").forEach((step) => {
    const key = step.dataset.view;
    const current = key === currentView;
    step.classList.toggle("is-current", current);
    step.classList.toggle("is-done", !current && Boolean(done[key]));
    if (current) step.setAttribute("aria-current", "step");
    else step.removeAttribute("aria-current");
  });
  const index = VIEW_ORDER.indexOf(currentView) + 1;
  setText("#step-status", `Paso ${index} de 5 · ${VIEW_LABELS[currentView]}`);
}

let toastTimer = null;

function toast(message, type = "info") {
  const element = $("#toast");
  if (!element) return;
  element.textContent = message;
  element.hidden = false;
  element.className = `toast is-visible${type === "error" ? " is-error" : type === "success" ? " is-success" : ""}`;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    element.classList.remove("is-visible");
    window.setTimeout(() => {
      element.hidden = true;
    }, 220);
  }, 3400);
}

export { VIEW_ORDER, VIEW_LABELS, renderAll, renderAgenda, renderAudit, renderPriorityOptions, renderStepper, toast };
