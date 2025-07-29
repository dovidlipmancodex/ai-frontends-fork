import axios from 'axios';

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

// Action functions
const actions = {
  // Apply nikud to text
  async applyNikud({ commit }, { text, style = 'modern' }) {
    if (!text || typeof text !== 'string') {
      throw new Error('Invalid text provided');
    }

    commit('SET_PROCESSING', true);
    commit('SET_ERROR', null);
    
    try {
      const response = await axiosInstance.post('', {
        task: 'nakdan',
        data: text,
        addmorph: true,
        keepqq: false,
        keepmetagim: true,
        genre: style
      });
      
      if (response?.data) {
        // Store the tokens from the API response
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
        
        const processedText = processNikudResponse(response.data);
        commit('SET_PROCESSED_TEXT', processedText);
        commit('SAVE_TO_HISTORY');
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
  
  // Select a specific option for a word
  selectWordOption({ commit, state, getters }, { tokenIndex, optionIndex }) {
    const tokens = getters.tokens;
    if (tokenIndex >= 0 && tokenIndex < tokens.length) {
      const token = tokens[tokenIndex];
      if (!token.sep && token.options && optionIndex >= 0 && optionIndex < token.options.length) {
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
    commit('SET_SHOW_WORD_OPTIONS', false);
    commit('SET_SELECTED_WORD_INDEX', -1);
  }
};

export default actions;