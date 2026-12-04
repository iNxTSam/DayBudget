import test from "node:test";
import assert from "node:assert/strict";
import {
  budget,
  duration,
  validateActivity,
  canAddPriority,
  activePriorities,
  review,
  liberatedMinutes,
} from "../src/js/validators.js";
import { demoAccounts } from "../src/js/users.js";

const existingActivity = {
  id: "existente",
  name: "Estudiar",
  date: "2026-12-04",
  start: "08:00",
  end: "10:00",
  category: "Académica",
  priorityId: "p1",
};

test("el presupuesto descuenta sueño y compromisos", () => {
  const summary = budget({
    profile: { sleep: 480 },
    commitments: [{ minutes: 360 }],
  });
  assert.equal(summary.sleep, 480);
  assert.equal(summary.fixed, 360);
  assert.equal(summary.free, 600);
  assert.equal(summary.exceeded, false);
});

test("el presupuesto marca el exceso y no deja minutos negativos", () => {
  const summary = budget({
    profile: { sleep: 1200 },
    commitments: [{ minutes: 300 }],
  });
  assert.equal(summary.free, -60);
  assert.equal(summary.exceeded, true);
  assert.equal(summary.freePct, 0);
});

test("la duración exige una hora final posterior", () => {
  assert.equal(duration("08:00", "09:30"), 90);
  assert.equal(duration("09:00", "09:00"), 0);
  assert.equal(duration("10:00", "09:00"), -60);
  assert.ok(Number.isNaN(duration("", "09:00")));
});

test("una actividad sin nombre se rechaza por RN-02", () => {
  const result = validateActivity({ ...existingActivity, id: "nueva", name: "" }, []);
  assert.equal(result.ok, false);
  assert.equal(result.code, "RN-02");
});

test("un bloque de duración cero se rechaza por RN-03", () => {
  const result = validateActivity(
    { ...existingActivity, id: "nueva", start: "09:00", end: "09:00" },
    []
  );
  assert.equal(result.ok, false);
  assert.equal(result.code, "RN-03");
});

test("un cruce en la misma fecha se rechaza por RN-05", () => {
  const result = validateActivity(
    { ...existingActivity, id: "nueva", start: "09:00", end: "11:00" },
    [existingActivity]
  );
  assert.equal(result.ok, false);
  assert.equal(result.code, "RN-05");
});

test("los bloques contiguos y las fechas distintas se aceptan", () => {
  const contiguous = validateActivity(
    { ...existingActivity, id: "nueva", start: "10:00", end: "11:00" },
    [existingActivity]
  );
  const otherDate = validateActivity(
    { ...existingActivity, id: "nueva", date: "2026-12-05", start: "09:00", end: "11:00" },
    [existingActivity]
  );
  assert.equal(contiguous.ok, true);
  assert.equal(contiguous.minutes, 60);
  assert.equal(otherDate.ok, true);
});

test("el límite de prioridades permite cuatro y bloquea la quinta", () => {
  const active = [{ active: true }, { active: true }, { active: true }];
  assert.equal(canAddPriority(active), true);
  assert.equal(canAddPriority([...active, { active: true }]), false);
  assert.equal(canAddPriority([...active, { active: false }]), true);
  assert.equal(activePriorities([...active, { active: false }]).length, 3);
});

test("la revisión calcula desviación y porcentaje", () => {
  const rows = review(
    [{ id: "p1", name: "Fase 2", goal: 120, active: true }],
    [{ priorityId: "p1", start: "08:00", end: "09:00" }]
  );
  assert.equal(rows[0].planned, 120);
  assert.equal(rows[0].executed, 60);
  assert.equal(rows[0].diff, -60);
  assert.equal(rows[0].pct, 50);
});

test("la auditoría calcula los minutos liberados", () => {
  const activity = { id: "a1", start: "08:00", end: "10:00" };
  assert.equal(liberatedMinutes([activity], { a1: { type: "reducir", target: 60 } }), 60);
  assert.equal(liberatedMinutes([activity], { a1: { type: "eliminar" } }), 120);
  assert.equal(liberatedMinutes([activity], { a1: { type: "mantener" } }), 0);
});

test("existen tres cuentas demo con correos únicos", () => {
  assert.equal(demoAccounts.length, 3);
  assert.equal(new Set(demoAccounts.map((account) => account.email)).size, 3);
});
