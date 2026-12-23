// Made-up businesses used by the demo. None of them is a customer.
export type BusinessId = "shop" | "auto" | "spa" | "salon" | "clinic" | "cafe";
export type Lang = "en" | "hinglish" | "hi";

export type Goal = {
  label: string;
  headline: Record<Lang, string>;
  detail: string;
  cta: { en: string; hi: string };
};

export type Business = {
  id: BusinessId;
  type: string;
  name: string;
  photo: string;
  alt: string;
  // Which part of the photo to keep when a size crops it.
  focus: string;
  color: string;
  onColor: string;
  // Colours for the phone and prints in the homepage's 3D picture, from light to dark.
  ramp: string[];
  font: "serif" | "condensed" | "sans";
  goals: [Goal, Goal, Goal];
};

export const langs: { id: Lang; label: string }[] = [
  { id: "en", label: "English" },
  { id: "hinglish", label: "Hinglish" },
  { id: "hi", label: "हिन्दी" },
];

export const businesses: Business[] = [
  {
    id: "shop",
    type: "E-commerce",
    name: "Maru Leather",
    photo: "/samples/handbag.jpg",
    alt: "Tan leather handbag on a stone plinth",
    focus: "50% 82%",
    color: "#4a2412",
    onColor: "#fff3e4",
    ramp: ["#fff0de", "#e0a068", "#9a5426", "#4a2412"],
    font: "serif",
    goals: [
      { label: "Product intro", headline: { en: "The bag that goes with everything", hinglish: "Ek bag, har outfit ke saath", hi: "एक बैग, हर आउटफ़िट के साथ" }, detail: "₹3,499", cta: { en: "Shop now", hi: "अभी ख़रीदें" } },
      { label: "Sale", headline: { en: "20% off, this week only", hinglish: "Sirf is hafte, 20% off", hi: "सिर्फ़ इस हफ़्ते, 20% की छूट" }, detail: "₹2,799", cta: { en: "Shop the sale", hi: "सेल देखें" } },
      { label: "Gifting", headline: { en: "A gift she'll carry every day", hinglish: "Aisa gift jo roz kaam aaye", hi: "ऐसा तोहफ़ा जो रोज़ काम आए" }, detail: "Gift wrapped", cta: { en: "Send a gift", hi: "तोहफ़ा भेजें" } },
    ],
  },
  {
    id: "auto",
    type: "Automotive",
    name: "Northlane Motors",
    photo: "/samples/suv.jpg",
    alt: "Dark grey SUV on wet asphalt at dusk",
    focus: "50% 78%",
    color: "#14233d",
    onColor: "#ffffff",
    ramp: ["#ffd2b0", "#93a9d2", "#3a5a9a", "#182a4c"],
    font: "condensed",
    goals: [
      { label: "Test drive", headline: { en: "Drive it before you decide", hinglish: "Pehle chalao, phir decide karo", hi: "पहले चलाइए, फिर तय कीजिए" }, detail: "Weekend slots open", cta: { en: "Book a test drive", hi: "टेस्ट ड्राइव बुक करें" } },
      { label: "New arrival", headline: { en: "Now in our showroom", hinglish: "Ab hamare showroom mein", hi: "अब हमारे शोरूम में" }, detail: "7 seats, automatic", cta: { en: "See it today", hi: "आज ही देखें" } },
      { label: "Service offer", headline: { en: "Monsoon check-up for your car", hinglish: "Baarish se pehle car check-up", hi: "बारिश से पहले कार चेक-अप" }, detail: "₹999", cta: { en: "Book a service", hi: "सर्विस बुक करें" } },
    ],
  },
  {
    id: "spa",
    type: "Spa",
    name: "Sthira Spa",
    photo: "/samples/spa.jpg",
    alt: "Woman relaxing during a head massage",
    focus: "50% 55%",
    color: "#2f3d2a",
    onColor: "#f6f3e8",
    ramp: ["#f6f3e8", "#b9c79c", "#6d8458", "#2f3d2a"],
    font: "serif",
    goals: [
      { label: "Signature service", headline: { en: "An hour with nothing to do", hinglish: "Ek ghanta, sirf aapke liye", hi: "एक घंटा, सिर्फ़ आपके लिए" }, detail: "60 minutes, ₹2,200", cta: { en: "Book your hour", hi: "अपना समय बुक करें" } },
      { label: "Weekday offer", headline: { en: "Quiet Tuesdays, 25% off", hinglish: "Shaant Tuesday, 25% off", hi: "शांत मंगलवार, 25% की छूट" }, detail: "Every Tuesday", cta: { en: "Reserve a slot", hi: "समय चुनें" } },
      { label: "Gift card", headline: { en: "Give someone a slow afternoon", hinglish: "Kisi ko sukoon gift karein", hi: "किसी को सुकून का तोहफ़ा दें" }, detail: "From ₹1,500", cta: { en: "Buy a gift card", hi: "गिफ़्ट कार्ड लें" } },
    ],
  },
  {
    id: "salon",
    type: "Salon",
    name: "Kesh Studio",
    photo: "/samples/salon.jpg",
    alt: "Long glossy wavy hair seen from behind",
    focus: "50% 30%",
    color: "#7a2f1a",
    onColor: "#fff1e8",
    ramp: ["#fff1e8", "#f0a07c", "#c2502c", "#7a2f1a"],
    font: "sans",
    goals: [
      { label: "New service", headline: { en: "Gloss that lasts past the weekend", hinglish: "Shine jo weekend ke baad bhi rahe", hi: "चमक जो वीकेंड के बाद भी रहे" }, detail: "Hair gloss, ₹1,800", cta: { en: "Book a chair", hi: "अपॉइंटमेंट लें" } },
      { label: "First visit", headline: { en: "First visit? It's 30% off", hinglish: "Pehli visit par 30% off", hi: "पहली विज़िट पर 30% की छूट" }, detail: "New clients", cta: { en: "Book now", hi: "अभी बुक करें" } },
      { label: "Wedding season", headline: { en: "Shaadi hair, sorted early", hinglish: "Shaadi ke baal, time se book", hi: "शादी के बाल, समय से बुक" }, detail: "Trial included", cta: { en: "Plan your look", hi: "अपना लुक चुनें" } },
    ],
  },
  {
    id: "clinic",
    type: "Clinic",
    name: "Dantam Dental",
    photo: "/samples/clinic.jpg",
    alt: "Smiling dentist holding a tablet in a bright clinic",
    focus: "50% 12%",
    color: "#0f4f78",
    onColor: "#ffffff",
    ramp: ["#ffffff", "#9fd0ea", "#2b84b8", "#0f4f78"],
    font: "sans",
    goals: [
      { label: "Book a check-up", headline: { en: "Time for your six-month check-up?", hinglish: "Chhe mahine ho gaye? Check-up karaiye", hi: "छह महीने हो गए? चेक-अप कराइए" }, detail: "30 minutes, ₹500", cta: { en: "Book a visit", hi: "विज़िट बुक करें" } },
      { label: "Meet the doctor", headline: { en: "A dentist who explains first", hinglish: "Pehle samjhana, phir ilaaj", hi: "पहले समझाना, फिर इलाज" }, detail: "Hindi and English", cta: { en: "Meet the team", hi: "टीम से मिलें" } },
      { label: "New timings", headline: { en: "Now open till 9 pm", hinglish: "Ab raat 9 baje tak khula", hi: "अब रात 9 बजे तक खुला" }, detail: "Monday to Saturday", cta: { en: "Pick a time", hi: "समय चुनें" } },
    ],
  },
  {
    id: "cafe",
    type: "Local business",
    name: "Ground Floor Café",
    photo: "/samples/cafe.jpg",
    alt: "Flat white and a croissant on a dark wooden table",
    focus: "50% 82%",
    color: "#231a15",
    onColor: "#fbeedd",
    ramp: ["#fbeedd", "#d2a57a", "#7a4c2e", "#33241c"],
    font: "condensed",
    goals: [
      { label: "Daily special", headline: { en: "Coffee and a croissant, ₹249", hinglish: "Coffee aur croissant, ₹249", hi: "कॉफ़ी और क्रोसाँ, ₹249" }, detail: "8 to 11 am", cta: { en: "Find us", hi: "रास्ता देखें" } },
      { label: "New opening", headline: { en: "Your new corner table", hinglish: "Aapki nayi corner table", hi: "आपकी नई कॉर्नर टेबल" }, detail: "Open from Friday", cta: { en: "Get directions", hi: "रास्ता देखें" } },
      { label: "Order online", headline: { en: "Breakfast, still warm, at your door", hinglish: "Garam nashta, aapke darwaze par", hi: "गरम नाश्ता, आपके दरवाज़े पर" }, detail: "Within 4 km", cta: { en: "Order now", hi: "ऑर्डर करें" } },
    ],
  },
];
