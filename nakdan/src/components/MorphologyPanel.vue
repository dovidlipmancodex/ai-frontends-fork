    
<template>
  <div 
    class="morphology-panel"
    :class="{ 'expanded': isExpanded }"
  >
    <div class="panel-header" @click="togglePanel">
      <h3>
        <i class="fas fa-language"></i>
        <span v-if="selectedWordToken">
          ניתוח מורפולוגי: {{ selectedOptionTextFull || selectedWordToken.word || 'נבחרה מילה' }}
        </span>
        <span v-else>ניתוח מורפולוגי</span>
      </h3>
      <button class="toggle-btn" :class="{ 'rotated': isExpanded }" @click.stop="togglePanel">
        <i class="fas fa-chevron-up"></i>
      </button>
    </div>
    
    <div class="analysis-content" v-if="isExpanded">
      <div v-if="selectedWordAnalysis" class="word-analysis">
        <!-- Display the selected word and its analysis -->
        <div class="word-display">
          <div class="hebrew-word">{{ selectedOptionTextFull || selectedWordToken.word }}</div>
          <div class="word-actions">
            <button class="small-btn" @click.stop="copyWordForm" title="העתק צורת מילה">
              העתק מילה
            </button>
            <button class="small-btn secondary" @click.stop="copyLemmaRoot" title="העתק לקסמה+שורש">
              העתק לקסמה+שורש
            </button>
          </div>
          
          <div v-if="selectedWordAnalysis.root" class="root-display">
            <span class="root-label">שורש:</span>
            <span class="root-text">{{ selectedWordAnalysis.root }}</span>
            <div class="root-chips" v-if="rootLetters.length">
              <span v-for="(l, i) in rootLetters" :key="'r-'+i" class="root-chip" title="אות שורש">{{ l }}</span>
            </div>
          </div>

          <div v-if="selectedWordAnalysis.lexeme" class="lexeme-display">
            <span class="lexeme-label">לקסמה:</span>
            <span class="lexeme-text">{{ selectedWordAnalysis.lexeme }}</span>
          </div>
          
          <!-- Manual override notice -->
          <div v-if="manualOverrideActive" class="manual-override-notice">
            <i class="fas fa-pencil-alt"></i>
            <span>ניקוד ידני פעיל עבור מילה זו</span>
            <div class="actions">
              <button class="small-btn" @click.stop="handleClearManualOverride" title="נקה ניקוד ידני">נקה</button>
              <button class="small-btn secondary" @click.stop="openManualNikud" title="ערוך ניקוד ידני">ערוך</button>
            </div>
          </div>
        </div>

        <!-- Morph options selector (if multiple morph analyses exist for selected nikud option) -->
        <div v-if="Array.isArray(morphSummaries) && morphSummaries.length > 1" class="morph-options-section">
          <h4><i class="fas fa-list-ul"></i> אפשרויות ניתוח</h4>
          <div class="morph-option-chips">
            <button
              v-for="(ms, i) in morphSummaries"
              :key="i"
              class="morph-chip"
              :class="{ selected: storeSelectedMorphIndex === i }"
              @click="handleMorphOptionClick(i)"
            >
              {{ (ms.properties && ms.properties.length) ? ms.properties.map(p => p.value).slice(0, 2).join(' • ') : (ms.lexeme || ('אפשרות ' + (i+1))) }}
            </button>
          </div>
        </div>
        
        <!-- Feature badges (key properties) -->
        <div v-if="featureBadges && featureBadges.length" class="badges-row">
          <span v-for="(b, i) in featureBadges" :key="i" class="badge" :title="'מאפיין מורפולוגי'">{{ b }}</span>
          <button class="copy-btn" @click="copyAnalysis" title="העתק ניתוח JSON"><i class="fas fa-copy"></i></button>
        </div>

        <!-- Display properties -->
        <div v-if="selectedWordAnalysis.properties && selectedWordAnalysis.properties.length > 0" class="properties-section">
          <h4><i class="fas fa-tags"></i> תכונות מורפולוגיות</h4>
          <div class="properties-grid">
            <div v-for="(prop, index) in selectedWordAnalysis.properties" :key="index" class="property-item">
              <span class="property-label" :title="labelHelp[prop.label] || ''">{{ prop.label }}:</span>
              <span class="property-value">{{ prop.value }}</span>
            </div>
          </div>
        </div>
        
        <!-- Binyan Information -->
        <div v-if="hasBinyan" class="binyan-section">
          <h4><i class="fas fa-project-diagram"></i> בניין</h4>
          <div class="binyan-display">
            <div class="binyan-content">
              <div class="binyan-name">{{ binyanName }}</div>
              <div v-if="binyanMeaning" class="binyan-meaning">{{ binyanMeaning }}</div>
            </div>
          </div>
        </div>
        
        <!-- Affixes Section -->
        <div v-if="hasAffixes" class="affixes-section">
          <h4><i class="fas fa-puzzle-piece"></i> תחיליות וסיומות</h4>
          <div class="affixes-display">
            <!-- Prefixes -->
            <div v-if="hasPrefixes" class="affixes-group">
              <span class="affixes-label">תחיליות:</span>
              <div class="affixes-chips">
                <span v-for="(p,i) in prefixesChips" :key="'p-'+i" class="affix-chip" title="תחילית">{{ p }}</span>
              </div>
            </div>
            
            <!-- Suffixes -->
            <div v-if="hasSuffixes" class="affixes-group">
              <span class="affixes-label">סופיות:</span>
              <div class="affixes-chips">
                <span v-for="(s,i) in suffixesChips" :key="'s-'+i" class="affix-chip" title="סופית">{{ s }}</span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Raw Data (for debugging) -->
        <div v-if="showRawData" class="raw-data-section">
          <button class="toggle-raw-btn" @click="showRawData = !showRawData">
            {{ showRawData ? 'הסתר נתוני גלם' : 'הצג נתוני גלם' }}
          </button>
          <pre v-if="showRawData" class="raw-data">{{ JSON.stringify(selectedWordAnalysis, null, 2) }}</pre>
        </div>
      </div>
      
      <div v-else class="no-selection">
        <div class="instruction">
          <i class="fas fa-hand-pointer"></i>
          <p>לחץ על מילה בטקסט המנוקד כדי לראות ניתוח מורפולוגי</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { mapGetters, mapActions, mapState } from 'vuex'
import { devLog } from 'shared/js/logger'
import { processMorphology, getMorphologySummary } from '@/utils/morphologyProcessor';

export default {
  name: 'MorphologyPanel',
  
  data() {
    return {
      showRawData: false // Toggle for showing raw data
    };
  },
  
  computed: {
    ...mapState('nakdan', ['selectedWordIndex', 'selectedTokens']),
    ...mapGetters('nakdan', ['selectedWordToken', 'selectedMorphOptions', 'morphSummariesForOption']),
    
    // Root split into consonant letters (basic: strip nikud/taamim and split)
    rootLetters() {
      const r = this.selectedWordAnalysis?.root || '';
      if (!r) return [];
      const base = r.replace(/[\u0591-\u05C7]/g, '');
      return Array.from(base).filter(ch => /[\u05D0-\u05EA]/.test(ch));
    },

    // The exact selected option text (including prefixes), with '|' removed
    selectedOptionTextFull() {
      const token = this.selectedWordToken;
      const idx = this.selectedWordIndex;
      if (!token || !Array.isArray(token.options) || idx == null || idx < 0) return '';
      const optIdx = this.selectedTokens[idx] ?? 0;
      const opt = token.options[optIdx];
      if (Array.isArray(opt) && typeof opt[0] === 'string') {
        return opt[0].replace(/\|/g, '');
      }
      return '';
    },
    
    isExpanded() {
      return this.$store.state.nakdan.morphologyPanel?.isExpanded || false;
    },

    // Whether the selected word has a manual nikud override
    manualOverrideActive() {
      const idx = this.selectedWordIndex;
      if (typeof idx !== 'number' || idx < 0) return false;
      const overrides = this.$store.state.nakdan.manualOverrides || {};
      return typeof overrides[idx] === 'string' && overrides[idx].length > 0;
    },

    // Tooltip help for property labels
    labelHelp() {
      return {
        'חלק דיבר': 'קטגוריה דקדוקית בסיסית (שם, פועל, תואר, תואר הפועל וכד׳)',
        'מין': 'זכר/נקבה במידת הצורך',
        'מספר': 'יחיד/רבים/זוגי',
        'גוף': 'גוף ראשון/שני/שלישי בפועל',
        'זמן': 'עבר/הווה/עתיד/ציווי',
        'בניין': 'תבנית נטייה של הפועל (פעל, נפעל, פיעל, פועל, הפעיל, הופעל, התפעל)',
        'שורש': 'שורש המילה (בד״כ שלושה עיצורים)',
        'תחיליות': 'מיליות/אותיות שנצמדו בתחילת המילה (כגון ו-, ה-, ב-)',
        'סופיות': 'סיומות פרונומינליות/נטיות שנצמדו לסוף המילה'
      };
    },

    // Build summaries for all morph options of the selected nikud option
    morphSummaries() {
      const token = this.selectedWordToken;
      if (!token || !token.options || !Array.isArray(token.options) || token.options.length === 0) return [];

      const tokenIndex = this.selectedWordIndex;
      const selectedOptionIndex = this.selectedTokens[tokenIndex] ?? 0;

      // Prefer cached summaries from Vuex
      const cached = this.morphSummariesForOption(tokenIndex, selectedOptionIndex);
      if (Array.isArray(cached) && cached.length) return cached;

      // Fallback to local computation
      const selectedOption = token.options[selectedOptionIndex];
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
      return summaries;
    },
    
    // Selected morph index from store, scoped by token and nikud option
    storeSelectedMorphIndex() {
      const tokenIdx = this.selectedWordIndex;
      if (tokenIdx == null || tokenIdx < 0) return 0;
      const optIdx = this.selectedTokens[tokenIdx] ?? 0;
      const map = this.selectedMorphOptions || {};
      return (map[tokenIdx] && typeof map[tokenIdx][optIdx] === 'number') ? map[tokenIdx][optIdx] : 0;
    },

    selectedWordAnalysis() {
      // Always reflect current selection; avoid stale cached analysis
      if (!this.selectedWordToken) return null;
      if (this.morphSummaries.length > 0) {
        const idx = Math.max(0, Math.min(this.storeSelectedMorphIndex, this.morphSummaries.length - 1));
        return this.morphSummaries[idx];
      }
      return null;
    },
    // Check if the word has בניין information
    hasBinyan() {
      if (!this.selectedWordAnalysis?.properties) return false;
      return this.selectedWordAnalysis.properties.some(p => p.label === 'בניין');
    },
    
    // Get the binyan name
    binyanName() {
      if (!this.hasBinyan) return '';
      const binyanProp = this.selectedWordAnalysis.properties.find(p => p.label === 'בניין');
      return binyanProp?.value || '';
    },
    
    // Get the binyan meaning
    binyanMeaning() {
      if (!this.binyanName) return '';
      return this.getBinyanMeaning(this.binyanName);
    },
    
    // Check if there are any affixes (prefixes or suffixes)
    hasAffixes() {
      return this.hasPrefixes || this.hasSuffixes;
    },
    
    // Check if the word has prefixes
    hasPrefixes() {
      if (!this.selectedWordAnalysis?.properties) return false;
      const prefixesProp = this.selectedWordAnalysis.properties.find(p => p.label === 'תחיליות');
      return !!prefixesProp?.value;
    },
    
    // Check if the word has suffixes
    hasSuffixes() {
      if (!this.selectedWordAnalysis?.properties) return false;
      const suffixesProp = this.selectedWordAnalysis.properties.find(p => p.label === 'סופיות');
      return !!suffixesProp?.value;
    },
    
    // Get the formatted prefixes list
    prefixesList() {
      if (!this.hasPrefixes) return '';
      const prefixesProp = this.selectedWordAnalysis.properties.find(p => p.label === 'תחיליות');
      return prefixesProp?.value || '';
    },
    // Prefixes as chips (split by commas/bullets to keep full labels)
    prefixesChips() {
      const raw = this.prefixesList;
      if (typeof raw !== 'string' || !raw.trim()) return [];
      return raw.split(/[,•]+/).map(s => s.trim()).filter(Boolean);
    },
    
    // Get the formatted suffixes list
    suffixesList() {
      if (!this.hasSuffixes) return '';
      const suffixesProp = this.selectedWordAnalysis.properties.find(p => p.label === 'סופיות');
      return suffixesProp?.value || '';
    },
    // Suffixes as chips (split by commas/bullets)
    suffixesChips() {
      const raw = this.suffixesList;
      if (typeof raw !== 'string' || !raw.trim()) return [];
      return raw.split(/[,•]+/).map(s => s.trim()).filter(Boolean);
    },

    // Help tooltips for labels
    labelHelp() {
      return {
        'חלק דיבר': 'שם עצם, פועל, תואר וכו\' – חלק הדיבר של המילה.',
        'מין': 'זכר/נקבה.',
        'מספר': 'יחיד/רבים/זוגי.',
        'גוף': 'ראשון/שני/שלישי.',
        'זמן': 'עבר/הווה/עתיד/ציווי.',
        'בניין': 'תבנית נטייה לפעלים (פעל, נפעל, הפעיל, הופעל, פיעל, פועל, התפעל).',
        'מצב': 'מוחלט/נסמך.',
        'תחיליות': 'תחיליות דקדוקיות כגון ו׳ החיבור, ה׳ הידיעה, מילת יחס.',
        'סופיות': 'סיומות נטייה/כינויי שייכות (אם קיימות).'
      };
    },

    // Short description for binyan (if shown)
    binyanMeaning() {
      const name = this.binyanName;
      const map = {
        'פעל': 'יסודי, פעולתי בסיסי.',
        'נפעל': 'בינוני/סביל לעיתים.',
        'הפעיל': 'הסבילות/הפעלה של אחר.',
        'הופעל': 'סביל של הפעיל.',
        'פיעל': 'מגביר/חוזר לעיתים.',
        'פועל': 'סביל של פיעל.',
        'התפעל': 'חוזר/התגברות/הדדיות.'
      };
      return map[name] || '';
    },
    
    // Check if there's any additional info to display
    hasAdditionalInfo() {
      return this.hasBinyan || this.hasAffixes;
    },

    // Build compact badges for key features
    featureBadges() {
      const a = this.selectedWordAnalysis;
      const props = a && Array.isArray(a.properties) ? a.properties : [];
      if (!props.length) return [];
      const wanted = new Set(['חלק דיבר','מין','מספר','גוף','זמן','בניין']);
      const badges = [];
      for (const p of props) {
        if (wanted.has(p.label) && p.value) badges.push(p.value);
      }
      return badges;
    }
  },
  
  methods: {
    ...mapActions('nakdan', [
      'toggleMorphologyPanel',
      'setSelectedMorphOption',
      'ensureMorphSummariesForOption',
      'clearManualNikudOverride',
      'openManualNikud'
    ]),
    async copyWordForm() {
      try {
        const txt = this.selectedOptionTextFull || (this.selectedWordToken?.word ?? '');
        if (txt) await navigator.clipboard.writeText(txt);
      } catch (e) { console.warn('Failed to copy word form', e); }
    },
    async copyLemmaRoot() {
      try {
        const lex = this.selectedWordAnalysis?.lexeme || '';
        const root = this.selectedWordAnalysis?.root || '';
        const txt = [lex, root].filter(Boolean).join(' • ');
        if (txt) await navigator.clipboard.writeText(txt);
      } catch (e) { console.warn('Failed to copy lemma+root', e); }
    },
    
    togglePanel() {
      this.toggleMorphologyPanel();
    },
    
    getBinyanMeaning(binyan) {
      if (!binyan) return '';
      
      const binyanMeanings = {
        'פעל': 'הבניין הבסיסי, מציין פעולה פשוטה',
        'נפעל': 'בניין סביל או פעולה חוזרת',
        'פיעל': 'בניין אינטנסיבי, מחזק את משמעות הפועל',
        'פועל': 'צורה חלופית של פיעל',
        'הפעיל': 'בניין גורם, מציין גרימת פעולה',
        'הופעל': 'צורה סבילה של הפעיל',
        'התפעל': 'בניין רפלקסיבי או הדדי',
        'נִתְפַּעֵל': 'צורה חלופית של התפעל',
        'הִתְפַּעֵל': 'צורה חלופית של התפעל',
        'פוּעַל': 'צורה סבילה של פיעל',
        'הֻפְעַל': 'צורה סבילה של הפעיל',
        'נִפְעַל': 'צורה סבילה של פָּעַל',
        'נִתְפַּעֵל': 'צורה חלופית של התפעל',
        'הִתְפַּעֵל': 'צורה חלופית של התפעל'
      };
      
      return binyanMeanings[binyan] || '';
    },

    // Handle click on a morphology option chip
    handleMorphOptionClick(i) {
      const tokenIdx = this.selectedWordIndex;
      if (tokenIdx == null || tokenIdx < 0) return;
      const optIdx = this.selectedTokens[tokenIdx] ?? 0;
      this.setSelectedMorphOption({ tokenIndex: tokenIdx, optionIndex: optIdx, morphIndex: i });
    },

    // Clear manual nikud override for current token
    handleClearManualOverride() {
      const idx = this.selectedWordIndex;
      if (typeof idx !== 'number' || idx < 0) return;
      this.clearManualNikudOverride(idx);
    },

    async copyAnalysis() {
      try {
        const txt = JSON.stringify(this.selectedWordAnalysis || {}, null, 2);
        await navigator.clipboard.writeText(txt);
        devLog('Morphology analysis copied to clipboard')
      } catch (e) {
        console.warn('Failed to copy analysis', e);
      }
    }
  },
  mounted() {
    // Ensure summaries are available for current selection on mount
    const tokenIdx = this.selectedWordIndex;
    if (typeof tokenIdx === 'number' && tokenIdx >= 0) {
      const optIdx = this.selectedTokens[tokenIdx] ?? 0;
      this.ensureMorphSummariesForOption({ tokenIndex: tokenIdx, optionIndex: optIdx });
    }
  },
  watch: {
    // Reset morph selection when user changes word or nikud option
    selectedWordIndex(newIdx) {
      if (typeof newIdx !== 'number' || newIdx < 0) return;
      const optIdx = this.selectedTokens[newIdx] ?? 0;
      this.$store.dispatch('nakdan/setSelectedMorphOption', {
        tokenIndex: newIdx,
        optionIndex: optIdx,
        morphIndex: 0
      });
      this.ensureMorphSummariesForOption({ tokenIndex: newIdx, optionIndex: optIdx });
    },
    selectedTokens: {
      deep: true,
      handler(val) {
        const tokenIdx = this.selectedWordIndex;
        if (typeof tokenIdx !== 'number' || tokenIdx < 0) return;
        const optIdx = val?.[tokenIdx] ?? 0;
        this.$store.dispatch('nakdan/setSelectedMorphOption', {
          tokenIndex: tokenIdx,
          optionIndex: optIdx,
          morphIndex: 0
        });
        this.ensureMorphSummariesForOption({ tokenIndex: tokenIdx, optionIndex: optIdx });
      }
    }
  }
};
</script>

<style scoped>
/* Base Panel */
.morphology-panel {
  position: fixed;
  right: 0;
  bottom: 0;
  width: 100%;
  max-width: 500px;
  max-height: 75vh;
  background: #fff;
  border-radius: 8px 0 0 0;
  box-shadow: -2px -2px 20px rgba(0, 0, 0, 0.1);
  z-index: 1000;
  transition: transform 0.3s ease;
  transform: translateY(calc(100% - 48px));
  display: flex;
  flex-direction: column;
  pointer-events: none; /* prevent blocking clicks when collapsed */
}

.morphology-panel.expanded {
  transform: translateY(0);
  pointer-events: auto; /* allow interactions when expanded */
}

/* Word header details */
.lexeme-display {
  margin-top: 4px;
  font-size: 0.95rem;
  color: #333;
}
.lexeme-label {
  font-weight: 600;
  margin-left: 6px;
}

/* Feature badges */
.badges-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin: 8px 0 4px;
}
.badge {
  background: #f0f4ff;
  color: #264f99;
  border: 1px solid #d6e2ff;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 0.8rem;
}
.copy-btn {
  margin-inline-start: auto;
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  padding: 4px 8px;
  cursor: pointer;
}
.copy-btn:hover {
  background: #f7f7f7;
}

/* Header */
.panel-header {
  padding: 12px 16px;
  background: #f8f9fa;
  border-bottom: 1px solid #e9ecef;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  pointer-events: auto; /* header should always be clickable */
}

.panel-header h3 {
  margin: 0;
  font-size: 1.1rem;
  color: #2b2d42;
  display: flex;
  align-items: center;
  gap: 8px;
}

.toggle-btn {
  background: #fff;
  border: 1px solid #dee2e6;
  border-radius: 4px;
  padding: 4px 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

/* Manual override notice */
.manual-override-notice {
  margin-top: 8px;
  padding: 8px 10px;
  background: #f1fff7;
  border: 1px solid #cdeedd;
  border-radius: 6px;
  color: #25694f;
  display: flex;
  align-items: center;
  gap: 8px;
}

.manual-override-notice .actions {
  margin-right: auto;
  display: flex;
  gap: 6px;
}

.small-btn {
  padding: 4px 8px;
  border: 1px solid #cdeedd;
  border-radius: 4px;
  background: #ffffff;
  color: #25694f;
  cursor: pointer;
  font-size: 0.85rem;
}

.small-btn.secondary {
  border-color: #d0d7de;
  color: #2b2d42;
}

.toggle-btn.rotated {
  transform: rotate(180deg);
}

/* Content */
.analysis-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

/* Word Display */
.word-display {
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f1f3f5;
  text-align: center;
}

.hebrew-word {
  font-size: 2rem;
  font-weight: 700;
  color: #2b2d42;
  margin: 0 0 8px 0;
  direction: rtl;
  font-family: 'SBL Hebrew', 'Taamey David CLM', 'Frank Ruehl CLM', serif;
}

.root-display {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  padding: 4px 12px;
  background: #f8f9fa;
  border-radius: 12px;
  font-size: 0.95rem;
}

.root-label {
  color: #6c757d;
  font-size: 0.9rem;
}

.root-text {
  font-family: 'SBL Hebrew', 'Taamey David CLM', 'Frank Ruehl CLM', serif;
  font-weight: 600;
  color: #2b2d42;
  direction: rtl;
}

/* Properties Grid */
.properties-section {
  margin: 20px 0;
}

.properties-section h4 {
  margin: 0 0 12px 0;
  color: #495057;
  font-size: 1rem;
  display: flex;
  align-items: center;
  gap: 8px;
}

.properties-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 8px;
}

.property-item {
  background: #f8f9fa;
  padding: 8px 12px;
  border-radius: 6px;
  border-right: 2px solid #e9ecef;
}

.property-label {
  font-size: 0.8rem;
  color: #6c757d;
  margin-bottom: 4px;
}

.property-value {
  font-weight: 500;
  color: #2b2d42;
  direction: rtl;
  font-family: 'SBL Hebrew', 'Taamey David CLM', 'Frank Ruehl CLM', serif;
}

/* Binyan Section */
.binyan-section {
  margin: 20px 0;
  padding: 16px;
  background: #f0f7ff;
  border-radius: 8px;
  border-right: 3px solid #4dabf7;
}

.binyan-section h4 {
  margin: 0 0 8px 0;
  color: #1864ab;
  font-size: 1rem;
  display: flex;
  align-items: center;
  gap: 8px;
}

.binyan-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.binyan-name {
  font-size: 1.3rem;
  font-weight: 700;
  color: #1864ab;
  font-family: 'SBL Hebrew', 'Taamey David CLM', 'Frank Ruehl CLM', serif;
}

.binyan-meaning {
  font-size: 0.9rem;
  color: #5c7cfa;
  line-height: 1.4;
}

/* Affixes Section */
.affixes-section {
  margin: 20px 0;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 8px;
  border-right: 3px solid #adb5bd;
}

.affixes-section h4 {
  margin: 0 0 12px 0;
  color: #495057;
  font-size: 1rem;
  display: flex;
  align-items: center;
  gap: 8px;
}

.affixes-group {
  margin: 8px 0;
}

.affixes-label {
  font-weight: 500;
  color: #6c757d;
  font-size: 0.9rem;
}

.affixes-list {
  font-family: 'SBL Hebrew', 'Taamey David CLM', 'Frank Ruehl CLM', serif;
  color: #2b2d42;
  direction: rtl;
  font-size: 1.1rem;
  margin-top: 4px;
}

/* Affix chips */
.affixes-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  direction: rtl;
  margin-top: 4px;
}
.affix-chip {
  background: #eef3ff;
  color: #264f99;
  border: 1px solid #d6e2ff;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 0.85rem;
  line-height: 1.6;
}

/* Raw Data Toggle */
.raw-data-section {
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px dashed #dee2e6;
}

.toggle-raw-btn {
  background: none;
  border: 1px solid #dee2e6;
  border-radius: 4px;
  padding: 4px 10px;
  font-size: 0.8rem;
  color: #6c757d;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s ease;
}

.toggle-raw-btn:hover {
  background: #f8f9fa;
  color: #495057;
}

.raw-data {
  margin-top: 12px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 6px;
  font-family: 'Fira Code', 'Consolas', monospace;
  font-size: 0.8rem;
  max-height: 200px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-all;
}

/* No Selection State */
.no-selection {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  min-height: 200px;
  color: #adb5bd;
  text-align: center;
  padding: 24px;
}

.instruction {
  max-width: 280px;
  margin: 0 auto;
}

.instruction i {
  font-size: 2.5rem;
  margin-bottom: 16px;
  opacity: 0.7;
}

.instruction p {
  margin: 0;
  line-height: 1.5;
  font-size: 0.95rem;
}

/* Responsive Adjustments */
@media (max-width: 768px) {
  .morphology-panel {
    max-width: 100%;
    max-height: 70vh;
  }
  
  .properties-grid {
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 480px) {
  .properties-grid {
    grid-template-columns: 1fr;
  }
  
  .hebrew-word {
    font-size: 1.8rem;
  }
  
  .panel-header h3 {
    font-size: 1rem;
  }
}

/* RTL Support */
[dir='rtl'] .property-item,
[dir='rtl'] .binyan-content,
[dir='rtl'] .affixes-group {
  text-align: right;
}

[dir='rtl'] .property-value,
[dir='rtl'] .affixes-list {
  font-size: 1.1em;
}
.morphology-panel {
  position: fixed;
  right: 0;
  bottom: 0;
  width: 100%;
  max-width: 450px;
  max-height: 70vh;
  background-color: #fff;
  border-top: 1px solid #e0e0e0;
  border-left: 1px solid #e0e0e0;
  box-shadow: -2px -2px 15px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  transition: all 0.3s ease;
  transform: translateY(calc(100% - 50px));
  display: flex;
  flex-direction: column;
  border-radius: 8px 0 0 0;
  overflow: hidden;
}

.morphology-panel.expanded {
  transform: translateY(0);
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px;
  background: linear-gradient(135deg, #f5f7fa 0%, #e4e8ed 100%);
  border-bottom: 1px solid #d0d7e1;
  cursor: pointer;
  user-select: none;
}

.panel-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #2c3e50;
  display: flex;
  align-items: center;
  gap: 8px;
}

.panel-header h3 i {
  color: #4a6fa5;
}

.toggle-btn {
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid #d0d7e1;
  border-radius: 4px;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  color: #4a6fa5;
}

.toggle-btn:hover {
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.toggle-btn.rotated {
  transform: rotate(180deg);
}

.analysis-content {
  padding: 20px;
  overflow-y: auto;
  flex: 1;
  background-color: #fff;
}

/* Word Display Section */
.word-display {
  text-align: center;
  margin-bottom: 25px;
  padding: 15px;
  background-color: #f9fafc;
  border-radius: 8px;
  border: 1px solid #e1e5eb;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.hebrew-word {
  font-size: 32px;
  font-weight: bold;
  margin-bottom: 10px;
  color: #2c3e50;
  font-family: 'Taamey Frank', 'Taamey Frank CLM', 'Frank Ruehl', 'Arial', sans-serif;
  line-height: 1.2;
  direction: rtl;
  letter-spacing: 1px;
}

.root-display, .pos-display {
  font-size: 15px;
  color: #4a6fa5;
  margin: 8px 0 0;
  direction: rtl;
}

.root-label, .pos-label {
  font-weight: 600;
  color: #5d6d88;
  margin-left: 5px;
}

.root-text, .pos-value {
  font-family: 'Taamey Frank', 'Arial', sans-serif;
  color: #2c3e50;
  font-weight: 500;
}

/* Sections */
.properties-section,
.binyan-section,
.affixes-section {
  margin: 25px 0;
  background: #fff;
  border-radius: 8px;
  border: 1px solid #e1e5eb;
  padding: 15px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
}

.properties-section h4,
.binyan-section h4,
.affixes-section h4 {
  margin: 0 0 15px 0;
  color: #4a6fa5;
  font-size: 15px;
  font-weight: 600;
  padding-bottom: 8px;
  border-bottom: 2px solid #e1e5eb;
  display: flex;
  align-items: center;
  gap: 8px;
}

.properties-section h4::before,
.binyan-section h4::before,
.affixes-section h4::before {
  content: "";
  display: inline-block;
  width: 4px;
  height: 16px;
  background-color: #4a6fa5;
  border-radius: 2px;
}

/* Properties Grid */
.properties-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 12px;
  margin-top: 10px;
}

.property-item {
  display: flex;
  align-items: center;
  padding: 8px 10px;
  background-color: #f9fafc;
  border-radius: 6px;
  border: 1px solid #e1e5eb;
  transition: all 0.2s ease;
}

.property-item:hover {
  background-color: #f0f4f9;
  transform: translateY(-1px);
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.05);
}

.property-label {
  font-weight: 600;
  color: #5d6d88;
  min-width: 70px;
  font-size: 13px;
}

.property-value {
  color: #2c3e50;
  font-weight: 500;
  font-size: 14px;
  flex: 1;
  text-align: right;
  direction: rtl;
  font-family: 'Arial', sans-serif;
}

/* Binyan Section */
.binyan-display {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
  padding: 10px;
  background-color: #f0f4f9;
  border-radius: 6px;
  border-right: 3px solid #4a6fa5;
}

.binyan-name {
  font-size: 16px;
  font-weight: 700;
  color: #2c3e50;
  font-family: 'Taamey Frank', 'Arial', sans-serif;
}

.binyan-meaning {
  font-size: 13px;
  color: #6b7c93;
  font-style: italic;
}

/* Affixes Section */
.affixes-group {
  display: flex;
  align-items: center;
  margin: 8px 0;
  padding: 10px 12px;
  background-color: #f9fafc;
  border-radius: 6px;
  border: 1px dashed #d0d7e1;
  transition: all 0.2s ease;
}

.affixes-group:hover {
  background-color: #f0f4f9;
  border-style: solid;
  border-color: #b8c2cc;
}

.affixes-label {
  font-weight: 600;
  color: #5d6d88;
  font-size: 13px;
  min-width: 60px;
  white-space: nowrap;
}

.affixes-list {
  color: #2c3e50;
  font-weight: 500;
  direction: rtl;
  font-family: 'Taamey Frank', 'Arial', sans-serif;
  font-size: 15px;
  letter-spacing: 0.5px;
  line-height: 1.4;
  flex: 1;
  text-align: right;
}

.no-selection {
  text-align: center;
  padding: 40px 20px;
  color: #6c757d;
}

.instruction {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.instruction i {
  font-size: 2em;
  color: #dee2e6;
}

.instruction p {
  margin: 0;
  font-size: 0.95em;
  line-height: 1.4;
}

/* Scrollbar styling */
.analysis-content::-webkit-scrollbar {
  width: 6px;
}

.analysis-content::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.analysis-content::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.analysis-content::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>
