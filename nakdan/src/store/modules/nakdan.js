import * as actions from '../nakdanActions';

const state = {
  // Text processing state
  inputText: '',
  processedText: '',
  isProcessing: false,
  error: null,
  
  // UI state
  textStyle: 'modern', // modern, rabbinic, poetic
  showMatresLectionis: false,
  fontSize: 16,
  
  // Editing state
  currentWordIndex: null,
  editedWords: new Set(),
  
  // History for undo/redo
  history: [],
  historyIndex: -1
};

const getters = {
  canUndo: state => state.historyIndex > 0,
  canRedo: state => state.historyIndex < state.history.length - 1,
  currentWord: (state) => {
    if (state.currentWordIndex === null) return null;
    const words = state.processedText.split(' ');
    return words[state.currentWordIndex];
  }
};

const mutations = {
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
  SET_TEXT_STYLE(state, style) {
    state.textStyle = style;
  },
  TOGGLE_MATRES_LECTIONIS(state) {
    state.showMatresLectionis = !state.showMatresLectionis;
  },
  SET_FONT_SIZE(state, size) {
    state.fontSize = Math.max(12, Math.min(32, size));
  },
  SET_CURRENT_WORD_INDEX(state, index) {
    state.currentWordIndex = index;
  },
  ADD_EDITED_WORD(state, index) {
    state.editedWords.add(index);
  },
  SAVE_TO_HISTORY(state) {
    // Remove any history after current index (for redo)
    state.history = state.history.slice(0, state.historyIndex + 1);
    state.history.push(state.processedText);
    state.historyIndex = state.history.length - 1;
  },
  UNDO(state) {
    if (state.historyIndex > 0) {
      state.historyIndex--;
      state.processedText = state.history[state.historyIndex];
    }
  },
  REDO(state) {
    if (state.historyIndex < state.history.length - 1) {
      state.historyIndex++;
      state.processedText = state.history[state.historyIndex];
    }
  }
};

export default {
  namespaced: true,
  state,
  getters,
  mutations,
  actions
};
