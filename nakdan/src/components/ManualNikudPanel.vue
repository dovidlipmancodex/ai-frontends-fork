<template>
  <div class="manual-nikud-panel" v-if="isOpen" @mousedown.stop @click.stop>
    <div class="panel-header">
      <h3>
        <i class="fas fa-pencil-alt"></i>
        ניקוד ידני
      </h3>
      <button class="close-btn" @click="closeManualNikud">×</button>
    </div>

    <div class="panel-body" v-if="selectedWordIndex >= 0 && token">
      <div class="current-word">
        <div class="label">מילה נוכחית</div>
        <div class="word-box">{{ displayTokenText }}</div>
      </div>

      <div class="compose-area">
        <div class="label">עריכה</div>
        <input
          ref="composeInput"
          class="compose-input"
          v-model="overrideTextLocal"
          dir="rtl"
          @keydown="onKeydown"
          @focus="onFocus"
          @blur="onBlur"
        />
        <div class="palette" dir="rtl">
          <button v-for="m in marks" :key="m.key" class="mark" @mousedown.prevent.stop @click.prevent.stop="appendMark(m.char)" :title="m.name">
            {{ m.char }}
          </button>
          <button class="mark clear" @mousedown.prevent.stop @click.prevent.stop="clearMarks">⌫</button>
          <span class="palette-spacer"></span>
          <button class="mark util" @mousedown.prevent.stop @click.prevent.stop="stripAllDiacritics" title="הסר כל ניקוד">הסר ניקוד</button>
          <button class="mark util" @mousedown.prevent.stop @click.prevent.stop="normalizeNow" title="נרמל סימנים">נרמל</button>
        </div>
      </div>

      <div class="actions">
        <button class="btn apply" :disabled="!canApply" @mousedown.prevent.stop @click.prevent.stop="apply">החל ניקוד ידני</button>
        <button class="btn reset" @mousedown.prevent.stop @click.prevent.stop="resetOverride" :disabled="selectedWordIndex < 0">אפס</button>
      </div>

      <div class="policy-row" dir="rtl">
        <label class="policy-label">
          מדיניות שמירת ניקוד ידני בעת החלפת אפשרות:
          <i 
            class="fas fa-info-circle policy-info"
            :title="'שמור אם האותיות זהות: משאיר ניקוד ידני רק אם הכתיב זהה. נקה תמיד: מנקה בכל החלפה. שמור תמיד: הניקוד הידני נשמר תמיד.'"
          ></i>
        </label>
        <select class="policy-select" v-model="policyValue">
          <option value="preserve-on-match">שמור אם האותיות זהות</option>
          <option value="always-clear">נקה תמיד</option>
          <option value="always-preserve">שמור תמיד</option>
        </select>
      </div>

      <div class="hint">טיפ: ניתן לערוך ישירות את התיבה ולשלב אותיות וסימני ניקוד.</div>
      
      <details class="legend">
        <summary>מקרא וקיצורי מקלדת</summary>
        <ul>
          <li><strong>Alt+1..9</strong>: הוספת סימן ניקוד נפוץ (שווא→דגש)</li>
          <li><strong>Alt+0</strong>: מחיקת הסימן האחרון</li>
          <li><strong>הסר ניקוד</strong>: הסרת כל הסימנים מהמילה</li>
          <li><strong>נרמל</strong>: סידור סימנים בסיסי ומניעת כפילויות</li>
        </ul>
      </details>
    </div>

    <div v-else class="empty-state">
      לחץ על מילה בטקסט כדי לערוך ניקוד ידני.
    </div>
  </div>
</template>

<script>
import { mapState, mapGetters, mapActions } from 'vuex';
import { stripDiacritics, normalizeCombining } from '@/utils/nikud';

export default {
  name: 'ManualNikudPanel',
  data() {
    return {
      overrideTextLocal: '',
      isEditing: false
    };
  },
  computed: {
    ...mapState('nakdan', ['selectedWordIndex']),
    ...mapGetters('nakdan', ['selectedWordToken', 'manualNikudIsOpen', 'manualOverrideForToken']),

    isOpen() {
      return this.manualNikudIsOpen;
    },

    token() {
      return this.selectedWordToken;
    },

    displayTokenText() {
      if (!this.token) return '';
      const idx = this.$store.state.nakdan.selectedTokens[this.selectedWordIndex] || 0;
      const opt = this.token.options?.[idx];
      return Array.isArray(opt) ? (opt[0] || '') : '';
    },

    baseText() {
      const v = this.manualOverrideForToken(this.selectedWordIndex);
      return (v != null ? v : this.displayTokenText);
    },

    canApply() {
      const txt = (this.overrideTextLocal != null ? this.overrideTextLocal : this.baseText) || '';
      return txt.trim().length > 0;
    },

    marks() {
      return [
        { key: 'sheva', char: '\u05B0', name: 'שווא' },
        { key: 'hatafSegol', char: '\u05B1', name: 'חטף סגול' },
        { key: 'hatafPatah', char: '\u05B2', name: 'חטף פתח' },
        { key: 'hatafQamats', char: '\u05B3', name: 'חטף קמץ' },
        { key: 'hiriq', char: '\u05B4', name: 'חיריק' },
        { key: 'tsere', char: '\u05B5', name: 'צירי' },
        { key: 'segol', char: '\u05B6', name: 'סגול' },
        { key: 'patah', char: '\u05B7', name: 'פתח' },
        { key: 'qamats', char: '\u05B8', name: 'קמץ' },
        { key: 'holam', char: '\u05B9', name: 'חולם' },
        { key: 'qubuts', char: '\u05BB', name: 'קובוץ' },
        { key: 'dagesh', char: '\u05BC', name: 'דגש' },
        { key: 'shuruq', char: 'ו\u05BC', name: 'שורוק (וו + דגש)' },
        { key: 'rafe', char: '\u05BF', name: 'רפה' },
        { key: 'mapiq', char: '\u05BC', name: 'מפיק (דגש)' }
      ];
    },

    policyValue: {
      get() {
        return this.$store.state.nakdan.manualNikud?.preservePolicy || 'preserve-on-match';
      },
      set(val) {
        this.setManualNikudPolicy(val);
      }
    }
  },
  methods: {
    ...mapActions('nakdan', ['closeManualNikud', 'applyManualNikudOverride', 'clearManualNikudOverride', 'setManualNikudPolicy']),
    onFocus() {
      this.isEditing = true;
    },
    onBlur() {
      // small delay to allow click handlers to run without instantly resetting
      setTimeout(() => { this.isEditing = false; }, 0);
    },

    appendMark(char) {
      this.insertAtCaret(char);
    },
    clearMarks() {
      const s = this.overrideTextLocal || this.baseText || '';
      this.overrideTextLocal = s.slice(0, -1);
    },
    stripAllDiacritics() {
      const s = (this.overrideTextLocal || this.baseText || '');
      const stripped = stripDiacritics(s);
      this.overrideTextLocal = stripped;
      this.$nextTick(this.focusComposeEnd);
    },
    normalizeNow() {
      const s = (this.overrideTextLocal || this.baseText || '');
      this.overrideTextLocal = normalizeCombining(s);
      this.$nextTick(this.focusComposeEnd);
    },
    resetOverride() {
      if (this.selectedWordIndex >= 0) {
        this.clearManualNikudOverride(this.selectedWordIndex);
        this.$nextTick(() => {
          this.overrideTextLocal = this.baseText || '';
          this.focusComposeEnd();
        });
      }
    },
    apply() {
      if (!this.canApply) return;
      const text = (this.overrideTextLocal || '').trim();
      this.applyManualNikudOverride({ tokenIndex: this.selectedWordIndex, overrideText: text });
    }
    ,
    onKeydown(e) {
      if (e.altKey) {
        const map = {
          '1': '\u05B0', // sheva
          '2': '\u05B4', // hiriq
          '3': '\u05B5', // tsere
          '4': '\u05B6', // segol
          '5': '\u05B7', // patah
          '6': '\u05B8', // qamats
          '7': '\u05B9', // holam
          '8': '\u05BB', // qubuts
          '9': '\u05BC', // dagesh
          '0': ''
        };
        const ch = map[e.key];
        if (ch !== undefined) {
          e.preventDefault();
          if (ch) this.insertAtCaret(ch);
          else this.clearMarks();
        }
      }
    },
    insertAtCaret(text) {
      const input = this.$refs.composeInput;
      const current = (this.overrideTextLocal != null ? this.overrideTextLocal : (this.baseText || ''));
      if (input && typeof input.selectionStart === 'number') {
        const start = input.selectionStart;
        const end = input.selectionEnd;
        const before = current.slice(0, start);
        const after = current.slice(end);
        let next = before + text + after;
        // Optionally apply lightweight normalization around insertion
        next = normalizeCombining(next);
        this.overrideTextLocal = next;
        this.$nextTick(() => {
          const pos = start + text.length;
          input.setSelectionRange(pos, pos);
          input.focus();
        });
      } else {
        let next = current + text;
        next = normalizeCombining(next);
        this.overrideTextLocal = next;
        this.$nextTick(this.focusComposeEnd);
      }
    },
    focusComposeEnd() {
      const input = this.$refs.composeInput;
      if (input) {
        const len = (this.overrideTextLocal || '').length;
        input.setSelectionRange(len, len);
        input.focus();
      }
    },
    // Proxy to shared utility (kept for backward compatibility within component)
    normalizeHebrewCombining(str) {
      return normalizeCombining(str);
    }
  }
  ,
  watch: {
    isOpen(newVal) {
      if (newVal) {
        // initialize only if not actively editing or value differs from base
        const base = this.baseText || '';
        if (!this.isEditing && this.overrideTextLocal !== base) {
          this.overrideTextLocal = base;
          this.$nextTick(this.focusComposeEnd);
        }
      }
    },
    selectedWordIndex() {
      const base = this.baseText || '';
      if (!this.isEditing || document.activeElement !== this.$refs.composeInput) {
        this.overrideTextLocal = base;
        this.$nextTick(this.focusComposeEnd);
      }
    },
    token() {
      const base = this.baseText || '';
      if (!this.isEditing || document.activeElement !== this.$refs.composeInput) {
        this.overrideTextLocal = base;
        this.$nextTick(this.focusComposeEnd);
      }
    }
  },
  mounted() {
    if (this.isOpen) {
      const base = this.baseText || '';
      if (this.overrideTextLocal !== base) {
        this.overrideTextLocal = base;
        this.$nextTick(this.focusComposeEnd);
      }
    }
  }
};
</script>

<style scoped>
.manual-nikud-panel {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #ffffff;
  border-top: 1px solid #e0e0e0;
  box-shadow: 0 -4px 12px rgba(0,0,0,0.06);
  z-index: 1100; /* above morphology panel (1000) */
  direction: rtl;
  max-height: 48vh;
  overflow-y: auto;
}
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #f0f0f0;
}
.panel-header h3 { margin: 0; font-size: 1.05rem; }
.close-btn { background: none; border: none; font-size: 1.4rem; cursor: pointer; }
.panel-body { padding: 0.75rem 1rem; }
.label { font-weight: 600; color: #424242; margin-bottom: 0.25rem; }
.word-box { background: #f7f7f7; border: 1px solid #eee; padding: 0.5rem 0.75rem; border-radius: 6px; font-size: 1.2rem; }
.compose-area { margin-top: 0.75rem; }
.compose-input { width: 100%; padding: 0.5rem 0.75rem; border: 1px solid #e0e0e0; border-radius: 6px; font-size: 1.1rem; }
.palette { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 0.5rem; }
.mark { padding: 6px 10px; border: 1px solid #e0e0e0; background: #fff; border-radius: 6px; cursor: pointer; }
.mark.clear { color: #c62828; border-color: #ffcdd2; }
.actions { margin-top: 0.75rem; display: flex; justify-content: flex-start; gap: 0.5rem; }
.btn.apply { background: #42b983; color: #fff; border: none; border-radius: 6px; padding: 0.5rem 0.9rem; cursor: pointer; }
.empty-state { padding: 1rem; color: #757575; }
</style>
