// nakdanGetters.js
export default {
  // Text processing getters
  inputText: state => state.inputText,
  processedText: state => state.processedText,
  isProcessing: state => state.isProcessing,
  error: state => state.error,
  
  // Token getters
  tokens: state => state.tokens,
  selectedTokens: state => state.selectedTokens,
  selectedMorphOptions: state => state.selectedMorphOptions,
  morphSummariesForOption: state => (tokenIndex, optionIndex) => {
    const cache = state.morphologyPanel?.morphSummariesCache || {};
    return (cache[tokenIndex] && cache[tokenIndex][optionIndex]) ? cache[tokenIndex][optionIndex] : [];
  },

  // Manual nikud
  manualNikudIsOpen: state => state.manualNikud?.isOpen || false,
  manualOverrideForToken: state => (tokenIndex) => state.manualOverrides?.[tokenIndex] ?? null,
  
  // UI getters
  currentWordIndex: state => state.currentWordIndex,
  selectedWordIndex: state => state.selectedWordIndex,
  fontSize: state => state.fontSize,
  showMatresLectionis: state => state.showMatresLectionis,
  showWordOptions: state => state.showWordOptions,
  
  // History getters
  canUndo: state => state.historyIndex > 0,
  canRedo: state => state.historyIndex < state.history.length - 1,
  
  // Style getters
  currentStyle: state => state.currentStyle,
  styles: state => state.styles,
  
  // Word editing getters
  isWordEdited: state => index => state.editedWords.has(index),
  editedWords: state => state.editedWords,
  
  // Combined getters
  wordCount: state => {
    if (!state.processedText) return 0;
    return state.processedText.split(/\s+/).filter(word => word.length > 0).length;
  },
  
  // Check if text has been processed
  hasProcessedText: state => !!state.processedText,
  
  // Get current word if any
  currentWord: (state) => {
    if (state.currentWordIndex === -1 || !state.processedText) return null;
    const words = state.processedText.split(/\s+/);
    return words[state.currentWordIndex] || null;
  },
  
  // Get selected word token with morphology data
  selectedWordToken: (state) => {
    if (state.selectedWordIndex === -1) return null;
    
    // First try to get from enhancedTokens (with morphology data)
    if (state.enhancedTokens && state.enhancedTokens[state.selectedWordIndex]) {
      return state.enhancedTokens[state.selectedWordIndex];
    }
    
    // Fall back to regular tokens if enhanced tokens not available
    if (state.tokens && state.tokens[state.selectedWordIndex]) {
      return state.tokens[state.selectedWordIndex];
    }
    
    return null;
  },
  
  // Get processed text from tokens with selected options
  processedTextFromTokens: (state) => {
    if (!state.tokens.length) return state.processedText;
    
    return state.tokens.map((token, index) => {
      // Handle separators
      if (token.sep) {
        return token.word;
      }
      // Prefer manual override if present
      const manual = state.manualOverrides?.[index];
      if (typeof manual === 'string' && manual.length) {
        return manual;
      }
      
      // Handle words with options
      if (Array.isArray(token.options) && token.options.length > 0) {
        const selectedOptionIndex = state.selectedTokens[index] || 0;
        const selectedOption = token.options[selectedOptionIndex];
        if (selectedOption && selectedOption[0]) {
          // Preserve prefixes by concatenating parts and removing the '|' markers
          return selectedOption[0].replace(/\|/g, '');
        }
      }
      
      // Fallback to original word
      return token.word;
    }).join('');
  },
  
  // Get clickable words (non-separator tokens)
  clickableWords: (state) => {
    return state.tokens.map((token, index) => ({
      index,
      word: token.word,
      isClickable: !token.sep && token.options && token.options.length > 0,
      hasOptions: token.options && token.options.length > 1,
      isSelected: state.selectedWordIndex === index
    }));
  }
};
