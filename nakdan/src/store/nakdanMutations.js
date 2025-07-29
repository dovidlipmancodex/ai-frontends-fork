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
  
  SET_FONT_SIZE(state, size) {
    state.fontSize = size;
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
