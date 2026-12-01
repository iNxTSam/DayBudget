import { getAppState, updateState, startNewWeek, createId, login, logout, getUser } from "./state.js";
import { demoAccounts } from "./users.js";
import {
  MIN_PRIORITIES,
  activePriorities,
  validateActivity,
  canAddPriority,
  duration,
  formatMinutes,
} from "./validators.js";
import { renderAll, renderAgenda, VIEW_ORDER, toast } from "./ui.js";

const $ = (selector) => document.querySelector(selector);
const agendaFilters = { date: "", category: "", priority: "" };
let activeView = "presupuesto";
let purposeSaveTimer = null;

const getTodayISO = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

function setFieldInvalid(input, value) {
  if (!input) return;
  if (value) input.setAttribute("aria-invalid", "true");
  else input.removeAttribute("aria-invalid");
}

function renderCurrentState() {
  renderAll(getAppState(), agendaFilters);
}

function showView(view, options = {}) {
  const { focus = true, updateHash = true } = options;
  if (!VIEW_ORDER.includes(view)) return;
  activeView = view;
  document.querySelectorAll(".view").forEach((section) => {
    section.hidden = section.id !== `view-${view}`;
  });
  document.querySelectorAll(".nav-tab").forEach((tab) => {
    const active = tab.dataset.view === view;
    tab.classList.toggle("is-active", active);
    if (active) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  });
  renderCurrentState();
  if (updateHash && window.location.hash !== `#${view}`) {
    window.history.pushState(null, "", `#${view}`);
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (focus) {
    const heading = document.getElementById(`titulo-${view}`);
    if (heading) heading.focus({ preventScroll: true });
  }
}

function showLogin() {
  window.history.replaceState(null, "", "#");
  $("#app").hidden = true;
  $("#login").hidden = false;
  $("#site-header").hidden = true;
  $("#site-summary").hidden = true;
  $("#site-footer").hidden = true;
  $("#login-error").hidden = true;
  document.title = "DayBudget · Iniciar sesión";
  $("#login-email").focus();
}

function showApp(session) {
  $("#login").hidden = true;
  $("#app").hidden = false;
  $("#site-header").hidden = false;
  $("#site-summary").hidden = false;
  $("#site-footer").hidden = false;
  $("#user-name").textContent = session.name;
  document.title = `DayBudget · ${session.name}`;
  if (!getAppState().profile.name) {
    updateState((appState) => {
      appState.profile.name = session.name;
    });
  }
  const hashView = window.location.hash.replace("#", "");
  const initial = VIEW_ORDER.includes(hashView) ? hashView : "presupuesto";
  window.history.replaceState(null, "", `#${initial}`);
  showView(initial, { focus: false, updateHash: false });
  window.scrollTo({ top: 0, behavior: "auto" });
}

function bindLoginForm() {
  const demoList = $("#demo-users");
  if (demoList) {
    demoAccounts.forEach((demoAccount) => {
      const listItem = document.createElement("li");
      const demoButton = document.createElement("button");
      demoButton.type = "button";
      demoButton.className = "demo-user";
      demoButton.dataset.email = demoAccount.email;
      demoButton.dataset.password = demoAccount.password;
      const nameLabel = document.createElement("span");
      nameLabel.className = "demo-name";
      nameLabel.textContent = demoAccount.name;
      const emailLabel = document.createElement("span");
      emailLabel.className = "demo-email";
      emailLabel.textContent = `${demoAccount.email} · ${demoAccount.role}`;
      demoButton.append(nameLabel, emailLabel);
      listItem.append(demoButton);
      demoList.append(listItem);
    });

    demoList.addEventListener("click", (event) => {
      const demoButton = event.target.closest(".demo-user");
      if (!demoButton) return;
      $("#login-email").value = demoButton.dataset.email;
      $("#login-password").value = demoButton.dataset.password;
      $("#login-error").hidden = true;
      $("#login-password").focus();
    });
  }

  const loginForm = $("#form-login");
  if (!loginForm) return;
  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = $("#login-email").value.trim();
    const password = $("#login-password").value;
    const loginError = $("#login-error");

    if (!email || !password) {
      loginError.textContent = "Escribe tu correo y tu contraseña.";
      loginError.hidden = false;
      return;
    }

    const authenticatedUser = login(email, password);
    if (!authenticatedUser) {
      loginError.textContent = "Correo o contraseña incorrectos. Prueba con una cuenta de la lista.";
      loginError.hidden = false;
      $("#login-password").select();
      return;
    }

    loginError.hidden = true;
    loginForm.reset();
    showApp(authenticatedUser);
    toast(`Bienvenido, ${authenticatedUser.name}.`, "success");
  });
}

function bindNavigation() {
  document.querySelectorAll("[data-view]").forEach((element) => {
    element.addEventListener("click", () => showView(element.dataset.view));
  });

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-nav]");
    if (!button) return;
    const index = VIEW_ORDER.indexOf(activeView);
    if (button.dataset.nav === "next") showView(VIEW_ORDER[Math.min(index + 1, VIEW_ORDER.length - 1)]);
    if (button.dataset.nav === "prev") showView(VIEW_ORDER[Math.max(index - 1, 0)]);
    if (button.dataset.nav === "restart") showView(VIEW_ORDER[0]);
  });
}

function bindLogoutButton() {
  const button = $("#btn-logout");
  if (!button) return;
  button.addEventListener("click", () => {
    logout();
    showLogin();
    toast("Sesión cerrada. Tus datos quedaron guardados.", "success");
  });
}

function bindProfileForm() {
  const form = $("#form-perfil");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = $("#perfil-nombre").value.trim();
    const sleep = Number($("#perfil-sueno").value);
    setFieldInvalid($("#perfil-nombre"), !name);
    const invalidSleep = !Number.isFinite(sleep) || sleep < 0 || sleep > 1440;
    setFieldInvalid($("#perfil-sueno"), invalidSleep);
    if (!name) {
      toast("Escribe tu nombre para guardar el perfil.", "error");
      $("#perfil-nombre").focus();
      return;
    }
    if (invalidSleep) {
      toast("El sueño debe estar entre 0 y 1.440 minutos.", "error");
      $("#perfil-sueno").focus();
      return;
    }
    updateState((appState) => {
      appState.profile.name = name;
      appState.profile.sleep = sleep;
    });
    renderCurrentState();
    toast("Perfil guardado. El saldo se actualizó.", "success");
  });
}

function bindCommitmentForm() {
  const form = $("#form-compromiso");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = $("#compromiso-nombre").value.trim();
    const minutes = Number($("#compromiso-min").value);
    setFieldInvalid($("#compromiso-nombre"), !name);
    const invalidMinutes = !Number.isFinite(minutes) || minutes <= 0 || minutes > 1440;
    setFieldInvalid($("#compromiso-min"), invalidMinutes);
    if (!name) {
      toast("Escribe el nombre del compromiso.", "error");
      $("#compromiso-nombre").focus();
      return;
    }
    if (invalidMinutes) {
      toast("La duración debe estar entre 1 y 1.440 minutos.", "error");
      $("#compromiso-min").focus();
      return;
    }
    updateState((appState) => {
      appState.commitments.push({ id: createId(), name, minutes });
    });
    form.reset();
    renderCurrentState();
    $("#compromiso-nombre").focus();
    toast(`Compromiso agregado: ${name} · ${formatMinutes(minutes)}.`, "success");
  });
}

function bindPriorityForm() {
  const form = $("#form-prioridad");
  const purpose = $("#proposito");
  if (purpose) {
    purpose.addEventListener("input", () => {
      window.clearTimeout(purposeSaveTimer);
      purposeSaveTimer = window.setTimeout(() => {
        updateState((appState) => {
          appState.purpose = purpose.value;
        });
      }, 250);
    });
  }
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const appState = getAppState();
    if (!canAddPriority(appState.priorities)) {
      toast("Ya tienes 4 prioridades activas. Desactiva una antes de crear otra (RN-04).", "error");
      $("#aviso-rn04").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const name = $("#prioridad-nombre").value.trim();
    const category = $("#prioridad-categoria").value;
    const goal = Number($("#prioridad-meta").value);
    setFieldInvalid($("#prioridad-nombre"), !name);
    const invalidGoal = !Number.isFinite(goal) || goal <= 0;
    setFieldInvalid($("#prioridad-meta"), invalidGoal);
    if (!name) {
      toast("Escribe el nombre de la prioridad.", "error");
      $("#prioridad-nombre").focus();
      return;
    }
    if (invalidGoal) {
      toast("La meta semanal debe ser mayor que cero.", "error");
      $("#prioridad-meta").focus();
      return;
    }
    updateState((draft) => {
      draft.priorities.push({ id: createId(), name, category, goal, active: true });
    });
    form.reset();
    renderCurrentState();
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

function bindActivityForm() {
  const form = $("#form-actividad");
  if (!form) return;
  ["#actividad-inicio", "#actividad-fin"].forEach((selector) => {
    const input = $(selector);
    if (input) input.addEventListener("input", updateDurationPreview);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const activityDraft = {
      id: createId(),
      name: $("#actividad-nombre").value.trim(),
      date: $("#actividad-fecha").value,
      start: $("#actividad-inicio").value,
      end: $("#actividad-fin").value,
      category: $("#actividad-categoria").value,
      priorityId: $("#actividad-prioridad").value,
    };
    const appState = getAppState();
    const validationResult = validateActivity(activityDraft, appState.activities);
    const collisionAlert = $("#alerta-cruce");

    const requiredFields = [$("#actividad-nombre"), $("#actividad-fecha"), $("#actividad-inicio"), $("#actividad-fin")];
    if (validationResult.ok) {
      requiredFields.forEach((input) => setFieldInvalid(input, false));
    }
    if (!validationResult.ok) {
      if (validationResult.code === "RN-02") requiredFields.forEach((input) => setFieldInvalid(input, !input.value.trim()));
      if (validationResult.code === "RN-03") setFieldInvalid($("#actividad-fin"), true);
      if (validationResult.code === "RN-05") {
        setFieldInvalid($("#actividad-inicio"), true);
        setFieldInvalid($("#actividad-fin"), true);
      }
      if (validationResult.code === "RN-05") {
        collisionAlert.textContent = `Alerta de colisión (RN-05): ${validationResult.message}`;
        collisionAlert.hidden = false;
      } else if (collisionAlert) {
        collisionAlert.hidden = true;
      }
      toast(validationResult.message, "error");
      return;
    }

    if (collisionAlert) collisionAlert.hidden = true;
    updateState((draft) => {
      draft.activities.push(activityDraft);
    });
    renderCurrentState();
    $("#actividad-nombre").value = "";
    $("#actividad-nombre").focus();
    updateDurationPreview();
    toast(`Bloque guardado: ${activityDraft.name} · ${validationResult.minutes} min.`, "success");
  });
}

function bindAgendaFilters() {
  const filterBindings = [
    ["#filtro-fecha", "date"],
    ["#filtro-categoria", "category"],
    ["#filtro-prioridad", "priority"],
  ];
  filterBindings.forEach(([selector, filterKey]) => {
    const filterInput = $(selector);
    if (!filterInput) return;
    filterInput.addEventListener("change", () => {
      agendaFilters[filterKey] = filterInput.value;
      renderAgenda(getAppState(), agendaFilters);
    });
  });
}

function bindItemActions() {
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const { action, id } = button.dataset;
    if (action === "remove-commitment") {
      updateState((appState) => {
        appState.commitments = appState.commitments.filter((item) => item.id !== id);
      });
      renderCurrentState();
      toast("Compromiso eliminado.", "success");
    }
    if (action === "remove-priority") {
      const appState = getAppState();
      if (activePriorities(appState.priorities).length === MIN_PRIORITIES) {
        toast("RN-04: deben quedar al menos 2 prioridades activas.", "error");
        return;
      }
      updateState((draft) => {
        draft.priorities = draft.priorities.filter((item) => item.id !== id);
        draft.activities.forEach((activity) => {
          if (activity.priorityId === id) activity.priorityId = "";
        });
      });
      renderCurrentState();
      toast("Prioridad desactivada.", "success");
    }
    if (action === "remove-activity") {
      updateState((appState) => {
        appState.activities = appState.activities.filter((item) => item.id !== id);
        delete appState.audit[id];
      });
      renderCurrentState();
      toast("Actividad eliminada.", "success");
    }
  });
}

function bindAudit() {
  const auditTableBody = $("#auditoria-body");
  if (!auditTableBody) return;

  auditTableBody.addEventListener("change", (event) => {
    const eventTarget = event.target;
    if (eventTarget.matches('input[type="radio"]')) {
      const activityId = eventTarget.dataset.id;
      const decisionType = eventTarget.value;
      updateState((appState) => {
        appState.audit[activityId] = {
          type: decisionType,
          target: decisionType === "reducir" ? appState.audit[activityId]?.target ?? null : null,
        };
      });
      const tableRow = eventTarget.closest("tr");
      const targetInput = tableRow?.querySelector(".audit-target");
      if (targetInput) {
        targetInput.disabled = decisionType !== "reducir";
        if (decisionType === "reducir") {
          targetInput.value = getAppState().audit[activityId]?.target ?? "";
          targetInput.focus();
        } else {
          targetInput.value = "";
        }
      }
    }
    if (eventTarget.matches(".audit-target")) {
      const activityId = eventTarget.dataset.id;
      const targetMinutes = Number(eventTarget.value);
      updateState((appState) => {
        appState.audit[activityId] = {
          ...(appState.audit[activityId] || {}),
          target: Number.isFinite(targetMinutes) ? targetMinutes : null,
        };
      });
    }
  });

  const saveButton = $("#btn-guardar-auditoria");
  if (saveButton) {
    saveButton.addEventListener("click", () => {
      const tableRows = [...auditTableBody.querySelectorAll("tr")];
      const incompleteRow = tableRows.find((rowElement) => {
        const decisionInput = rowElement.querySelector('input[type="radio"]:checked');
        if (!decisionInput || decisionInput.value !== "reducir") return false;
        const targetMinutes = Number(rowElement.querySelector(".audit-target")?.value);
        return !Number.isFinite(targetMinutes) || targetMinutes <= 0;
      });
      if (incompleteRow) {
        const targetInput = incompleteRow.querySelector(".audit-target");
        toast("Indica la nueva meta en minutos para la actividad marcada como Reducir (RN-06).", "error");
        targetInput?.focus();
        return;
      }
      renderCurrentState();
      toast("Decisiones guardadas. Los minutos liberados aparecen en la revisión.", "success");
    });
  }
}

function bindNewWeekButton() {
  const button = $("#btn-nueva-semana");
  if (!button) return;
  button.addEventListener("click", () => {
    const appState = getAppState();
    const activityCount = appState.activities.length;
    if (!activityCount) {
      toast("No hay actividades para cerrar.", "error");
      return;
    }
    const shouldReset = window.confirm(`Se archivarán ${activityCount} actividades y se reiniciará la semana. ¿Continuar?`);
    if (!shouldReset) return;
    startNewWeek();
    renderCurrentState();
    showView("presupuesto");
    toast("Semana reiniciada. Perfil y prioridades se conservan.", "success");
  });
}

function initializeApp() {
  const activityDateInput = $("#actividad-fecha");
  if (activityDateInput && !activityDateInput.value) activityDateInput.value = getTodayISO();
  bindLoginForm();
  bindNavigation();
  bindLogoutButton();
  bindProfileForm();
  bindCommitmentForm();
  bindPriorityForm();
  bindActivityForm();
  bindAgendaFilters();
  bindItemActions();
  bindAudit();
  bindNewWeekButton();
  updateDurationPreview();
  window.addEventListener("popstate", () => {
    const view = window.location.hash.replace("#", "");
    if (VIEW_ORDER.includes(view) && view !== activeView) {
      showView(view, { updateHash: false });
    }
  });
  document.addEventListener("input", (event) => {
    if (event.target.matches("input, select, textarea")) setFieldInvalid(event.target, false);
  }, true);
  const session = getUser();
  if (session) showApp(session);
  else showLogin();
}

initializeApp();
