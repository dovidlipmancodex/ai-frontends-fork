import { createStore } from 'vuex';
import nakdanActions from './nakdanActions';
import nakdanMutations from './nakdanMutations';
import nakdanState from './nakdanState';
import nakdanGetters from './nakdanGetters';

// Create the nakdan module
const nakdanModule = {
  namespaced: true,
  state: nakdanState,
  mutations: nakdanMutations,
  actions: nakdanActions,
  getters: nakdanGetters
};

// Check if we're in development mode
const debug = import.meta.env.MODE !== 'production';

// Create and export the store instance
export const store = createStore({
  state: {
    // Global app state
    version: import.meta.env.VITE_APP_VERSION || '1.0.0',
    isSimple: import.meta.env.VITE_APP_MODE === 'simple'
  },
  getters: {
    // Global getters
    appName: () => import.meta.env.VITE_APP_NAME || 'Nakdan',
    isPro: state => !state.isSimple
  },
  mutations: {
    // Global mutations
  },
  actions: {
    // Global actions
  },
  modules: {
    nakdan: nakdanModule
  },
  strict: debug
});

export default store;
