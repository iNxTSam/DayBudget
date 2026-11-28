import { getState, update, resetWeek, uid } from "./state.js";
import {
  validateActivity,
  canAddPriority,
  duration,
  formatMinutes,
  MAX_PRIORITIES,
} from "./validators.js";
import { renderAll, renderAgenda, toast } from "./ui.js";

const $ = (selector) => document.querySelector(selector);
const filters = { date: "", category: "", priority: "" };
let purposeTimer = null;

const todayISO = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

function refresh() {
  renderAll(getState(), filters);
}

function setView(view) {
  document.querySelectorAll(".view").forEach((section) => {
    section.hidden = section.id !== `view-${view}`;
  });
  document.querySelectorAll(".nav-tab").forEach((tab) => {
    const active = tab.dataset.view === view;
    tab.classList.toggle("is-active", active);
    if (active) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
  refresh();
}

function bindNav() {
  document.querySelectorAll(".nav-tab").forEach((tab) => {
    tab.addEventListener("click", () => setView(tab.dataset.view));
  });
  const initial = document.querySelector(".nav-tab.is-active");
  setView(initial ? initial.dataset.view : "presupuesto");
}

function bindProfile() {
  const form = $("#form-perfil");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = $("#perfil-nombre").value.trim();
    const sleep = Number($("#perfil-sueno").value);
    if (!name) {
      toast("Escribe tu nombre para guardar el perfil.", "error");
      $("#perfil-nombre").focus();
      return;
    }
    if (!Number.isFinite(sleep) || sleep < 0 || sleep > 1440) {
      toast("El sueño debe estar entre 0 y 1.440 minutos.", "error");
      $("#perfil-sueno").focus();
      return;
    }
    update((state) => {
      state.profile.name = name;
      state.profile.sleep = sleep;
    });
    refresh();
    toast("Perfil guardado. El saldo se actualizó.", "success");
  });
}

function bindCommitment() {
  const form = $("#form-compromiso");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = $("#compromiso-nombre").value.trim();
    const minutes = Number($("#compromiso-min").value);
    if (!name) {
      toast("Escribe el nombre del compromiso.", "error");
      $("#compromiso-nombre").focus();
      return;
    }
    if (!Number.isFinite(minutes) || minutes <= 0 || minutes > 1440) {
      toast("La duración debe estar entre 1 y 1.440 minutos.", "error");
      $("#compromiso-min").focus();
      return;
    }
    update((state) => {
      state.commitments.push({ id: uid(), name, minutes });
    });
    form.reset();
    refresh();
    $("#compromiso-nombre").focus();
    toast(`Compromiso agregado: ${name} · ${formatMinutes(minutes)}.`, "success");
  });
}

function bindPriority() {
  const form = $("#form-prioridad");
  const purpose = $("#proposito");
  if (purpose) {
    purpose.addEventListener("input", () => {
      window.clearTimeout(purposeTimer);
      purposeTimer = window.setTimeout(() => {
        update((state) => {
          state.purpose = purpose.value;
        });
      }, 250);
    });
  }
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const state = getState();
    if (!canAddPriority(state.priorities)) {
      toast("Ya tienes 4 prioridades activas. Desactiva una antes de crear otra (RN-04).", "error");
      $("#aviso-rn04").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const name = $("#prioridad-nombre").value.trim();
    const category = $("#prioridad-categoria").value;
    const goal = Number($("#prioridad-meta").value);
    if (!name) {
      toast("Escribe el nombre de la prioridad.", "error");
      $("#prioridad-nombre").focus();
      return;
    }
    if (!Number.isFinite(goal) || goal <= 0) {
      toast("La meta semanal debe ser mayor que cero.", "error");
      $("#prioridad-meta").focus();
      return;
    }
    update((draft) => {
      draft.priorities.push({ id: uid(), name, category, goal, active: true });
    });
    form.reset();
    refresh();
    $("#prioridad-nombre").focus();
    toast(`Prioridad registrada: ${name}.`, "success");
  });
}

function updateDurationPreview() {
  const start = $("#actividad-inicio")?.value;
  const end = $("#actividad-fin")?.value;
  const target = $("#duracion-valor");
  if (!target) return;
  const minutes = duration(start, end);
  target.textContent = Number.isFinite(minutes) && minutes > 0
    ? `${start} → ${end} = ${minutes} min`
    : "—";
}

function bindActivity() {
  const form = $("#form-actividad");
  if (!form) return;
  ["#actividad-inicio", "#actividad-fin"].forEach((selector) => {
    const input = $(selector);
    if (input) input.addEventListener("input", updateDurationPreview);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const candidate = {
      id: uid(),
      name: $("#actividad-nombre").value.trim(),
      date: $("#actividad-fecha").value,
      start: $("#actividad-inicio").value,
      end: $("#actividad-fin").value,
      category: $("#actividad-categoria").value,
      priorityId: $("#actividad-prioridad").value,
    };
    const state = getState();
    const result = validateActivity(candidate, state.activities);
    const alert = $("#alerta-cruce");

    if (!result.ok) {
      if (result.code === "RN-05") {
        alert.textContent = `Alerta de colisión (RN-05): ${result.message}`;
        alert.hidden = false;
      } else if (alert) {
        alert.hidden = true;
      }
      toast(result.message, "error");
      return;
    }

    if (alert) alert.hidden = true;
    update((draft) => {
      draft.activities.push(candidate);
    });
    refresh();
    $("#actividad-nombre").value = "";
    $("#actividad-nombre").focus();
    updateDurationPreview();
    toast(`Bloque guardado: ${candidate.name} · ${result.minutes} min.`, "success");
  });
}

function bindFilters() {
  const map = [
    ["#filtro-fecha", "date"],
    ["#filtro-categoria", "category"],
    ["#filtro-prioridad", "priority"],
  ];
  map.forEach(([selector, key]) => {
    const input = $(selector);
    if (!input) return;
    input.addEventListener("change", () => {
      filters[key] = input.value;
      renderAgenda(getState(), filters);
    });
  });
}

function bindLists() {
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const { action, id } = button.dataset;
    if (action === "remove-commitment") {
      update((state) => {
        state.commitments = state.commitments.filter((item) => item.id !== id);
      });
      refresh();
      toast("Compromiso eliminado.", "success");
    }
    if (action === "remove-priority") {
      update((state) => {
        state.priorities = state.priorities.filter((item) => item.id !== id);
        state.activities.forEach((activity) => {
          if (activity.priorityId === id) activity.priorityId = "";
        });
      });
      refresh();
      toast("Prioridad desactivada.", "success");
    }
    if (action === "remove-activity") {
      update((state) => {
        state.activities = state.activities.filter((item) => item.id !== id);
        delete state.audit[id];
      });
      refresh();
      toast("Actividad eliminada.", "success");
    }
  });
}

function bindAudit() {
  const tbody = $("#auditoria-body");
  if (!tbody) return;

  tbody.addEventListener("change", (event) => {
    const target = event.target;
    if (target.matches('input[type="radio"]')) {
      const id = target.dataset.id;
      const type = target.value;
      update((state) => {
        state.audit[id] = { type, target: type === "reducir" ? state.audit[id]?.target ?? null : null };
      });
      const row = target.closest("tr");
      const input = row?.querySelector(".audit-target");
      if (input) {
        input.disabled = type !== "reducir";
        if (type === "reducir") {
          input.value = getState().audit[id]?.target ?? "";
          input.focus();
        } else {
          input.value = "";
        }
      }
    }
    if (target.matches(".audit-target")) {
      const id = target.dataset.id;
      const value = Number(target.value);
      update((state) => {
        state.audit[id] = { ...(state.audit[id] || {}), target: Number.isFinite(value) ? value : null };
      });
    }
  });

  const save = $("#btn-guardar-auditoria");
  if (save) {
    save.addEventListener("click", () => {
      const rows = [...tbody.querySelectorAll('tr')];
      const missing = rows.find((row) => {
        const radio = row.querySelector('input[type="radio"]:checked');
        if (!radio || radio.value !== "reducir") return false;
        const value = Number(row.querySelector(".audit-target")?.value);
        return !Number.isFinite(value) || value <= 0;
      });
      if (missing) {
        const input = missing.querySelector(".audit-target");
        toast("Indica la nueva meta en minutos para la actividad marcada como Reducir (RN-06).", "error");
        input?.focus();
        return;
      }
      refresh();
      toast("Decisiones guardadas. Los minutos liberados aparecen en la revisión.", "success");
    });
  }
}

function bindWeek() {
  const button = $("#btn-nueva-semana");
  if (!button) return;
  button.addEventListener("click", () => {
    const state = getState();
    const total = state.activities.length;
    if (!total) {
      toast("No hay actividades para cerrar.", "error");
      return;
    }
    const confirmed = window.confirm(`Se archivarán ${total} actividades y se reiniciará la semana. ¿Continuar?`);
    if (!confirmed) return;
    resetWeek();
    refresh();
    setView("presupuesto");
    toast("Semana reiniciada. Perfil y prioridades se conservan.", "success");
  });
}

function init() {
  const date = $("#actividad-fecha");
  if (date && !date.value) date.value = todayISO();
  refresh();
  bindNav();
  bindProfile();
  bindCommitment();
  bindPriority();
  bindActivity();
  bindFilters();
  bindLists();
  bindAudit();
  bindWeek();
  updateDurationPreview();
}

init();
