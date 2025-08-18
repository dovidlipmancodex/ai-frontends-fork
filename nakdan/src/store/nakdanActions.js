import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { processMorphology, getMorphologySummary } from '@/utils/morphologyProcessor';

// Determine base URL based on environment
const isDev = import.meta.env.DEV;
const baseURL = isDev 
  ? '/api' // Use Vite proxy in development
  : import.meta.env.VITE_APP_API_URL || 'https://nakdan.dicta.org.il/api';

// Create axios instance
const axiosInstance = axios.create({
  baseURL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  withCredentials: true
});

// Add request interceptor
axiosInstance.interceptors.request.use(
  config => {
    // Only set Content-Type for non-FormData requests
    if (!(config.data instanceof FormData) && !config.headers['Content-Type']) {
      config.headers['Content-Type'] = 'application/json';
    }
    return config;
  },
  error => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor
axiosInstance.interceptors.response.use(
  response => response,
  error => {
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      console.error('Response error:', error.response.status, error.response.data);
    } else if (error.request) {
      // The request was made but no response was received
      console.error('No response received:', error.request);
    } else {
      // Something happened in setting up the request that triggered an Error
      console.error('Request setup error:', error.message);
    }
    return Promise.reject(error);
  }
);

// Helper function to handle API errors
const handleApiError = (error, commit) => {
  console.error('API Error:', error);
  const errorMessage = error.response?.data?.message || error.message || 'An error occurred';
  commit('SET_ERROR', errorMessage);
  throw new Error(errorMessage);
};

// Process API response tokens to extract and enhance with morphological data
function processTokensWithMorphology(tokens) {
  if (!tokens || !Array.isArray(tokens)) {
    console.warn('Invalid tokens array provided to processTokensWithMorphology');
    return [];
  }
  
  console.log('Processing tokens with morphology data. Total tokens:', tokens.length);
  
  return tokens.map((token, index) => {
    try {
      // Create a copy of the token to avoid modifying the original
      const enhancedToken = { ...token };
      
      // Skip separators
      if (token.sep) {
        return enhancedToken;
      }
      
      // Process morphology if available
      if (token.morphArray && Array.isArray(token.morphArray) && token.morphArray.length > 0) {
        console.log(`Token ${index} (${token.word}) has morphArray:`, token.morphArray);
        
        // Process each morphology option in the morphArray
        const morphologies = token.morphArray.map(morphItem => {
          try {
            // Handle both array format [bitmask, lexeme] and object format
            let morphData = morphItem;
            if (Array.isArray(morphItem)) {
              morphData = {
                bitmask: morphItem[0],
                lexeme: morphItem[1] || token.word
              };
            }
            
            const morphology = processMorphology(morphData);
            if (morphology) {
              return getMorphologySummary(morphology);
            }
          } catch (error) {
            console.error(`Error processing morphology item for token ${index} (${token.word}):`, error);
            return null;
          }
          return null;
        }).filter(Boolean); // Remove null/undefined entries
        
        if (morphologies.length > 0) {
          enhancedToken.morphology = morphologies[0]; // Use the first morphology for now
          console.log(`Added morphology to token ${index} (${token.word}):`, enhancedToken.morphology);
        } else {
          console.log(`No valid morphology found for token ${index} (${token.word})`);
        }
      } else {
        console.log(`Token ${index} (${token.word}) has no morphArray or it's empty`);
      }
      
      return enhancedToken;
    } catch (error) {
      console.error(`Unexpected error processing token ${index}:`, error);
      return { ...token };
    }
  });
}

// Action functions
const actions = {
  // Manual Nikud panel actions
  openManualNikud({ commit }) {
    commit('SET_MANUAL_NIKUD_OPEN', true);
  },
  closeManualNikud({ commit }) {
    commit('SET_MANUAL_NIKUD_OPEN', false);
  },
  toggleManualNikud({ state, commit }) {
    const current = state.manualNikud?.isOpen || false;
    commit('SET_MANUAL_NIKUD_OPEN', !current);
  },
  // Set manual nikud preserve policy
  setManualNikudPolicy({ commit }, policy) {
    commit('SET_MANUAL_NIKUD_POLICY', policy);
  },
  // Apply manual override for a token's displayed text
  applyManualNikudOverride({ commit, getters }, { tokenIndex, overrideText }) {
    if (typeof tokenIndex !== 'number' || tokenIndex < 0) return;
    commit('SET_MANUAL_OVERRIDE', { tokenIndex, overrideText });
    const processedText = getters.processedTextFromTokens;
    if (typeof processedText === 'string') {
      commit('SET_PROCESSED_TEXT', processedText);
      commit('SAVE_TO_HISTORY');
    }
  },
  // Clear manual override for a token
  clearManualNikudOverride({ commit, getters }, tokenIndex) {
    if (typeof tokenIndex !== 'number' || tokenIndex < 0) return;
    commit('CLEAR_MANUAL_OVERRIDE', tokenIndex);
    const processedText = getters.processedTextFromTokens;
    if (typeof processedText === 'string') {
      commit('SET_PROCESSED_TEXT', processedText);
      commit('SAVE_TO_HISTORY');
    }
  },
  // Apply nikud to text
  async applyNikud({ commit }, { text, style = 'modern' }) {
    if (!text || typeof text !== 'string') {
      throw new Error('Invalid text provided');
    }

    commit('SET_PROCESSING', true);
    commit('SET_ERROR', null);
    
    try {
      console.log('Sending request to nakdan API with text:', text);
      const response = await axiosInstance.post('', {
        task: 'nakdan',
        data: text,
        addmorph: true,     // Request morphological analysis
        keepqq: false,
        keepmetagim: true,
        genre: style,
        morph: true,        // Ensure we get full morphological data
        // Add more detailed morphology options if needed by the API
        // For example:
        // morph: 'full',
        // includeAllMorph: true
      });
      
      console.log('Received response from nakdan API:', response);
      
      if (response?.data) {
        console.log('API response data:', response.data);
        
        // Store the raw tokens from the API response
        commit('SET_TOKENS', response.data);
        
        // Process the response to build the initial text with nikud (using first options)
        const processNikudResponse = (responseData) => {
          if (!Array.isArray(responseData)) {
            throw new Error('Invalid response format from server');
          }

          // Process each word in the response
          return responseData.map(item => {
            // Handle separators (spaces, punctuation)
            if (item.sep) {
              return item.word;
            }
            
            // Handle words with options
            if (Array.isArray(item.options) && item.options.length > 0) {
              // Get the first option (most likely) and its first variant (strip any prefix like "הַ|")
              const firstOption = item.options[0][0];
              const word = firstOption.split('|').pop();
              return word;
            }
            
            // Fallback to original word if no options
            return item.word;
          }).join('');
        };
        
        // Process and enhance tokens with morphological data
        console.log('Processing tokens with morphology...');
        const enhancedTokens = processTokensWithMorphology(response.data);
        console.log('Enhanced tokens with morphology:', enhancedTokens);
        
        // Store the enhanced tokens in the state
        commit('SET_ENHANCED_TOKENS', enhancedTokens);
        
        // Process the tokens to generate the final text with nikud
        const processedText = processNikudResponse(response.data);
        console.log('Processed text with nikud:', processedText);
        
        commit('SET_PROCESSED_TEXT', processedText);
        commit('SAVE_TO_HISTORY');
        
        // Log the first few tokens with morphology data for debugging
        if (enhancedTokens && enhancedTokens.length > 0) {
          console.log('First few enhanced tokens:', enhancedTokens.slice(0, 3));
          
          enhancedTokens.forEach((token, index) => {
            if (token.morphology) {
              console.log(`Token ${index} (${token.word}) has morphology:`, token.morphology);
            }
          });
        }
        
        return processedText;
      }
      throw new Error('Invalid response from server');
    } catch (error) {
      handleApiError(error, commit);
      throw error;
    } finally {
      commit('SET_PROCESSING', false);
    }
  },

  // Get word suggestions
  async getWordSuggestions({ commit }, { word, context }) {
    try {
      const response = await axiosInstance.post('/suggest', {
        word,
        context,
        limit: 5
      });
      return response.data.suggestions || [];
    } catch (error) {
      console.error('Error getting suggestions:', error);
      return [];
    }
  },

  // Update word in text
  updateWord({ commit, state }, { index, newText }) {
    const words = state.processedText.split(' ');
    if (index >= 0 && index < words.length) {
      const newWords = [...words];
      newWords[index] = newText;
      commit('SET_PROCESSED_TEXT', newWords.join(' '));
      commit('ADD_EDITED_WORD', index);
      commit('SAVE_TO_HISTORY');
    }
  },

  // Undo last action
  undo({ commit, getters }) {
    if (getters.canUndo) commit('UNDO');
  },

  // Redo last undone action
  redo({ commit, getters }) {
    if (getters.canRedo) commit('REDO');
  },

  // Toggle matres lectionis
  toggleMatresLectionis({ commit }) {
    commit('TOGGLE_MATRES_LECTIONIS');
  },

  // Change font size
  changeFontSize({ commit, state }, delta) {
    const newSize = Math.max(12, Math.min(32, state.fontSize + delta));
    if (newSize !== state.fontSize) {
      commit('SET_FONT_SIZE', newSize);
    }
  },

  // Set current word index
  setCurrentWordIndex({ commit }, index) {
    commit('SET_CURRENT_WORD_INDEX', index);
  },

  // Copy text to clipboard
  async copyToClipboard({ state }) {
    try {
      await navigator.clipboard.writeText(state.processedText);
      return true;
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      return false;
    }
  },
  
  // Select a word to show its options
  selectWord({ commit, getters }, tokenIndex) {
    const tokens = getters.tokens;
    if (tokenIndex >= 0 && tokenIndex < tokens.length) {
      const token = tokens[tokenIndex];
      // Only allow selection of words that have options
      if (!token.sep && token.options && token.options.length > 1) {
        commit('SET_SELECTED_WORD_INDEX', tokenIndex);
        commit('SET_SHOW_WORD_OPTIONS', true);
      } else {
        // If clicking on a word with no options, close the options panel
        commit('SET_SHOW_WORD_OPTIONS', false);
      }
    } else {
      commit('SET_SELECTED_WORD_INDEX', -1);
      commit('SET_SHOW_WORD_OPTIONS', false);
    }
  },
  
  // Toggle morphology panel expanded/collapsed
  toggleMorphologyPanel({ commit, state }) {
    commit('SET_MORPHOLOGY_PANEL_EXPANDED', !state.morphologyPanel.isExpanded);
  },

  // Set selected morphology option for a given token and its currently selected nikud option
  setSelectedMorphOption({ commit, getters }, { tokenIndex, optionIndex, morphIndex }) {
    if (typeof tokenIndex !== 'number') return;
    const optIdx = (typeof optionIndex === 'number')
      ? optionIndex
      : (getters.selectedTokens[tokenIndex] ?? 0);
    commit('SET_SELECTED_MORPH_OPTION', {
      tokenIndex,
      optionIndex: optIdx,
      morphIndex: typeof morphIndex === 'number' ? morphIndex : 0
    });
  },

  // Ensure morphology summaries are computed and cached for the given token/option
  ensureMorphSummariesForOption({ commit, state, getters }, { tokenIndex, optionIndex }) {
    if (typeof tokenIndex !== 'number' || tokenIndex < 0) return [];
    const optIdx = (typeof optionIndex === 'number')
      ? optionIndex
      : (getters.selectedTokens[tokenIndex] ?? 0);

    const cached = getters.morphSummariesForOption(tokenIndex, optIdx);
    if (cached && cached.length) return cached;

    const token = state.enhancedTokens?.[tokenIndex] || state.tokens[tokenIndex];
    if (!token || !Array.isArray(token.options) || token.options.length === 0) return [];
    const selectedOption = token.options[optIdx];
    if (!Array.isArray(selectedOption) || selectedOption.length < 2 || !Array.isArray(selectedOption[1])) return [];

    const morphArray = selectedOption[1];
    const summaries = [];
    for (let i = 0; i < morphArray.length; i++) {
      const item = morphArray[i];
      try {
        const m = processMorphology(item);
        if (m) {
          const s = getMorphologySummary(m);
          if (s) summaries.push(s);
        }
      } catch (e) {
        console.warn('Failed to process morph option', i, e);
      }
    }

    commit('SET_MORPH_SUMMARIES_FOR_OPTION', {
      tokenIndex,
      optionIndex: optIdx,
      summaries
    });
    return summaries;
  },
  
  // Select a word for morphological analysis
  selectWordForAnalysis({ commit, state, dispatch }, tokenIndex) {
    console.log('selectWordForAnalysis called with tokenIndex:', tokenIndex);
    
    if (tokenIndex >= 0 && tokenIndex < (state.enhancedTokens?.length || state.tokens?.length)) {
      commit('SET_MORPHOLOGY_SELECTED_WORD', tokenIndex);
      commit('SET_MORPHOLOGY_PANEL_EXPANDED', true);
      
      // Get the token from either enhancedTokens or tokens array
      const token = state.enhancedTokens?.[tokenIndex] || state.tokens[tokenIndex];
      console.log('Selected token for analysis:', token);
      
      if (token) {
        // If we have a morphArray but no processed morphology, process it
        if (token.morphArray && (!token.morphology || Object.keys(token.morphology).length === 0)) {
          console.log('Processing morphArray for token:', token.morphArray);
          
          try {
            // Process all morphology options
            const morphologies = token.morphArray.map((morphItem, idx) => {
              try {
                const morphology = processMorphology(morphItem);
                return morphology ? getMorphologySummary(morphology) : null;
              } catch (error) {
                console.error(`Error processing morphology option ${idx} for token ${tokenIndex}:`, error);
                return null;
              }
            }).filter(Boolean);
            
            if (morphologies.length > 0) {
              // Use the first morphology for now (could be enhanced to show all options)
              const summary = morphologies[0];
              console.log('Processed morphology summary:', summary);
              
              // Cache the analysis
              commit('CACHE_MORPHOLOGY_ANALYSIS', {
                tokenIndex,
                analysis: summary
              });
              
              // Update the enhancedTokens array if it exists
              if (state.enhancedTokens) {
                const updatedEnhancedTokens = [...state.enhancedTokens];
                updatedEnhancedTokens[tokenIndex] = {
                  ...updatedEnhancedTokens[tokenIndex] || {},
                  ...token,
                  morphology: summary,
                  allMorphologies: morphologies // Store all morphologies for future use
                };
                commit('SET_ENHANCED_TOKENS', updatedEnhancedTokens);
              } else {
                // If enhancedTokens doesn't exist yet, create it
                const enhancedTokens = [...state.tokens];
                enhancedTokens[tokenIndex] = {
                  ...token,
                  morphology: summary,
                  allMorphologies: morphologies
                };
                commit('SET_ENHANCED_TOKENS', enhancedTokens);
              }
              
              return;
            } else {
              console.warn('No valid morphologies found for token:', token);
            }
          } catch (error) {
            console.error('Error processing morphology in selectWordForAnalysis:', error);
          }
        }
        
        // If we already have morphology data, ensure it's cached
        if (token.morphology) {
          console.log('Using existing morphology data:', token.morphology);
          commit('CACHE_MORPHOLOGY_ANALYSIS', {
            tokenIndex,
            analysis: token.morphology
          });
        } else {
          console.warn('No morphology data available for token:', token);
        }
      }
    } else {
      console.log('Deselecting word for analysis');
      commit('SET_MORPHOLOGY_SELECTED_WORD', -1);
    }
  },
  
  // Close morphology panel
  closeMorphologyPanel({ commit }) {
    commit('SET_MORPHOLOGY_PANEL_EXPANDED', false);
    commit('SET_MORPHOLOGY_SELECTED_WORD', -1);
  },
  
  // Select a specific option for a word
  selectWordOption({ commit, state, getters }, { tokenIndex, optionIndex }) {
    const tokens = getters.tokens;
    if (tokenIndex >= 0 && tokenIndex < tokens.length) {
      const token = tokens[tokenIndex];
      if (!token.sep && token.options && optionIndex >= 0 && optionIndex < token.options.length) {
        // Respect manual override preserve policy on option change
        const policy = state.manualNikud?.preservePolicy || 'preserve-on-match';
        const clearOverride = () => commit('CLEAR_MANUAL_OVERRIDE', tokenIndex);
        if (policy === 'always-clear') {
          clearOverride();
        } else if (policy === 'always-preserve') {
          // keep override as-is
        } else {
          // 'preserve-on-match': preserve if base letters match
          try {
            const selectedOpt = token.options[optionIndex];
            const nextWordRaw = Array.isArray(selectedOpt) ? (selectedOpt[0] || '') : '';
            const nextWord = nextWordRaw.split('|').pop();
            const currentOverride = (state.manualOverrides && state.manualOverrides[tokenIndex]) || '';
            const strip = (s) => (s || '').replace(/[\u0591-\u05C7]/g, '');
            const baseNext = strip(nextWord);
            const baseOverride = strip(currentOverride);
            const shouldPreserve = currentOverride && baseNext && baseNext === baseOverride;
            if (!shouldPreserve) clearOverride();
          } catch (e) {
            clearOverride();
          }
        }
        // Update the selected option for this token
        commit('SET_SELECTED_TOKEN_OPTION', { tokenIndex, optionIndex });
        
        // Update the processed text with the new selection
        const processedText = getters.processedTextFromTokens;
        commit('SET_PROCESSED_TEXT', processedText);
        commit('SAVE_TO_HISTORY');
      }
    }
  },
  
  // Close the word options panel
  closeWordOptions({ commit }) {
    commit('SET_SELECTED_WORD_INDEX', -1);
    commit('SET_SHOW_WORD_OPTIONS', false);
  },
  
  // Toggle word options popup for a specific word
  toggleWordOptions({ commit, state, getters }, tokenIndex) {
    // If clicking the same word, toggle the options panel
    if (state.selectedWordIndex === tokenIndex) {
      commit('SET_SHOW_WORD_OPTIONS', !state.showWordOptions);
    } else {
      // If clicking a different word, select it and show options
      commit('SET_SELECTED_WORD_INDEX', tokenIndex);
      commit('SET_SHOW_WORD_OPTIONS', true);
      
      // If the word has options, ensure they're loaded
      const token = state.tokens[tokenIndex];
      if (token && token.options && token.options.length === 0) {
        // This would be a good place to fetch options if needed
        // For now, we'll just log it
        console.log('No options available for this word');
      }
    }
  }
};

export default actions;