// nakdanState.js
export default {
  // Text processing state
  inputText: '',
  processedText: '',
  isProcessing: false,
  error: null,
  
  // Token-based response from API
  tokens: [], // Array of token objects from API response
  selectedTokens: {}, // Map of token index to selected option index
  
  // UI state
  currentWordIndex: -1,
  selectedWordIndex: -1, // Currently selected word for options display
  fontSize: 16,
  showMatresLectionis: true,
  showWordOptions: false, // Whether to show word options panel
  
  // History for undo/redo
  history: [],
  historyIndex: -1,
  
  // Edited words tracking
  editedWords: new Set(),
  
  // Current text style
  currentStyle: 'modern',
  
  // Available styles
  styles: [
    { id: 'modern', name: 'Modern Hebrew' },
    { id: 'rabbinic', name: 'Rabbinic Hebrew' },
    { id: 'poetic', name: 'Poetic Hebrew' }
  ]
};
