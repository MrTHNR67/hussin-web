# Siyaj Solar — System Types (On-Grid / Off-Grid) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Split solar systems into On-Grid and Off-Grid types, with a persisted appliance inventory and savings calculator for Off-Grid, to motivate solar adoption.

**Architecture:** Client-side classification and appliance logic in `public/app.js`, persisted in existing `state.form` (localStorage). Wizard steps become dynamic based on `systemType`. No new backend endpoints. Off-Grid hides the environmental-loss card and shows an exploitation card.

**Tech Stack:** Vanilla JS (classic script), HTML, CSS, localStorage state, Node `node:test` for server tests (unchanged).

**Spec:** `docs/superpowers/specs/2026-11-30-siyaj-system-types-design.md`

## Global Constraints

- Arabic-first UI strings with `ui(ar, en)` bilingual fallback.
- Default `systemType = 'on-grid'`; `appliances = []`.
- `days` = days per month (default 30); daily consumption = `P × t`; monthly = `P × t × days`.
- Preserve bill/tariff/appliance data when switching system type.
- Hide environmental-loss card for Off-Grid.
- Existing node tests (`npm test`) must still pass; no new server endpoints.
- Classic script (no ES modules) — all functions global.

## Review Focus

Inputs/conditions the spec implies but no task's tests exercise (frontend has no automated tests; verify manually in browser):

1. Switching system type mid-wizard with a fully filled form — must not lose data and must not leave `currentStep` out of range.
2. Off-Grid with zero appliances — dashboard card and wizard step must render without NaN/Infinity and show "add devices".
3. Off-Grid with tariff = 0 and no fallback bill — savings show 0 with a note, not NaN.
4. Appliance with `days = 0` or `hoursPerDay = 0` — energy 0, no division by zero in "can power N".
5. On-Grid regression — wizard still 4 steps, loss card still renders, confirmation summary unchanged shape.

---

### Task 1: Data model additions

**Files:**
- Modify: `public/app.js` (DEFAULT_STATE.form ~line 307, normalizeState ~line 438)

**Interfaces:**
- Produces: `state.form.systemType` ('on-grid'|'off-grid'), `state.form.appliances` (array of `{id,name,powerKw,hoursPerDay,days}`).

- [ ] **Step 1:** Add `systemType: 'on-grid'` and `appliances: []` to `DEFAULT_STATE.form` object.
- [ ] **Step 2:** In `normalizeState`, ensure `form.systemType` defaults to 'on-grid' if missing/invalid, and `form.appliances` coerces to `[]` if not an array.
- [ ] **Step 3:** Verify by reloading the app in browser — no console errors; old saved state still loads.
- [ ] **Step 4:** Commit.

```bash
git add public/app.js
git commit -m "feat: add systemType and appliances to form state"
```

---

### Task 2: Dynamic wizard steps

**Files:**
- Modify: `public/app.js` (STEPS const ~line 4, nextStep ~line 1198, renderRail uses STEPS.length)

**Interfaces:**
- Consumes: `state.form.systemType`.
- Produces: `STEPS` (mutable let), `applyWizardSteps()`, `isOffGrid()`.

- [ ] **Step 1:** Change `const STEPS` to `let STEPS` and initialize via `applyWizardSteps()` after `state` is loaded (module init).
- [ ] **Step 2:** Implement `isOffGrid()` returning `state.form.systemType === 'off-grid'`.
- [ ] **Step 3:** Implement `applyWizardSteps()`:
  - on-grid: 4 steps (existing titles).
  - off-grid: 5 steps (insert "الأحمال/الأجهزة" as step 3, confirmation becomes step 4).
  - clamp `currentStep` to `STEPS.length - 1` if overflow.
- [ ] **Step 4:** Update `nextStep()`: replace `if (currentStep < 3)` with `if (currentStep < STEPS.length - 1)`.
- [ ] **Step 5:** Update `form-hint` condition `currentStep === 3` → `currentStep === STEPS.length - 1`.
- [ ] **Step 6:** Call `applyWizardSteps()` after state init, account switch/reset handlers.
- [ ] **Step 7:** Verify in browser: on-grid shows 4 steps; manually set systemType off-grid (via console) shows 5 steps and rail updates.
- [ ] **Step 8:** Commit.

```bash
git add public/app.js
git commit -m "feat: make wizard steps dynamic by system type"
```

---

### Task 3: System type selector in Step 1

**Files:**
- Modify: `public/app.js` (renderCurrentStep step 1 branch ~line 1065, saveFormField ~line 901)

**Interfaces:**
- Consumes: `selectField`, `saveFormField`.
- Produces: `systemType` field binding.

- [ ] **Step 1:** Add a `selectField('نوع النظام', 'systemType', [['on-grid','مرتبط بالشبكة (On-Grid)'], ['off-grid','مستقل (Off-Grid)']])` in Step 1 render, near panelType.
- [ ] **Step 2:** In `saveFormField`, when `key === 'systemType'`: call `applyWizardSteps()`, reset `currentStep = 0`, then persist + renderCurrentStep.
- [ ] **Step 3:** Ensure `systemType` is included in confirmation summary (Task 6).
- [ ] **Step 4:** Verify in browser: changing type in step 1 resets to step 0 and step count changes; data preserved.
- [ ] **Step 5:** Commit.

```bash
git add public/app.js
git commit -m "feat: add system type selector to wizard step 1"
```

---

### Task 4: Appliance helper functions

**Files:**
- Modify: `public/app.js` (add helpers near calculateLoss ~line 1530)

**Interfaces:**
- Produces: `applianceEnergy(a)`, `applianceCost(a, price)`, `totalApplianceEnergy()`, `producedMonthlyKwh()`, `offGridSavings()`, `canPowerCount()`, `newAppliance()`.

- [ ] **Step 1:** Implement `newAppliance()` returning `{id: crypto.randomUUID?.() || Date.now()+'-'+Math.random(), name:'', powerKw:'', hoursPerDay:'', days:30}`.
- [ ] **Step 2:** Implement `applianceEnergy(a)` = `Number(a.powerKw||0) * Number(a.hoursPerDay||0) * Number(a.days||0)` (0 if any NaN).
- [ ] **Step 3:** Implement `applianceCost(a, price)` = `applianceEnergy(a) * (price || 0)`.
- [ ] **Step 4:** Implement `producedMonthlyKwh()` = `state.form.expectedMonthlyKwh ? Number(...) : (possibleKwh() * 30)` where `possibleKwh()` reuses existing daily calc.
- [ ] **Step 5:** Implement `totalApplianceEnergy()` = sum of `applianceEnergy`.
- [ ] **Step 6:** Implement `offGridSavings()` = `Math.min(producedMonthlyKwh(), totalApplianceEnergy()) * price`.
- [ ] **Step 7:** Implement `canPowerCount()` = greedy fit: sort appliances by powerKw asc, accumulate daily energy (`powerKw*hoursPerDay`) until exceeding daily produced (`possibleKwh()`), return count.
- [ ] **Step 8:** Verify helpers via browser console (no NaN on empty).
- [ ] **Step 9:** Commit.

```bash
git add public/app.js
git commit -m "feat: add off-grid appliance calculation helpers"
```

---

### Task 5: Appliances wizard step (Off-Grid only)

**Files:**
- Modify: `public/app.js` (renderCurrentStep: add branch for off-grid step 3; validateStep: add appliances validation; event binding for add/remove/update)

**Interfaces:**
- Consumes: `newAppliance`, `applianceEnergy`, `applianceCost`, helpers, `totalApplianceEnergy`, `producedMonthlyKwh`, `offGridSavings`, `canPowerCount`, `price` (existing fallback).
- Produces: appliance inventory UI bound to `state.form.appliances`.

- [ ] **Step 1:** Add render branch `else if (isOffGrid() && currentStep === 3)` rendering:
  - produced energy summary (daily + monthly).
  - appliance table rows with inputs (name, powerKw, hoursPerDay, days) + computed kWh/cost + remove button.
  - "إضافة جهاز" button.
  - totals card: total kWh, total cost, surplus/deficit, savings, "يمكن تشغيل N جهاز".
  - tariff note if tariff missing.
- [ ] **Step 2:** Bind add/remove/update handlers after render (reuse saveFormField pattern; add `data-appliance-*` attributes).
- [ ] **Step 3:** Add validation in `validateStep()`: for each appliance, if powerKw present must be >0; hoursPerDay/days >=0. Empty inventory allowed.
- [ ] **Step 4:** Ensure `saveFormField` re-renders appliances step on edits (currentStep === 3 or last? use `isOffGrid() && currentStep === 3`).
- [ ] **Step 5:** Verify in browser: add 3 devices, totals update, remove works, no NaN.
- [ ] **Step 6:** Commit.

```bash
git add public/app.js
git commit -m "feat: add appliances inventory wizard step for off-grid"
```

---

### Task 6: Confirmation step summary

**Files:**
- Modify: `public/app.js` (confirmation branch ~line 1093)

**Interfaces:**
- Consumes: `state.form.systemType`, `state.form.appliances`.

- [ ] **Step 1:** Add "نوع النظام" row to confirmation summary.
- [ ] **Step 2:** If off-grid, add "عدد الأجهزة" row with count.
- [ ] **Step 3:** Verify in browser.
- [ ] **Step 4:** Commit.

```bash
git add public/app.js
git commit -m "feat: show system type and appliance count in confirmation"
```

---

### Task 7: Dashboard updates

**Files:**
- Modify: `public/index.html` (dashboard grid — add off-grid card container)
- Modify: `public/app.js` (renderDashboard ~line 1887 — conditional off-grid card + system type badge; hide loss card for off-grid)

**Interfaces:**
- Consumes: helpers from Task 4, `isOffGrid()`, `openWizard()`.

- [ ] **Step 1:** Add `#off-grid-card` container in dashboard HTML (hidden by default).
- [ ] **Step 2:** In `renderDashboard`, toggle visibility of environmental-loss card vs off-grid card based on `isOffGrid()`.
- [ ] **Step 3:** Render off-grid card: produced monthly, appliance consumption, surplus/deficit, savings, "يمكن تشغيل N جهاز", "تعديل الأحمال" button → `openWizard(isOffGrid() ? 3 : 2)`.
- [ ] **Step 4:** Add system type badge to system summary card.
- [ ] **Step 5:** Verify in browser: on-grid shows loss card; off-grid shows exploitation card; edit button opens wizard at correct step.
- [ ] **Step 6:** Commit.

```bash
git add public/index.html public/app.js
git commit -m "feat: add off-grid exploitation card to dashboard"
```

---

### Task 8: Verification & polish

**Files:**
- Modify: (none new) — run tests, manual checks.

- [ ] **Step 1:** Run `npm test` — all existing tests pass.
- [ ] **Step 2:** Manual browser smoke test covering Review Focus items 1–5.
- [ ] **Step 3:** Check console for errors on both on-grid and off-grid flows.
- [ ] **Step 4:** Final commit (if any cleanup).

---

## Self-review checklist (done)

- Spec coverage: systemType capture (T3), appliances inventory (T5), persistence (T1), dashboard card (T7), hide loss card (T7), savings formula (T4), confirmation (T6), dynamic steps (T2). All covered.
- Type consistency: helper names consistent across tasks.
- Review Focus: 5 items listed; manual verification in T8.