<template>
  <div class="nakdan-pro">
    <div v-if="error" class="error-message">
      <i class="fas fa-exclamation-circle"></i> {{ error }}
    </div>
    
    <div class="text-input-container">
      <div class="text-options">
        <label for="pro-style" class="visually-hidden">בחר סגנון ניקוד</label>
        <select
          id="pro-style"
          v-model="textStyle"
          class="style-select"
          :disabled="isProcessing"
        >
          <option value="modern">Modern Hebrew</option>
          <option value="rabbinic">Rabbinic Hebrew</option>
          <option value="poetic">Poetic Hebrew</option>
        </select>
        
        <button 
          @click="handleApplyNikud" 
          :disabled="isProcessing || !isFormValid"
          class="btn btn-primary"
        >
          <i v-if="isProcessing" class="fas fa-spinner fa-spin"></i>
          <i v-else class="fas fa-magic"></i>
          {{ isProcessing ? 'מעבד...' : 'החל ניקוד' }}
        </button>

        <button 
          @click="openManualNikud"
          :disabled="selectedWordIndex < 0"
          class="btn"
          title="ניקוד ידני למילה שנבחרה"
        >
          <i class="fas fa-pencil-alt"></i>
          ניקוד ידני
        </button>
      </div>
      
      <div class="text-areas">
        <div class="text-area-container">
          <label for="input-text">הטקסט שלך:</label>
          <textarea
            id="input-text"
            v-model="inputText"
            placeholder="הקלד טקסט עברי כאן..."
            class="text-area"
            :class="{ 'is-processing': isProcessing }"
            :disabled="isProcessing"
            dir="rtl"
            rows="10"
          ></textarea>
        </div>

        <div class="text-area-container">
          <div id="processed-text-label" class="output-label">הטקסט המנוקד:</div>
          <div
            v-if="processedText"
            id="processed-text"
            class="text-area output"
            dir="rtl"
            role="textbox"
            aria-readonly="true"
            :aria-labelledby="'processed-text-label'"
            @click="handleTextClick"
            ref="processedText"
          >
            <template v-for="(token, index) in clickableWords" :key="index">
              <span 
                v-if="token.isClickable" 
                class="clickable-word"
                :class="{ 
                  'has-options': token.hasOptions,
                  'selected': token.isSelected,
                  'manual-override': $store.state.nakdan.manualOverrides && $store.state.nakdan.manualOverrides[token.index]
                }"
                :title="$store.state.nakdan.manualOverrides && $store.state.nakdan.manualOverrides[token.index] ? 'ניקוד ידני מופעל' : ''"
                role="button"
                tabindex="0"
                @click.stop="handleWordClick(token.index)"
                @keyup.enter.stop="handleWordClick(token.index)"
                @keyup.space.stop="handleWordClick(token.index)"
              >
                {{ getTokenText(token.index) }}
              </span>
              <template v-else>
                {{ getTokenText(token.index) }}
              </template>
            </template>
          </div>
          <div
            v-else
            id="processed-text"
            class="text-area output placeholder"
            dir="rtl"
            role="textbox"
            aria-readonly="true"
            :aria-labelledby="'processed-text-label'"
          >
            הטקסט המנוקד יופיע כאן...
          </div>
        </div>
      </div>
    </div>
    
    <!-- Word Options Popup -->
    <WordOptionsPopup v-if="showWordOptions" />
    
    <!-- Morphology Panel -->
    <MorphologyPanel />

    <!-- Manual Nikud Panel -->
    <ManualNikudPanel />
    
    <div v-if="isProcessing" class="processing-overlay">
      <div class="spinner"></div>
    </div>
  </div>
</template>

<script>
import { mapState, mapGetters, mapActions } from 'vuex'
import WordOptionsPopup from '../components/WordOptionsPopup.vue'
import MorphologyPanel from '../components/MorphologyPanel.vue'
import ManualNikudPanel from '../components/ManualNikudPanel.vue'
import { devLog } from 'shared/js/logger'

export default {
  name: 'NakdanPro',
  components: {
    WordOptionsPopup,
    MorphologyPanel,
    ManualNikudPanel
  },
  
  data() {
    return {
      lastProcessedText: ''
    };
  },
  
  computed: {
    ...mapState('nakdan', [
      'isProcessing',
      'processedText',
      'error',
      'currentStyle',
      'tokens',
      'selectedWordIndex',
      'showWordOptions'
    ]),
    
    ...mapGetters('nakdan', [
      'clickableWords',
      'processedTextFromTokens'
    ]),
    
    isFormValid() {
      return this.inputText.trim().length > 0;
    },
    
    inputText: {
      get() {
        return this.$store.state.nakdan.inputText;
      },
      set(value) {
        this.$store.commit('nakdan/SET_INPUT_TEXT', value);
      }
    },
    
    textStyle: {
      get() {
        return this.currentStyle;
      },
      set(value) {
        this.$store.commit('nakdan/SET_TEXT_STYLE', value);
      }
    }
  },
  
  watch: {
    inputText: {
      handler() {
        // Clear error when user starts typing
        if (this.error) {
          this.$store.commit('nakdan/SET_ERROR', null);
        }
      }
    }
  },
  
  methods: {
    ...mapActions('nakdan', [
      'applyNikud',
      'selectWord',
      'selectWordForAnalysis',
      'closeWordOptions',
      'toggleWordOptions',
      'undo',
      'redo',
      'toggleMatresLectionis',
      'toggleKtivMennukad',
      'setCurrentWordIndex',
      'copyToClipboard',
      'closeMorphologyPanel',
      'openManualNikud'
    ]),
    
    async handleApplyNikud() {
      if (!this.isFormValid) return;
      
      try {
        await this.applyNikud({
          text: this.inputText,
          style: this.textStyle
        });
        
        this.lastProcessedText = this.inputText;
      } catch (error) {
        console.error('Error in handleApplyNikud:', error);
        // Error is already set in the store by the action
      }
    },
    
    handleTextClick(event) {
      // Close word options if clicking outside of a word
      if (event.target === this.$refs.processedText) {
        this.closeWordOptions();
      }
    },
    
    handleWordClick(tokenIndex) {
      devLog('Word clicked, tokenIndex:', tokenIndex);
      
      try {
        // Toggle word options popup
        if (typeof this.toggleWordOptions === 'function') {
          this.toggleWordOptions(tokenIndex);
        } else {
          console.error('toggleWordOptions is not a function');
          // Fallback to selectWord if toggleWordOptions is not available
          this.selectWord(tokenIndex);
        }
        
        // Also select the word for morphological analysis
        if (typeof this.selectWordForAnalysis === 'function') {
          this.selectWordForAnalysis(tokenIndex);
        } else {
          console.error('selectWordForAnalysis is not a function');
        }
        
        // Log the selected token for debugging
        const token = this.tokens?.[tokenIndex];
        devLog('Selected token:', token);

        if (token) {
          devLog('Token details:', {
            word: token.word,
            hasMorphArray: !!token.morphArray,
            hasMorphology: !!token.morphology,
            morphArray: token.morphArray,
            morphology: token.morphology
          });
        }
      } catch (error) {
        console.error('Error in handleWordClick:', error);
      }
    },
    
    getTokenText(tokenIndex) {
      const token = this.tokens[tokenIndex];
      if (!token) return '';
      
      // For separators, just return the word (space or punctuation)
      if (token.sep) {
        return token.word;
      }
      // Prefer a manual override if set
      const manual = this.$store.state.nakdan.manualOverrides?.[tokenIndex];
      if (typeof manual === 'string' && manual.length) {
        return manual;
      }
      
      // For words with options, get the selected option or first option
      if (Array.isArray(token.options) && token.options.length > 0) {
        const selectedOptionIndex = this.$store.state.nakdan.selectedTokens[tokenIndex] || 0;
        const selectedOption = token.options[selectedOptionIndex];
        if (selectedOption && selectedOption[0]) {
          // Preserve prefixes by removing '|' markers
          return selectedOption[0].replace(/\|/g, '');
        }
      }
      
      // Fallback to the original word
      return token.word;
    }
  },
  
  mounted() {
    // Reset any existing state when component mounts
    this.$store.commit('nakdan/RESET_STATE');
  }
};
</script>

<style scoped>
.nakdan-pro {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1rem;
  direction: rtl;
  position: relative;
  min-height: 80vh;
}

.text-input-container {
  margin-bottom: 2rem;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  padding: 1.5rem;
  position: relative;
}

.text-options {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.style-select {
  padding: 0.6rem 1rem;
  border-radius: 6px;
  border: 1px solid #e0e0e0;
  background-color: #f8f9fa;
  font-family: 'Assistant', Arial, sans-serif;
  font-size: 0.95rem;
  min-width: 180px;
  transition: all 0.2s ease;
}

.style-select:focus {
  outline: none;
  border-color: #42b983;
  box-shadow: 0 0 0 2px rgba(66, 185, 131, 0.2);
}

.text-areas {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
  margin-top: 1rem;
}

.text-area-container {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.text-area-container label,
.text-area-container .output-label {
  font-weight: 600;
  color: #424242;
  font-size: 0.95rem;
}

.text-area {
  width: 100%;
  min-height: 300px;
  padding: 1rem;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-family: 'Assistant', Arial, sans-serif;
  font-size: 1rem;
  line-height: 1.6;
  resize: vertical;
  transition: all 0.2s ease;
  background-color: #fff;
}

.text-area:focus {
  outline: none;
  border-color: #42b983;
  box-shadow: 0 0 0 2px rgba(66, 185, 131, 0.2);
}

.text-area.is-processing {
  opacity: 0.7;
  background-color: #f8f9fa;
}

.text-area.output {
  background-color: #f8f9fa;
  white-space: pre-wrap;
  overflow-y: auto;
  line-height: 2;
  cursor: text;
}

/* Clickable word styles */
.clickable-word {
  position: relative;
  padding: 2px 4px;
  border-radius: 3px;
  transition: background-color 0.2s;
  cursor: pointer;
}

.clickable-word.has-options {
  background-color: rgba(33, 150, 243, 0.1);
}

/* Manual override badge */
.clickable-word.manual-override {
  background-color: rgba(66, 185, 131, 0.12);
  box-shadow: inset 0 0 0 1px rgba(66,185,131,0.35);
}
.clickable-word.manual-override::after {
  content: '\270E'; /* pencil symbol */
  position: absolute;
  top: -6px;
  left: -6px;
  background: #ffd166;
  color: #3a3a3a;
  font-size: 10px;
  line-height: 1;
  padding: 2px 3px;
  border-radius: 4px;
  box-shadow: 0 1px 2px rgba(0,0,0,0.2);
}

.clickable-word.has-options:hover {
  background-color: rgba(33, 150, 243, 0.2);
}

.clickable-word.selected {
  background-color: rgba(33, 150, 243, 0.3);
  box-shadow: 0 0 0 1px rgba(33, 150, 243, 0.5);
}

.clickable-word.has-options:hover {
  background-color: rgba(33, 150, 243, 0.15);
  box-shadow: 0 0 0 1px rgba(33, 150, 243, 0.5);
}

/* Manual override visual indicator */
.clickable-word.manual-override {
  text-decoration: underline dotted #42b983;
  text-underline-offset: 2px;
}

/* Ensure RTL text direction is maintained */
[dir="rtl"] .text-area.output {
  text-align: right;
}

.text-area.output.placeholder {
  color: #9e9e9e;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-style: italic;
}

.btn {
  padding: 0.6rem 1.2rem;
  border: none;
  border-radius: 6px;
  font-family: 'Assistant', Arial, sans-serif;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.2s ease;
}

.btn i {
  font-size: 1rem;
}

.btn-primary {
  background-color: #42b983;
  color: white;
  box-shadow: 0 2px 4px rgba(66, 185, 131, 0.3);
}

.btn-primary:not(:disabled):hover {
  background-color: #3aa876;
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(66, 185, 131, 0.3);
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none !important;
  box-shadow: none !important;
}

.error-message {
  background-color: #ffebee;
  color: #c62828;
  padding: 1rem;
  margin-bottom: 1.5rem;
  border-radius: 6px;
  border-right: 4px solid #c62828;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 500;
}

.error-message i {
  font-size: 1.2rem;
}

.processing-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 255, 255, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #42b983;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* Responsive styles */
@media (max-width: 768px) {
  .text-areas {
    grid-template-columns: 1fr;
  }
  
  .text-options {
    flex-direction: column;
    align-items: stretch;
  }
  
  .style-select {
    width: 100%;
  }
  
  .btn {
    width: 100%;
    justify-content: center;
  }
}

.visually-hidden {
  position: absolute;
  left: -10000px;
  top: auto;
  width: 1px;
  height: 1px;
  overflow: hidden;
}
</style>
