// Hebrew nikud utilities
// - stripDiacritics: remove all Hebrew combining marks (niqqud + taamim)
// - normalizeCombining: lightweight normalization to keep at most one vowel per base letter

const VOWELS = new Set(['\u05B0','\u05B1','\u05B2','\u05B3','\u05B4','\u05B5','\u05B6','\u05B7','\u05B8','\u05B9','\u05BB','\u05BA']);
const SPECIAL = new Set(['\u05BC','\u05BD','\u05BF','\u05C1','\u05C2','\u05C7']);

export function stripDiacritics(str = '') {
  return String(str).replace(/[\u0591-\u05C7]/g, '');
}

export function normalizeCombining(str = '') {
  const isComb = (ch) => /[\u0591-\u05C7]/.test(ch);
  const out = [];
  const chars = Array.from(String(str));
  let i = 0;
  while (i < chars.length) {
    const ch = chars[i];
    out.push(ch);
    i++;
    if (/[\u0590-\u05FF]/.test(ch)) {
      let vowelAdded = false;
      const seen = new Set();
      while (i < chars.length && isComb(chars[i])) {
        const m = chars[i];
        const isVowel = VOWELS.has(m);
        if (isVowel) {
          if (!vowelAdded) {
            out.push(m);
            vowelAdded = true;
          }
        } else if (SPECIAL.has(m)) {
          const key = 'S:' + m;
          if (!seen.has(key)) {
            out.push(m);
            seen.add(key);
          }
        }
        i++;
      }
    }
  }
  return out.join('');
}

export default { stripDiacritics, normalizeCombining };
