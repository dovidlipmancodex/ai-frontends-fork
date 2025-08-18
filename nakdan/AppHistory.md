# Dicta Nakdan Pro – App History

This document is a linear, accurate narrative of the Dicta Nakdan Pro front-end development. It consolidates decisions, iterations, feature additions, and bug fixes into a coherent history while preserving precise technical details.

## 1) Vision and Scope

- __Goal__: Provide a scholarly-grade Hebrew morphology and nikud experience in the browser.
- __Key features__:
  - Detailed morphology panel for selected words with binyan, root extraction, affixes, and grammatical features.
  - Manual nikud panel for user overrides with policy controls.
  - Word options popup for nikud variant selection.
  - Vuex-managed state for tokens, selections, overrides, and panel visibility.

## 2) Architecture Overview

- __Framework__: Vue 3 (Options API) + Vuex 4 + Vite 4.
- __Core modules__:
  - UI components: `src/views/NakdanPro.vue`, `src/components/MorphologyPanel.vue`, `src/components/ManualNikudPanel.vue`, `src/components/WordOptionsPopup.vue`.
  - Store: `src/store/index.js`, `src/store/nakdanState.js`, `src/store/nakdanMutations.js`, `src/store/nakdanActions.js`, `src/store/nakdanGetters.js`.
  - Utilities: `src/utils/nikud.js`, `src/utils/morphologyProcessor.js`.
- __API__: Nakdan returns tokens, many with `options` and sometimes morphology as `morphArray: [[bitmask, lexeme], ...]` (bitmask encodes POS, gender, number, person, tense, binyan, affixes, etc.).

## 3) Data Flow (Happy Path)

- User inputs text → `applyNikud` action calls Nakdan → Vuex updates `state.tokens`, `state.processedText`.
- Output words render via `NakdanPro.vue` using `clickableWords`/`processedTextFromTokens`.
- Clicking a word → `handleWordClick(tokenIndex)`:
  - Toggles `WordOptionsPopup` and selects word for analysis via actions `toggleWordOptions`, `selectWordForAnalysis`.
  - `MorphologyPanel` reads `selectedWordToken`, `selectedMorphOptions` to render details.
- Manual overrides:
  - `ManualNikudPanel` opens via `openManualNikud`, edits `overrideTextLocal`, and applies via `applyManualNikudOverride`.
  - Overrides stored in `state.manualOverrides`; `processedTextFromTokens` recomputes output string.

## 4) Major Milestones

### 4.1 Initial Morphology Integration
- Added `morphologyProcessor.js` to decode bitmasks and format human-readable features.
- Introduced rendering of morphology details in `MorphologyPanel.vue`.

### 4.2 Root Extraction Improvements
- Imported `stripDiacritics` from `src/utils/nikud.js`.
- Updated `extractRoot` to strip nikud/taamim before heuristics to improve the reliability of root letters.

### 4.3 UI Enhancements & Usability
- Added chips for affixes, root letters, and badges for feature highlights.
- Added copy buttons for word form and JSON analysis.
- Added label help tooltips and binyan meanings.
- Ensured pointer-events CSS for collapsed panels did not block clicking on words underneath.

### 4.4 Vuex Wiring for Morph Selections
- Actions/mutations: `setSelectedMorphOption`, `SET_SELECTED_MORPH_OPTION` maintain selected morphology option per token.
- Getters: `morphSummariesForOption`, `selectedMorphOptions`, `selectedWordToken` used across panels.

### 4.5 Defensive Rendering for Sparse Morphology Data
- Problem: Many tokens lack `morphArray` or it is empty.
- Fixes in `MorphologyPanel.vue`:
  - Guarded all `.length` checks with `Array.isArray(...)` and falsy checks.
  - Conditional rendering when `selectedWordAnalysis` is null/undefined.
  - Made `rootLetters` a proper computed and return `[]` when no root present.

### 4.6 Manual Nikud Panel – Stability & Editing UX
- Added `isEditing` flag and input `@focus/@blur` handlers to avoid resetting the field mid-typing.
- Guarded watchers (`isOpen`, `selectedWordIndex`, `token`) to not overwrite `overrideTextLocal` while editing.
- Stopped event propagation inside the panel (`@mousedown.stop` at root; `@mousedown.prevent.stop` on palette/action buttons) to prevent accidental close due to outside-click handlers.
- Kept the panel open after apply: removed `commit('SET_MANUAL_NIKUD_OPEN', false)` from `applyManualNikudOverride`.

### 4.7 Word Options Popup
- Displays multiple nikud variants with optional translation/grammar.
- Outside click handling via document `mousedown` closes the popup.
- Provides toolbar actions: open manual nikud, clear manual override.

## 5) Notable Bugs and Their Fixes

- __Crash: reading 'length' of undefined in MorphologyPanel__
  - Cause: template used `.length` on possibly undefined arrays.
  - Fix: `Array.isArray(morphSummaries) && morphSummaries.length > 1` and `featureBadges && featureBadges.length`.

- __Vue warning: `rootLetters` not defined on instance__
  - Cause: `rootLetters` was declared outside the `computed` block.
  - Fix: moved to `computed` and provided safe fallbacks.

- __Manual panel closes on click inside__
  - Causes:
    - Event bubbling to output container (`handleTextClick`) and popup outside-click handlers.
    - Apply action forcibly closed panel.
  - Fixes:
    - Stop propagation on manual panel container and buttons.
    - Remove forced close on apply.
    - Add editing guards to watchers.

- __Collapsed morphology panel blocked clicks__
  - Cause: overlaying element captured pointer events.
  - Fix: CSS `pointer-events: none` when collapsed; enabled on interactive children when expanded.

## 6) Current Behavior (Confirmed)

- Morphology panel renders safely even with tokens lacking `morphArray`.
- Manual nikud editing is stable; clicks and palette operations no longer close the panel.
- Applying manual nikud updates output and keeps panel open.
- Clicking outside word options closes the popup; manual panel clicks do not affect it.

## 7) Store Contract (Summary)

- __State__ (`src/store/nakdanState.js`):
  - `tokens`, `processedText`, `error`, `currentStyle`, `selectedWordIndex`, `selectedTokens`, `selectedMorphOptions`, `manualOverrides`, `manualNikud` (isOpen, preservePolicy), `showWordOptions`.
- __Mutations__ (`src/store/nakdanMutations.js`):
  - `SET_SELECTED_MORPH_OPTION`, `SET_SELECTED_TOKEN_OPTION`, `SET_MANUAL_OVERRIDE`, `CLEAR_MANUAL_OVERRIDE`, `SET_MANUAL_NIKUD_OPEN`, `SET_MANUAL_NIKUD_POLICY`, `SET_PROCESSED_TEXT`, `SAVE_TO_HISTORY`, etc.
- __Actions__ (`src/store/nakdanActions.js`):
  - `applyNikud`, `selectWord`, `selectWordForAnalysis`, `toggleWordOptions`, `openManualNikud`, `closeManualNikud`, `toggleManualNikud`, `applyManualNikudOverride`, `clearManualNikudOverride`, etc.
- __Getters__ (`src/store/nakdanGetters.js`):
  - `selectedWordToken`, `selectedWordIndex`, `selectedMorphOptions`, `clickableWords`, `processedTextFromTokens`, `manualNikudIsOpen`, `manualOverrideForToken`, `morphSummariesForOption`.

## 8) Utilities

- `src/utils/nikud.js`:
  - `stripDiacritics`, `normalizeCombining` used across components to ensure consistent Hebrew combining-mark behavior.
- `src/utils/morphologyProcessor.js`:
  - Bitmask decoding for POS, number, gender, person, tense, binyan, status, prefix/suffix function.
  - `extractRoot` strips diacritics prior to heuristics.

## 9) UX Policies

- __Manual Nikud preserve policy__ (`manualNikud.preservePolicy`):
  - `preserve-on-match`: keep overrides when base letters unchanged across option switches.
  - `always-clear`: clear on switch.
  - `always-preserve`: never clear automatically.

## 10) Open Questions / Future Enhancements

- Fallback UI when `morphArray` is missing: provide friendly message or partial grammar from alternative fields.
- Optional “Apply & Close” button in manual panel.
- More granular binyan/affix explanations and hoverable tooltips.
- Keyboard shortcuts for manual panel open/close and navigation between tokens.

## 11) File References (Key Touchpoints)

- `src/views/NakdanPro.vue` — main view, text I/O, word selection, popups and panels mounting.
- `src/components/MorphologyPanel.vue` — morphology details; guarded rendering; `rootLetters` computed; copy controls.
- `src/components/ManualNikudPanel.vue` — manual editing; editing guards; event propagation fixes; normalization helpers.
- `src/components/WordOptionsPopup.vue` — variant selection; outside-click close; toolbar for manual/clear.
- `src/store/*` — state management and history saving.
- `src/utils/nikud.js` and `src/utils/morphologyProcessor.js` — Hebrew-specific processing.

## 12) Changelog Snapshot (Squashed)

- Add morphology decoding and panel.
- Improve root extraction via diacritics stripping.
- Add UI affordances: chips, tooltips, copy actions.
- Integrate Vuex for option selection and manual overrides.
- Guard morphology panel from missing data.
- Fix collapsed panel pointer events.
- Stabilize Manual Nikud panel (stop propagation, keep open after apply, editing guards).
- Maintain output sync on overrides and save to history.

---

This App History reflects the final, linearized state of development and can serve as the authoritative guide for onboarding, debugging, and future feature planning.
