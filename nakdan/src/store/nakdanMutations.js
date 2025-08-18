// nakdanMutations.js
export default {
  // Text processing mutations
  SET_INPUT_TEXT(state, text) {
    state.inputText = text;
  },
  
  SET_PROCESSED_TEXT(state, text) {
    state.processedText = text;
  },
  
  SET_PROCESSING(state, isProcessing) {
    state.isProcessing = isProcessing;
  },
  
  SET_ERROR(state, error) {
    state.error = error;
  },
  
  // Token mutations
  SET_TOKENS(state, tokens) {
    state.tokens = tokens;
  },
  
  SET_SELECTED_TOKEN_OPTION(state, { tokenIndex, optionIndex }) {
    state.selectedTokens = {
      ...state.selectedTokens,
      [tokenIndex]: optionIndex
    };
  },

  // Morphology selection for a given token and its selected nikud option
  SET_SELECTED_MORPH_OPTION(state, { tokenIndex, optionIndex, morphIndex }) {
    if (!state.selectedMorphOptions[tokenIndex]) {
      state.selectedMorphOptions[tokenIndex] = {};
    }
    state.selectedMorphOptions = {
      ...state.selectedMorphOptions,
      [tokenIndex]: {
        ...state.selectedMorphOptions[tokenIndex],
        [optionIndex]: typeof morphIndex === 'number' ? morphIndex : 0
      }
    };
  },
  
  // UI mutations
  SET_CURRENT_WORD_INDEX(state, index) {
    state.currentWordIndex = index;
  },
  
  SET_SELECTED_WORD_INDEX(state, index) {
    state.selectedWordIndex = index;
  },
  
  SET_SHOW_WORD_OPTIONS(state, show) {
    state.showWordOptions = show;
  },
  
  // Morphology panel mutations
  SET_MORPHOLOGY_PANEL_EXPANDED(state, expanded) {
    state.morphologyPanel.isExpanded = expanded;
  },
  
  SET_MORPHOLOGY_SELECTED_WORD(state, index) {
    state.morphologyPanel.selectedWordIndex = index;
  },
  
  SET_ENHANCED_TOKENS(state, tokens) {
    state.enhancedTokens = tokens;
  },
  
  CACHE_MORPHOLOGY_ANALYSIS(state, { tokenIndex, analysis }) {
    state.morphologyPanel.analysisCache = {
      ...state.morphologyPanel.analysisCache,
      [tokenIndex]: analysis
    };
  },

  // Cache morphology summaries for a specific token's nikud option
  SET_MORPH_SUMMARIES_FOR_OPTION(state, { tokenIndex, optionIndex, summaries }) {
    const cache = state.morphologyPanel.morphSummariesCache || {};
    const tokenMap = cache[tokenIndex] || {};
    state.morphologyPanel.morphSummariesCache = {
      ...cache,
      [tokenIndex]: {
        ...tokenMap,
        [optionIndex]: Array.isArray(summaries) ? summaries : []
      }
    };
  },
  
  SET_FONT_SIZE(state, size) {
    state.fontSize = size;
  },

  // Manual nikud panel open/close
  SET_MANUAL_NIKUD_OPEN(state, isOpen) {
    state.manualNikud = { ...(state.manualNikud || {}), isOpen: !!isOpen };
  },

  // Manual nikud preserve policy
  SET_MANUAL_NIKUD_POLICY(state, policy) {
    const allowed = ['preserve-on-match', 'always-clear', 'always-preserve'];
    const next = allowed.includes(policy) ? policy : 'preserve-on-match';
    state.manualNikud = { ...(state.manualNikud || {}), preservePolicy: next };
  },

  // Set or clear a manual override for a token
  SET_MANUAL_OVERRIDE(state, { tokenIndex, overrideText }) {
    if (typeof tokenIndex !== 'number' || tokenIndex < 0) return;
    const overrides = { ...(state.manualOverrides || {}) };
    if (overrideText == null || overrideText === '') {
      delete overrides[tokenIndex];
    } else {
      overrides[tokenIndex] = overrideText;
    }
    state.manualOverrides = overrides;
  },

  CLEAR_MANUAL_OVERRIDE(state, tokenIndex) {
    if (typeof tokenIndex !== 'number' || tokenIndex < 0) return;
    const overrides = { ...(state.manualOverrides || {}) };
    delete overrides[tokenIndex];
    state.manualOverrides = overrides;
  },
  
  TOGGLE_MATRES_LECTIONIS(state) {
    state.showMatresLectionis = !state.showMatresLectionis;
  },
  
  // History mutations
  SAVE_TO_HISTORY(state) {
    // Remove any forward history when making a new change
    state.history = state.history.slice(0, state.historyIndex + 1);
    // Add current state to history
    state.history.push({
      text: state.processedText,
      editedWords: new Set(state.editedWords)
    });
    state.historyIndex++;
  },
  
  UNDO(state) {
    if (state.historyIndex > 0) {
      state.historyIndex--;
      const historyItem = state.history[state.historyIndex];
      state.processedText = historyItem.text;
      state.editedWords = new Set(historyItem.editedWords);
    }
  },
  
  REDO(state) {
    if (state.historyIndex < state.history.length - 1) {
      state.historyIndex++;
      const historyItem = state.history[state.historyIndex];
      state.processedText = historyItem.text;
      state.editedWords = new Set(historyItem.editedWords);
    }
  },
  
  // Edited words tracking
  ADD_EDITED_WORD(state, index) {
    state.editedWords.add(index);
  },
  
  // Style mutations
  SET_TEXT_STYLE(state, style) {
    if (state.styles.some(s => s.id === style)) {
      state.currentStyle = style;
    }
  },
  
  // Reset state
  RESET_STATE(state) {
    state.inputText = '';
    state.processedText = '';
    state.isProcessing = false;
    state.error = null;
    state.currentWordIndex = -1;
    state.history = [];
    state.historyIndex = -1;
    state.editedWords = new Set();
  }
};
