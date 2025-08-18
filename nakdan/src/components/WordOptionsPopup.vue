<template>
  <div v-if="show" class="word-options-popup" @click.stop>
    <div class="word-options-content">
      <div class="word-options-header">
        <h3>
          Word Options
          <span v-if="manualOverrideActive" class="manual-override-badge" title="ניקוד ידני פעיל">
            <i class="fas fa-pencil-alt"></i> ניקוד ידני
          </span>
        </h3>
        <button @click="handleClose" class="close-button">&times;</button>
      </div>
      <div v-if="token" class="options-list">
        <div 
          v-for="(option, index) in token.options" 
          :key="index"
          class="option-item"
          :class="{ 'selected': isSelected(index) }"
          @click="handleOptionClick(index)"
        >
          <div class="option-text">{{ formatOption(option[0]) }}</div>
          <div v-if="option[1] || option[2]" class="option-details">
            <div v-if="option[1]" class="option-translation">{{ option[1] }}</div>
            <div v-if="option[2]" class="option-grammar">{{ option[2] }}</div>
          </div>
        </div>
      </div>
      <div v-if="token" class="options-toolbar">
        <button class="toolbar-btn" @click="handleOpenManual" :disabled="selectedWordIndex === -1" title="ערוך ניקוד ידני">
          <i class="fas fa-pencil-alt"></i>
          ניקוד ידני
        </button>
        <button class="toolbar-btn" @click="handleClearManual" :disabled="!manualOverrideActive" title="נקה ניקוד ידני">
          <i class="fas fa-eraser"></i>
          נקה ניקוד ידני
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { mapGetters, mapActions } from 'vuex';

export default {
  name: 'WordOptionsPopup',
  
  computed: {
    ...mapGetters('nakdan', [
      'selectedWordToken',
      'selectedWordIndex',
      'selectedTokens',
      'showWordOptions'
    ]),
    
    show() {
      return this.showWordOptions && this.token && this.token.options && this.token.options.length > 1;
    },
    
    token() {
      return this.selectedWordToken;
    },
    
    selectedOptionIndex() {
      if (this.selectedWordIndex === -1) return 0;
      return this.selectedTokens[this.selectedWordIndex] || 0;
    },

    manualOverrideActive() {
      const idx = this.selectedWordIndex;
      if (typeof idx !== 'number' || idx < 0) return false;
      const overrides = this.$store.state.nakdan.manualOverrides || {};
      return typeof overrides[idx] === 'string' && overrides[idx].length > 0;
    }
  },
  
  methods: {
    ...mapActions('nakdan', [
      'selectWordOption',
      'closeWordOptions',
      'openManualNikud',
      'clearManualNikudOverride'
    ]),
    
    formatOption(option) {
      return option.replace(/\|/g, '');
    },
    
    isSelected(index) {
      return index === this.selectedOptionIndex;
    },
    
    handleOptionClick(index) {
      if (this.selectedWordIndex !== -1) {
        this.selectWordOption({
          tokenIndex: this.selectedWordIndex,
          optionIndex: index
        });
      }
    },
    
    handleClose() {
      this.closeWordOptions();
    },
    
    handleOpenManual() {
      if (this.selectedWordIndex === -1) return;
      this.openManualNikud();
      this.closeWordOptions();
    },
    
    handleClearManual() {
      if (!this.manualOverrideActive) return;
      const idx = this.selectedWordIndex;
      if (typeof idx !== 'number' || idx < 0) return;
      this.clearManualNikudOverride(idx);
    },
    
    handleClickOutside(event) {
      if (this.$el && !this.$el.contains(event.target)) {
        this.handleClose();
      }
    }
  },
  
  mounted() {
    document.addEventListener('mousedown', this.handleClickOutside);
  },
  
  beforeUnmount() {
    document.removeEventListener('mousedown', this.handleClickOutside);
  }
};
</script>

<style scoped>
.word-options-popup {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.word-options-content {
  background: white;
  border-radius: 8px;
  width: 90%;
  max-width: 500px;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.word-options-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #eee;
}

.word-options-header h3 {
  display: flex;
  align-items: center;
  gap: 8px;
}

.manual-override-badge {
  background: #f1fff7;
  color: #25694f;
  border: 1px solid #cdeedd;
  border-radius: 999px;
  padding: 2px 8px;
  font-size: 0.85rem;
}

.close-button {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #666;
}

.options-list {
  padding: 8px 0;
}

.option-item {
  padding: 12px 16px;
  cursor: pointer;
  transition: background-color 0.2s;
  text-align: right;
  direction: rtl;
}

.option-item:hover {
  background-color: #f5f5f5;
}

.option-item.selected {
  background-color: #e3f2fd;
}

.option-text {
  font-size: 1.2em;
  margin-bottom: 4px;
}

.option-details {
  padding-right: 16px;
  color: #666;
  font-size: 0.9em;
}

.option-translation {
  font-weight: 500;
}

.option-grammar {
  font-style: italic;
  opacity: 0.8;
}

.options-toolbar {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 16px 16px 16px;
  border-top: 1px solid #eee;
}

.toolbar-btn {
  padding: 6px 10px;
  border: 1px solid #d0d7de;
  border-radius: 6px;
  background: #fff;
  color: #2b2d42;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
</style>
