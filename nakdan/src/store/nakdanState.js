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
  selectedMorphOptions: {}, // Map: tokenIndex -> { optionIndex -> morphIndex }
  
  // UI state
  currentWordIndex: -1,
  selectedWordIndex: -1, // Currently selected word for options display
  fontSize: 16,
  showMatresLectionis: true,
  showWordOptions: false, // Whether to show word options panel
  
  // Morphology panel state
  morphologyPanel: {
    isExpanded: false,
    selectedWordIndex: -1,
    analysisCache: {}, // Cache morphological analysis results per token
    morphSummariesCache: {}, // Cache: tokenIndex -> { optionIndex -> [summaries] }
    showTooltips: true
  },

  // Manual nikud panel state
  manualNikud: {
    isOpen: false,
    // Policy for handling manual overrides when switching morphology options:
    // 'preserve-on-match' | 'always-clear' | 'always-preserve'
    preservePolicy: 'preserve-on-match'
  },

  // Manual overrides per tokenIndex -> string (final text for that token)
  manualOverrides: {},
  
  // Enhanced tokens with morphological data
  enhancedTokens: [], // Tokens with full morphological analysis
  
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
