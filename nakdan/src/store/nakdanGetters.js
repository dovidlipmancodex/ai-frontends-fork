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
  
  // Get selected word token and its options
  selectedWordToken: (state) => {
    if (state.selectedWordIndex === -1 || !state.tokens.length) return null;
    return state.tokens[state.selectedWordIndex] || null;
  },
  
  // Get processed text from tokens with selected options
  processedTextFromTokens: (state) => {
    if (!state.tokens.length) return state.processedText;
    
    return state.tokens.map((token, index) => {
      // Handle separators
      if (token.sep) {
        return token.word;
      }
      
      // Handle words with options
      if (Array.isArray(token.options) && token.options.length > 0) {
        const selectedOptionIndex = state.selectedTokens[index] || 0;
        const selectedOption = token.options[selectedOptionIndex];
        if (selectedOption && selectedOption[0]) {
          // Remove prefix like "הַ|" if present
          return selectedOption[0].split('|').pop();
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
