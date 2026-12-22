// Made-up brands used by the demo. None of them is a customer.
export type BrandId = "snack" | "candle" | "pet";
export type Goal = "launch" | "offer" | "festival";
export type Lang = "en" | "hinglish" | "hi";

export type Brand = {
  id: BrandId;
  name: string;
  product: string;
  price: string;
  offer: string;
  bg: string;
  deep: string;
  pop: string;
  text: string;
};

export const brands: Brand[] = [
  { id: "snack", name: "Chatak", product: "Masala makhana", price: "₹149", offer: "₹119", bg: "#ffc526", deep: "#f2a900", pop: "#d7263d", text: "#3b0a14" },
  { id: "candle", name: "Sanjh", product: "Mogra candle", price: "₹499", offer: "₹399", bg: "#14505c", deep: "#0c3842", pop: "#ffb98a", text: "#fff4e8" },
  { id: "pet", name: "Bholu", product: "Dog biscuits", price: "₹299", offer: "₹239", bg: "#a9d8ff", deep: "#7dbdf0", pop: "#ff6a3d", text: "#10284a" },
];

export const goals: { id: Goal; label: string }[] = [
  { id: "launch", label: "Launch it" },
  { id: "offer", label: "Run an offer" },
  { id: "festival", label: "Holi ad" },
];

export const langs: { id: Lang; label: string }[] = [
  { id: "en", label: "English" },
  { id: "hinglish", label: "Hinglish" },
  { id: "hi", label: "हिन्दी" },
];

// Headlines are two short lines so they fit every size.
export const copy: Record<BrandId, Record<Goal, Record<Lang, [string, string]>>> = {
  snack: {
    launch: { en: ["4 pm hunger,", "sorted."], hinglish: ["4 baje ki bhookh", "ka jawab."], hi: ["4 बजे की भूख", "का जवाब।"] },
    offer: { en: ["More crunch,", "less price."], hinglish: ["Crunch zyada,", "daam kam."], hi: ["क्रंच ज़्यादा,", "दाम कम।"] },
    festival: { en: ["Colour first,", "crunch next."], hinglish: ["Pehle rang,", "phir crunch."], hi: ["पहले रंग,", "फिर क्रंच।"] },
  },
  candle: {
    launch: { en: ["Same room,", "new mood."], hinglish: ["Ghar wahi,", "mood naya."], hi: ["घर वही,", "मूड नया।"] },
    offer: { en: ["Slow evenings,", "for less."], hinglish: ["Sukoon wali", "shaam, sasti."], hi: ["सुकून वाली", "शाम, सस्ती।"] },
    festival: { en: ["After the", "colours, calm."], hinglish: ["Rang ke baad,", "sukoon."], hi: ["रंग के बाद,", "सुकून।"] },
  },
  pet: {
    launch: { en: ["Good dog?", "Good biscuit."], hinglish: ["Achha bachcha?", "Achha biscuit."], hi: ["अच्छा बच्चा?", "अच्छा बिस्कुट।"] },
    offer: { en: ["More treats,", "same budget."], hinglish: ["Treats zyada,", "budget wahi."], hi: ["ट्रीट ज़्यादा,", "बजट वही।"] },
    festival: { en: ["Colours for us,", "treats for him."], hinglish: ["Rang hamare,", "treats uske."], hi: ["रंग हमारे,", "ट्रीट उसके।"] },
  },
};
