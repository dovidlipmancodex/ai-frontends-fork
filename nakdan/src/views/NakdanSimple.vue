<template>
  <div class="nakdan-simple">
    <div class="text-input-container">
      <div class="text-options">
        <label for="simple-style" class="visually-hidden">בחר סגנון ניקוד</label>
        <select id="simple-style" v-model="textStyle" class="style-select">
          <option value="modern">Modern Hebrew</option>
          <option value="rabbinic">Rabbinic Hebrew</option>
          <option value="poetic">Poetic Hebrew</option>
        </select>
        <button @click="applyNikud" class="btn btn-primary">החל ניקוד</button>
      </div>
      <label for="simple-input" class="visually-hidden">הטקסט שלך</label>
      <textarea
        id="simple-input"
        v-model="inputText"
        placeholder="הקלד טקסט עברי כאן..."
        class="text-area"
        dir="rtl"
      ></textarea>
    </div>
    
    <div v-if="processedText" class="result-container">
      <h3>תוצאה:</h3>
      <div class="result-text" dir="rtl">
        {{ processedText }}
      </div>
      <div class="result-actions">
        <button @click="copyText" class="btn" aria-label="העתק טקסט מנוקד">
          <i class="far fa-copy" aria-hidden="true"></i> העתק
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { mapState, mapActions } from 'vuex'

export default {
  name: 'NakdanSimple',
  computed: {
    ...mapState('nakdan', ['processedText']),
    inputText: {
      get() {
        return this.$store.state.nakdan.inputText
      },
      set(value) {
        this.$store.commit('nakdan/SET_INPUT_TEXT', value)
      }
    },
    textStyle: {
      get() {
        return this.$store.state.nakdan.textStyle
      },
      set(value) {
        this.$store.commit('nakdan/SET_TEXT_STYLE', value)
      }
    }
  },
  methods: {
    ...mapActions('nakdan', { applyNikudAction: 'applyNikud' }),
    async applyNikud() {
      if (!this.inputText.trim()) return
      try {
        await this.applyNikudAction({ text: this.inputText, style: this.textStyle })
      } catch (e) {
        // error is handled by the store
      }
    },
    copyText() {
      navigator.clipboard.writeText(this.processedText)
      // TODO: Show success message
    }
  }
}
</script>

<style scoped>
.nakdan-simple {
  max-width: 100%;
  margin: 0 auto;
  direction: rtl;
}

.text-input-container {
  margin-bottom: 2rem;
}

.text-options {
  display: flex;
  gap: 1rem;
  margin-bottom: 1rem;
  align-items: center;
}

.style-select {
  padding: 0.5rem;
  border-radius: 4px;
  border: 1px solid #ddd;
}

.text-area {
  width: 100%;
  min-height: 200px;
  padding: 1rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-family: 'Assistant', Arial, sans-serif;
  font-size: 16px;
  resize: vertical;
}

.result-container {
  margin-top: 2rem;
  padding: 1rem;
  border: 1px solid #eee;
  border-radius: 4px;
}

.result-text {
  font-size: 18px;
  line-height: 1.6;
  margin: 1rem 0;
  padding: 1rem;
  background-color: #f9f9f9;
  border-radius: 4px;
  min-height: 100px;
}

.result-actions {
  display: flex;
  justify-content: flex-start;
  gap: 1rem;
}

.btn {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.btn-primary {
  background-color: #42b983;
  color: white;
}

.btn-primary:hover {
  background-color: #3aa876;
}

.btn {
  background-color: #f0f0f0;
  color: #333;
}

.btn:hover {
  background-color: #e0e0e0;
}

.visually-hidden {
  position: absolute;
  left: -10000px;
  top: auto;
  width: 1px;
  height: 1px;
  overflow: hidden;
}
</style>
