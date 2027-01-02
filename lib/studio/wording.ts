// Comparing what was printed or said with what was asked for. Different ways of writing the same thing are equal.
// A missing, added or changed word is not.

const devanagari = /[\u0900-\u097f]/u;
const western = (s: string) => s.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));

// ---- Labels

// Capitals, spaces, line breaks and punctuation can be read differently from one photo to the next.
// Letters, numbers, decimal points, % and + can't.
const labelKey = (s: string) => western(s).replace(/[™®©℠]/g, "").normalize("NFKC").toLowerCase()
  .replace(/(\d)[.](?=\d)/g, "$1·").replace(/[^\p{L}\p{M}\p{N}·%+]/gu, "");
export const sameLabel = (a: string, b: string) => labelKey(a) === labelKey(b);

// ---- Speech

const small: Record<string, number> = {};
"zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ").forEach((w, n) => { small[w] = n; });
"twenty thirty forty fifty sixty seventy eighty ninety".split(" ").forEach((w, n) => { small[w] = (n + 2) * 10; });
"शून्य एक दो तीन चार पांच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस".split(" ").forEach((w, n) => { small[w] = n; });
Object.assign(small, { पाँच: 5, छः: 6, पच्चीस: 25, तीस: 30, चालीस: 40, पचास: 50, साठ: 60, सत्तर: 70, अस्सी: 80, नब्बे: 90 });
const big: Record<string, number> = { hundred: 100, thousand: 1000, lakh: 100_000, million: 1_000_000, सौ: 100, हज़ार: 1000, हजार: 1000, लाख: 100_000 };
const ordinals: Record<string, string> = { "1st": "first", "2nd": "second", "3rd": "third", "4th": "fourth", "5th": "fifth", "6th": "sixth", "7th": "seventh", "8th": "eighth", "9th": "ninth", "10th": "tenth" };

// "twenty five", "a hundred and fifty" and "२५" become plain digits.
function numbers(list: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < list.length;) {
    const article = list[i] === "a" && list[i + 1] in big;
    if (!(list[i] in small) && !article && !(/^\d+$/.test(list[i]) && list[i + 1] in big)) { out.push(list[i++]); continue; }
    let total = 0, part = article ? 1 : small[list[i]] ?? Number(list[i]), last = part;
    for (i++; i < list.length; i++) {
      const word = list[i];
      if (word in big) {
        if (big[word] === 100) part *= 100;
        else { total += part * big[word]; part = 0; }
        last = big[word];
      } else if (word === "and" && last >= 100 && list[i + 1] in small) continue;
      else if (word in small && ((last >= 20 && last < 100 && last % 10 === 0 && small[word] > 0 && small[word] < 10 && !devanagari.test(word)) || (last >= 100 && small[word] > 0))) {
        part += small[word];
        last = small[word];
      } else break;
    }
    out.push(String(total + part));
  }
  return out;
}

const units: Record<string, string> = { millilitre: "ml", milliliter: "ml", litre: "l", liter: "l", gram: "g", kilogram: "kg", centimetre: "cm", centimeter: "cm", millimetre: "mm", millimeter: "mm" };
const spellings: Record<string, string> = { okay: "ok", grey: "gray", centre: "center", theatre: "theater", fibre: "fiber", cosy: "cozy", jewellery: "jewelry", programme: "program", aluminium: "aluminum", rupee: "rupees", rs: "rupees" };
function spelling(word: string): string {
  const unit = units[word] ?? units[word.replace(/s$/, "")];
  return unit ?? ordinals[word] ?? spellings[word] ?? word
    .replace(/(col|fav|flav|od|hon|hum|lab|neighb|sav|vap|behavi|arm|harb|vig|endeav)our/, "$1or")
    .replace(/([a-z]{3,}[a-z])is(e|ed|es|ing|er|ers|ation)$/, "$1iz$2")
    .replace(/(trave|labe|mode|cance)ll(ed|ing|er|ers)$/, "$1l$2");
}

// Nukta and chandrabindu are often left out of Hindi writing.
const split = (s: string) => western(s).normalize("NFKC").toLowerCase().replace(/['’]/gu, "")
  .normalize("NFD").replace(/\u093c/gu, "").normalize("NFC").replace(/\u0901/gu, "\u0902")
  .replace(/₹\s*(\d[\d,.]*\d|\d)/gu, "$1 rupees ").replace(/\brs\.?\s*(\d[\d,.]*\d|\d)/gu, "$1 rupees ").replace(/\$\s*(\d[\d,.]*\d|\d)/gu, "$1 dollars ")
  .replace(/(\d),(?=\d)/g, "$1").replace(/(\d)\.(?=\d)/g, "$1 point ").replace(/%/g, " percent ").replace(/\bper cent\b/g, "percent").replace(/&/g, " and ")
  .replace(/(\d)(ml|l|g|kg|cm|mm)\b/g, "$1 $2")
  .match(/[\p{L}\p{N}\p{M}]+/gu) ?? [];

// How a word sounds, close enough that "Biotique" and "Biotic" are one brand.
const sound = (w: string) => w.replace(/ph/g, "f").replace(/que$/, "k").replace(/ck/g, "k").replace(/c(?![eiyh])/g, "k").replace(/c(?=[eiy])/g, "s").replace(/([b-df-hj-np-tv-z])\1/g, "$1");

const letters: Record<string, string> = { क: "k", ख: "k", ग: "g", घ: "g", ङ: "n", च: "C", छ: "C", ज: "j", झ: "j", ञ: "n", ट: "t", ठ: "t", ड: "d", ढ: "d", ण: "n", त: "t", थ: "t", द: "d", ध: "d", न: "n", प: "p", फ: "f", ब: "b", भ: "b", म: "m", य: "y", र: "r", ल: "l", व: "v", श: "s", ष: "s", स: "s", ह: "h", "ं": "n" };
// The consonants of a word in either script. Vowels are spelled too many ways in Roman Hindi to compare.
function bones(word: string): string {
  const roman = devanagari.test(word)
    ? [...word].map((c) => letters[c] ?? (/[\u0905-\u0914]/u.test(c) ? "a" : /\d/.test(c) ? c : "")).join("")
    : word.replace(/tion/g, "sn").replace(/ght/g, "t").replace(/c?ch/g, "C").replace(/c(?=[eiy])/g, "s").replace(/ck|c|q/g, "k").replace(/x/g, "ks").replace(/ph/g, "f").replace(/w/g, "v").replace(/z/g, "j");
  return (roman[0] ?? "").replace(/[eiou]/, "a") + roman.slice(1).replace(/[aeiouyh]/g, "").replace(/(.)\1+/g, "$1");
}

function oneApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1);
}

// Names are the words a transcript gets wrong most. Only a capital inside a sentence marks one.
function namesIn(line: string): Set<string> {
  const found = [...line.matchAll(/(?<![.!?।:]\s*|^\s*|[\p{L}\p{N}'’])\p{Lu}[\p{L}'’]{4,}/gu)].map((m) => m[0]);
  const all = line.match(/[\p{L}]+/gu) ?? [];
  return found.length * 2 > all.length ? new Set() : new Set(found.flatMap(split).map(spelling));
}

export function sameSpeech(line: string, heard: string): boolean {
  const names = namesIn(line);
  const sameWord = (a: string, b: string) => {
    if (a === b) return true;
    if (/\d/.test(a + b)) return false;
    if (devanagari.test(a) !== devanagari.test(b)) {
      const [x, y] = [bones(a), bones(b)];
      return !!x && (x === y || (Math.min(x.length, y.length) >= 4 && oneApart(x, y)));
    }
    const [x, y] = [sound(a), sound(b)];
    return x === y || (names.has(a) && x.length >= 5 && x[0] === y[0] && oneApart(x, y));
  };
  // Once with number words as digits, once as said: "barah" and "बारह" only meet as words.
  return [numbers, (list: string[]) => list].some((form) => {
    const want = form(split(line)).map(spelling), got = form(split(heard)).map(spelling);
    if (!want.length || !got.length) return false;
    return want.map(sound).join("") === got.map(sound).join("") || (want.length === got.length && want.every((w, i) => sameWord(w, got[i])));
  });
}
export const spokenWords = (line: string) => split(line).length;
