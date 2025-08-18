// Morphology processor for Nakdan Pro
// Adapted from shared/js/morphologies.js

import Long from 'long'
import { stripDiacritics } from '@/utils/nikud'

// Morphology feature constants
const BASEFORM_POS = 0x1f0000
const BASEFORM_POS_ADJECTIVE = 0x10000
const BASEFORM_POS_ADVERB = 0x20000
const BASEFORM_POS_CONJUNCTION = 0x30000
const BASEFORM_POS_NOUN = 0x60000
const BASEFORM_POS_NUMERAL = 0x70000
const BASEFORM_POS_PREPOSITION = 0x80000
const BASEFORM_POS_PRONOUN = 0x90000
const BASEFORM_POS_PROPERNAME = 0xa0000
const BASEFORM_POS_VERB = 0xd0000
const BASEFORM_POS_PARTICIPLE = 0x1a0000

// Gender constants
const BASEFORM_GENDER = 0x600000
const BASEFORM_GENDER_MASCULINE = 0x200000
const BASEFORM_GENDER_FEMININE = 0x400000

// Number constants
const BASEFORM_NUMBER = 0x7000000
const BASEFORM_NUMBER_SINGULAR = 0x1000000
const BASEFORM_NUMBER_PLURAL = 0x2000000
const BASEFORM_NUMBER_DUAL = 0x3000000

// Person constants
const BASEFORM_PERSON = 0x38000000
const BASEFORM_PERSON_1 = 0x8000000
const BASEFORM_PERSON_2 = 0x10000000
const BASEFORM_PERSON_3 = 0x18000000

// Tense constants
const BASEFORM_TENSE = Long.fromString('e00000000', false, 16)
const BASEFORM_TENSE_PAST = Long.fromString('200000000', false, 16)
const BASEFORM_TENSE_PRESENT = Long.fromString('600000000', false, 16)
const BASEFORM_TENSE_FUTURE = Long.fromString('800000000', false, 16)
const BASEFORM_TENSE_IMPERATIVE = Long.fromString('a00000000', false, 16)

// Binyan constants (use Long to avoid precision loss beyond 2^53)
const BASEFORM_BINYAN = Long.fromString('38000000000000', false, 16)
const BASEFORM_BINYAN_PAAL = Long.fromString('08000000000000', false, 16)
const BASEFORM_BINYAN_NIFAL = Long.fromString('10000000000000', false, 16)
const BASEFORM_BINYAN_HIFIL = Long.fromString('18000000000000', false, 16)
const BASEFORM_BINYAN_HUFAL = Long.fromString('20000000000000', false, 16)
const BASEFORM_BINYAN_PIEL = Long.fromString('28000000000000', false, 16)
const BASEFORM_BINYAN_PUAL = Long.fromString('30000000000000', false, 16)
const BASEFORM_BINYAN_HITPAEL = Long.fromString('38000000000000', false, 16)

// Status constants
const BASEFORM_STATUS = Long.fromString('c0000000', false, 16)
const BASEFORM_STATUS_ABSOLUTE = Long.fromString('40000000', false, 16)
const BASEFORM_STATUS_CONSTRUCT = Long.fromString('80000000', false, 16)

// Prefix constants
const PREFIX_FUNCTION_CONJUNCTION = 0x2
const PREFIX_FUNCTION_DEFINITEARTICLE = 0x4
const PREFIX_FUNCTION_PREPOSITION = 0x40

// Human-readable mappings
const POS_NAMES = {
  [BASEFORM_POS_ADJECTIVE]: 'תואר',
  [BASEFORM_POS_ADVERB]: 'תואר פועל',
  [BASEFORM_POS_CONJUNCTION]: 'מילת קישור',
  [BASEFORM_POS_NOUN]: 'שם עצם',
  [BASEFORM_POS_NUMERAL]: 'מספר',
  [BASEFORM_POS_PREPOSITION]: 'מילת יחס',
  [BASEFORM_POS_PRONOUN]: 'כינוי',
  [BASEFORM_POS_PROPERNAME]: 'שם פרטי',
  [BASEFORM_POS_VERB]: 'פועל',
  [BASEFORM_POS_PARTICIPLE]: 'בינוני'
}

const GENDER_NAMES = {
  [BASEFORM_GENDER_MASCULINE]: 'זכר',
  [BASEFORM_GENDER_FEMININE]: 'נקבה'
}

const NUMBER_NAMES = {
  [BASEFORM_NUMBER_SINGULAR]: 'יחיד',
  [BASEFORM_NUMBER_PLURAL]: 'רבים',
  [BASEFORM_NUMBER_DUAL]: 'זוגי'
}

const PERSON_NAMES = {
  [BASEFORM_PERSON_1]: 'גוף ראשון',
  [BASEFORM_PERSON_2]: 'גוף שני',
  [BASEFORM_PERSON_3]: 'גוף שלישי'
}

const TENSE_NAMES = {
  [BASEFORM_TENSE_PAST.toNumber()]: 'עבר',
  [BASEFORM_TENSE_PRESENT.toNumber()]: 'הווה',
  [BASEFORM_TENSE_FUTURE.toNumber()]: 'עתיד',
  [BASEFORM_TENSE_IMPERATIVE.toNumber()]: 'ציווי'
}

// Use string keys to avoid Long vs Number mismatches
const BINYAN_NAMES = {
  [BASEFORM_BINYAN_PAAL.toString()]: 'פעל',
  [BASEFORM_BINYAN_NIFAL.toString()]: 'נפעל',
  [BASEFORM_BINYAN_HIFIL.toString()]: 'הפעיל',
  [BASEFORM_BINYAN_HUFAL.toString()]: 'הופעל',
  [BASEFORM_BINYAN_PIEL.toString()]: 'פיעל',
  [BASEFORM_BINYAN_PUAL.toString()]: 'פועל',
  [BASEFORM_BINYAN_HITPAEL.toString()]: 'התפעל'
}

const STATUS_NAMES = {
  [BASEFORM_STATUS_ABSOLUTE.toNumber()]: 'מוחלט',
  [BASEFORM_STATUS_CONSTRUCT.toNumber()]: 'נסמך'
}

/**
 * Process morphological data from API response
 * @param {Array} morphArray - Array of [bitmask, lexeme] pairs
 * @returns {Object} Processed morphological analysis
 */
export function processMorphology(morphData) {
  // Handle different input formats:
  // 1. Object with bitmask and lexeme properties
  // 2. Array [bitmask, lexeme]
  // 3. Array of arrays [[bitmask, lexeme], ...]
  
  let bitmaskString, lexeme;
  
  if (typeof morphData === 'object' && !Array.isArray(morphData)) {
    // Handle object format { bitmask, lexeme }
    bitmaskString = morphData.bitmask;
    lexeme = morphData.lexeme;
  } else if (Array.isArray(morphData)) {
    // Handle array format [bitmask, lexeme] or [[bitmask, lexeme], ...]
    const firstItem = Array.isArray(morphData[0]) ? morphData[0] : morphData;
    bitmaskString = firstItem[0];
    lexeme = firstItem[1];
  }

  if (!bitmaskString || !lexeme) {
    console.warn('Invalid morphology data format:', morphData);
    return null;
  }

  const bitmask = Long.fromString(bitmaskString)
  const analysis = {
    lexeme,
    features: {},
    humanReadable: {}
  }

  // Extract Part of Speech
  const pos = bitmask.and(BASEFORM_POS).toNumber()
  if (POS_NAMES[pos]) {
    analysis.features.pos = pos
    analysis.humanReadable.pos = POS_NAMES[pos]
  }

  // Extract Gender
  const gender = bitmask.and(BASEFORM_GENDER).toNumber()
  if (GENDER_NAMES[gender]) {
    analysis.features.gender = gender
    analysis.humanReadable.gender = GENDER_NAMES[gender]
  }

  // Extract Number
  const number = bitmask.and(BASEFORM_NUMBER).toNumber()
  if (NUMBER_NAMES[number]) {
    analysis.features.number = number
    analysis.humanReadable.number = NUMBER_NAMES[number]
  }

  // Extract Person
  const person = bitmask.and(BASEFORM_PERSON).toNumber()
  if (PERSON_NAMES[person]) {
    analysis.features.person = person
    analysis.humanReadable.person = PERSON_NAMES[person]
  }

  // Extract Tense
  const tense = bitmask.and(BASEFORM_TENSE).toNumber()
  if (TENSE_NAMES[tense]) {
    analysis.features.tense = tense
    analysis.humanReadable.tense = TENSE_NAMES[tense]
  }

  // Extract Binyan (for verbs) using Long-safe math
  const binyanLong = bitmask.and(BASEFORM_BINYAN)
  const binyanKey = binyanLong.toString()
  if (BINYAN_NAMES[binyanKey]) {
    analysis.features.binyan = binyanKey
    analysis.humanReadable.binyan = BINYAN_NAMES[binyanKey]
  }

  // Extract Status
  const status = bitmask.and(BASEFORM_STATUS).toNumber()
  if (STATUS_NAMES[status]) {
    analysis.features.status = status
    analysis.humanReadable.status = STATUS_NAMES[status]
  }

  // Extract Prefixes
  analysis.prefixes = []
  if (bitmask.and(PREFIX_FUNCTION_CONJUNCTION).toNumber()) {
    analysis.prefixes.push('ו\' החיבור')
  }
  if (bitmask.and(PREFIX_FUNCTION_DEFINITEARTICLE).toNumber()) {
    analysis.prefixes.push('ה\' הידיעה')
  }
  if (bitmask.and(PREFIX_FUNCTION_PREPOSITION).toNumber()) {
    analysis.prefixes.push('מילת יחס')
  }

  return analysis
}

/**
 * Extract root from lexeme (simplified approach)
 * @param {string} lexeme - The lexeme string
 * @returns {string} Extracted root
 */
export function extractRoot(lexeme) {
  if (!lexeme) return ''

  // Normalize: remove nikud/taamim first
  const base = stripDiacritics(String(lexeme))

  // Remove common proclitics and pronominal endings (heuristic)
  let root = base
    .replace(/^(?:ה|ו|ב|כ|ל|מ|ש)/, '') // Common single-letter prefixes
    .replace(/(?:ים|ות|ה|ך|נו|כם|כן|ני|תי|ת|ן)$/,'') // Common suffixes
    .replace(/[אהוי]$/,'') // Final mater lectionis

  return root
}

/**
 * Get morphological summary for display
 * @param {Object} analysis - Processed morphological analysis
 * @returns {Object} Summary for UI display
 */
export function getMorphologySummary(analysis) {
  if (!analysis) return null

  const summary = {
    lexeme: analysis.lexeme,
    root: extractRoot(analysis.lexeme),
    properties: []
  }

  // Add main properties in order of importance
  if (analysis.humanReadable.pos) {
    summary.properties.push({
      label: 'חלק דיבר',
      value: analysis.humanReadable.pos
    })
  }

  if (analysis.humanReadable.binyan) {
    summary.properties.push({
      label: 'בניין',
      value: analysis.humanReadable.binyan
    })
  }

  if (analysis.humanReadable.tense) {
    summary.properties.push({
      label: 'זמן',
      value: analysis.humanReadable.tense
    })
  }

  if (analysis.humanReadable.gender) {
    summary.properties.push({
      label: 'מין',
      value: analysis.humanReadable.gender
    })
  }

  if (analysis.humanReadable.number) {
    summary.properties.push({
      label: 'מספר',
      value: analysis.humanReadable.number
    })
  }

  if (analysis.humanReadable.person) {
    summary.properties.push({
      label: 'גוף',
      value: analysis.humanReadable.person
    })
  }

  if (analysis.humanReadable.status) {
    summary.properties.push({
      label: 'מצב',
      value: analysis.humanReadable.status
    })
  }

  if (analysis.prefixes && analysis.prefixes.length > 0) {
    summary.properties.push({
      label: 'תחיליות',
      value: analysis.prefixes.join(', ')
    })
  }

  return summary
}
