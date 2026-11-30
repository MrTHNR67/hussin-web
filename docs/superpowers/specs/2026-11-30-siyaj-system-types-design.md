# Siyaj Solar — System Types (On-Grid / Off-Grid) Design

**Date:** 2026-11-30
**Status:** Draft (pending approval)
**Approach chosen:** A — Wizard captures system type + appliances step, inventory persisted.

## Intent & Why

Siyaj currently treats every system as one generic grid-tied PV setup. The user wants to distinguish two real-world cases so the product speaks to each:

1. **On-Grid (مرتبط بفاتورة الكهرباء):** grid-connected systems that offset part of consumption. Siyaj already computes environmental losses (heat/dust/shade) and the money lost. Keep and clarify this path.
2. **Off-Grid (مستقل):** standalone systems (lights, pumps). Siyaj should propose how to *use* the produced energy by attaching household loads (ACs, appliances), compute their consumption via `E = P × t × d`, and estimate the savings vs. the electricity tariff — to motivate getting a solar panel.

The off-grid calculator is framed as a **motivator**: show potential savings to encourage adoption.

## Goals

- Capture `systemType` (`on-grid` | `off-grid`) early in the wizard, before the bill step.
- Provide a persisted **appliance inventory** for off-grid systems with per-device and total consumption/cost.
- Show an off-grid dashboard card: produced energy vs. appliance consumption, surplus/deficit, estimated savings, "how many devices can be powered".
- Keep on-grid behavior unchanged (loss card), but make system type visible in the summary.

## Non-goals

- No battery/storage modeling.
- No real-time load monitoring or hardware integration.
- No changes to server-side monthly assessment logic (optional: expose systemType only).
- No new backend endpoints required; all appliance logic is client-side, persisted in local state.

## Constraints

- Existing wizard uses a fixed `STEPS` array and integer `currentStep` with index-based validation (`currentStep === 0/1/2/3`). Must not break on-grid flow.
- State is persisted to `localStorage` under `siyaj.solarGuardian.v1`; `loadState` merges saved form with `DEFAULT_STATE.form`, so new fields default safely.
- UI strings are Arabic-first with `ui()` bilingual helper.

## Approach (A) details

### Data model

Add to `DEFAULT_STATE.form`:
- `systemType: 'on-grid'` (default on-grid).
- `appliances: []` where each item:
  - `id: string` (crypto.randomUUID or timestamp)
  - `name: string`
  - `powerKw: number` (device power in kW)
  - `hoursPerDay: number`
  - `days: number`
  - (derived) `energyKwh = powerKw * hoursPerDay * days`
  - (derived) `cost = energyKwh * tariffOrPrice`

Normalization in `loadState` already merges `form`, so old saved state gets defaults. Appliances array defaults to `[]`.

### Wizard flow

`STEPS` becomes dynamic based on `systemType`:
- On-grid (4 steps): Environment/Location → Panels → Bill → Confirmation (unchanged).
- Off-grid (5 steps): Environment/Location → Panels → Bill/Tariff → **Appliances** → Confirmation.

Implementation: a function `applyWizardSteps()` sets the module-level `STEPS` array according to `state.form.systemType`, called on load and whenever `systemType` changes. `currentStep` is clamped to `STEPS.length - 1` if it overflows. `nextStep()` uses `STEPS.length - 1` instead of hardcoded `3`.

Step 1 (Panels) gains a `systemType` radio/select field (before bill entry), satisfying "important things before the bill". When changed, steps are recomputed and the wizard resets to step 0 to avoid index drift.

Step 2 (Bill/Tariff): unchanged fields, but for off-grid invoice/consumption are optional and tariff is emphasized (helper text). Validation already allows empty.

Step 3 (Off-grid only — Appliances): new UI:
- Header + description.
- "Produced energy" summary (daily `possibleKwh`, monthly ≈ ×30, or `expectedMonthlyKwh` if provided).
- Appliance table: name, power (kW), hours/day, days, computed kWh, cost.
- Add/remove rows.
- Totals: total appliance kWh, total cost, surplus/deficit vs. produced, estimated savings = `min(produced, consumption) * tariff`.
- "Can power N devices": greedy fit of appliances (sorted by power ascending) into produced energy; show count and remaining kWh.
- Tariff fallback: if no tariff, use `0.025` OMR/kWh and show a note.

Step 4 (Confirmation): unchanged, plus show `systemType` and appliance count (off-grid).

### Dashboard

- On-grid: existing loss card remains; add a small "نوع النظام: مرتبطة بالشبكة" badge.
- Off-grid: new card "استغلال الطاقة (مستقل)":
  - Produced monthly kWh, appliance consumption monthly kWh, surplus/deficit.
  - Estimated savings (OMR).
  - "يمكن تشغيل N جهاز" summary.
  - "تعديل الأحمال" button → opens wizard at appliances step (off-grid) or bill step (on-grid).
- System type badge shown in both.

### Persistence

- `systemType` and `appliances` live in `state.form`, persisted via existing `persist()`.
- `loadState` merge handles migration for old data (defaults applied).

### Validation

- `validateStep()`:
  - Step 0/1 unchanged.
  - Step 2 (bill): unchanged; tariff optional but warned if missing for off-grid savings.
  - Step 3 (appliances, off-grid): each appliance row must have `powerKw > 0`, `hoursPerDay >= 0`, `days >= 0`; name optional. Empty inventory allowed (no-op).
  - Last step (confirmation): unchanged.

### Functions to add/modify

- `DEFAULT_STATE.form`: add `systemType`, `appliances`.
- New: `applyWizardSteps()`, `isOffGrid()`, `applianceEnergy(a)`, `applianceCost(a)`, `totalApplianceEnergy()`, `producedMonthlyKwh()`, `offGridSavings()`, `canPowerCount()`, `renderAppliancesStep()`, `addAppliance()`, `removeAppliance()`, `updateAppliance()`.
- Modify: `STEPS` (let), `renderCurrentStep` (add systemType field in step 1; add appliances branch), `nextStep` (use STEPS.length-1), `validateStep` (add appliances validation), `saveFormField` (recompute steps on systemType change), confirmation summary, dashboard render.

### UI strings

All new labels in Arabic with `ui()` English fallback, consistent with existing patterns.

## Approaches considered

- **B (wizard type only + dashboard appliances):** simpler wizard, but off-grid users manage appliances after completion — less guided. Rejected for weaker onboarding.
- **C (separate planner page):** scope creep and duplicated production logic. Rejected.

## Builder check

A fresh reviewer subagent will read this doc before handover; questions sorted into answered/minor/theirs.

## Decisions (from builder check)

1. **`days` semantics:** `days` = days per month (default 30). Daily consumption = `P × t`; monthly = `P × t × days`. `producedMonthlyKwh()` compares against monthly appliance totals.
2. **Loss card for off-grid:** hidden. Off-grid shows only the "exploitation" card.
3. **System type switch mid-wizard:** preserve bill/tariff/appliance data (do not clear).

Minor calls (agent): greedy ordering by ascending power for "can power N"; monthly multiplier 30; crypto.randomUUID with timestamp fallback.