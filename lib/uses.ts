// The kinds of business the website has a page for. Each page uses its sample business's photo and ads from
// public/home/<sample>/. The samples are made up; their photos are AI-made and their ads designed by hand.
export type Use = {
  slug: string;
  sample: string;
  business: string; // the sample's name
  name: string; // plural, in a sentence: "salons"
  title: string; // the page's heading
  intro: string;
  photoAlt: string;
  ads: { file: "story" | "feed" | "square"; alt: string; caption: string }[];
  ideas: { title: string; text: string }[];
  photos: string[];
  faqs: { q: string; a: string }[];
};

export const uses: Use[] = [
  {
    slug: "shops",
    sample: "bag",
    business: "Maru Leather",
    name: "shops",
    title: "Product ads for online and local shops",
    intro:
      "Show a new product, a sale or a gift idea without booking a photo shoot. Take a clear photo of the product, add its name and price, and get story, feed and square ads that look like your brand.",
    photoAlt: "Tan leather bag on a workshop table, photographed on a phone",
    ads: [
      { file: "story", alt: "Story ad: Made for every day, ₹3,499, Shop now", caption: "Story: a new product" },
      { file: "feed", alt: "Feed ad: A gift for every day, gift wrapped, ₹3,499", caption: "Feed post: gifting" },
      { file: "square", alt: "Square ad: 20% off this week only, ₹2,799", caption: "Square: a sale" },
    ],
    ideas: [
      { title: "New arrival", text: "Put one product in front of people with its name, price and a link to buy." },
      { title: "Sale or offer", text: "Show the old and new price side by side, with the last day of the sale." },
      { title: "Gift ideas", text: "Before Diwali, Rakhi or a wedding season, show what makes a good gift and how it is wrapped." },
      { title: "Back in stock", text: "Tell people who missed it that their size or colour is available again." },
      { title: "Bestsellers", text: "Turn the product that already sells best into a set of ads for a new audience." },
    ],
    photos: [
      "Photograph the product on a plain table or wall, in daylight from a window.",
      "Fill most of the frame with the product, and keep all of it in the picture.",
      "Take one photo for each colour you sell, so each ad shows the right one.",
    ],
    faqs: [
      { q: "Can I use the photos I already have for my store?", a: "Yes. Use a clear photo that you own or have permission to use, including the ones on your website or marketplace listing." },
      { q: "Will the product look different in the ad?", a: "Not when you use your photo as it is. If you choose an AI scene, check that the product still looks right before you post." },
    ],
  },
  {
    slug: "car-dealers",
    sample: "car",
    business: "Northlane Motors",
    name: "car dealers",
    title: "Ads for car dealers and garages",
    intro:
      "Bring people in for test drives, new arrivals and service offers. Use a photo from your showroom or lot, add the offer, and get ads sized for stories, feeds and listings.",
    photoAlt: "Grey SUV parked on a wet road at dusk",
    ads: [
      { file: "story", alt: "Story ad: Drive it before you decide, test drives this weekend", caption: "Story: test drives" },
      { file: "feed", alt: "Feed ad: New in our showroom, 7 seats, automatic", caption: "Feed post: a new arrival" },
      { file: "square", alt: "Square ad: Monsoon check-up, ₹999 for all models", caption: "Square: a service offer" },
    ],
    ideas: [
      { title: "Test drive weekend", text: "Name the days and the models, and ask people to book a slot." },
      { title: "New in the showroom", text: "Show the car with the two or three facts buyers ask about first." },
      { title: "Service and check-ups", text: "Before the monsoon or a long holiday, offer a check-up at a fixed price." },
      { title: "Exchange offers", text: "Explain the exchange offer and any eligibility conditions without promising a specific valuation." },
      { title: "Used cars", text: "Give each car on your lot its own ad with the year, kilometres and price." },
    ],
    photos: [
      "Shoot the car from a front corner, so both the front and one side show.",
      "Move it away from other cars and clutter if you can.",
      "Early morning or evening light hides reflections and looks warmer.",
    ],
    faqs: [
      { q: "Can I show the price and the finance offer?", a: "Yes. Type the exact figures you want to show. They are set as text on the ad, exactly as you typed them." },
      { q: "Do I need a photo for every model?", a: "Each ad starts from one photo, so a photo of each model gives you the most accurate ads." },
    ],
  },
  {
    slug: "salons",
    sample: "salon",
    business: "Kesh Studio",
    name: "salons",
    title: "Ads for salons, spas and beauty studios",
    intro:
      "Fill appointment slots with ads for new services, first-visit offers and the wedding season. Start from a photo of your work, your space or your team.",
    photoAlt: "Long, glossy dark hair photographed from behind against a terracotta wall",
    ads: [
      { file: "story", alt: "Story ad: Gloss that lasts past the weekend, hair gloss ₹1,800", caption: "Story: a new service" },
      { file: "feed", alt: "Feed ad: First visit? It's 30% off, for new clients", caption: "Feed post: a first-visit offer" },
      { file: "square", alt: "Square ad: Wedding hair, sorted early, trial included", caption: "Square: the wedding season" },
    ],
    ideas: [
      { title: "A new service", text: "Introduce a treatment with its price and how long it takes." },
      { title: "First-visit offer", text: "Give new clients a reason to try you, and say who the offer is for." },
      { title: "Wedding and festival season", text: "Ask brides and families to book trials early, before the dates fill up." },
      { title: "Quiet days", text: "Offer a weekday price to fill the slots that usually stay empty." },
      { title: "Meet the team", text: "Introduce a stylist or therapist with a photo of them at work." },
    ],
    photos: [
      "Use a photo of finished work in soft daylight, not under a strong overhead light.",
      "Ask clients before you use photos of them, and keep their faces out if they prefer.",
      "A tidy corner of your salon makes a good background for offers.",
    ],
    faqs: [
      { q: "Can I promote a service without a photo of a client?", a: "Yes. A photo of your space, your products or a member of your team works well too." },
      { q: "Can I add my booking number or link?", a: "Yes. Add it to the words on the ad and it stays exactly as you typed it." },
    ],
  },
  {
    slug: "cafes",
    sample: "cafe",
    business: "Ground Floor Café",
    name: "cafés",
    title: "Ads for cafés, restaurants and bakeries",
    intro:
      "Tell people nearby about your daily special, your opening hours and your delivery area. A photo of your food or your tables is all you need to start.",
    photoAlt: "Cappuccino and a croissant on a dark wooden café table",
    ads: [
      { file: "story", alt: "Story ad: Coffee and a croissant, ₹249, 8 to 11 am every day", caption: "Story: a daily special" },
      { file: "feed", alt: "Feed ad: Your new corner table, open from Friday", caption: "Feed post: an opening" },
      { file: "square", alt: "Square ad: Breakfast at your door, within 4 km", caption: "Square: delivery" },
    ],
    ideas: [
      { title: "Daily special", text: "Show one dish or combo with its price and the hours it is served." },
      { title: "Opening or new branch", text: "Give the date and the address, so people know where to find you." },
      { title: "Delivery", text: "Say how far you deliver and how people can order." },
      { title: "Seasonal menu", text: "Bring back regulars for a monsoon, winter or festival menu." },
      { title: "Events", text: "Promote a live music night, a quiz or a tasting with the date and time." },
    ],
    photos: [
      "Photograph food by a window, from the angle a guest would see it.",
      "Shoot it as soon as it is served, while it still looks fresh.",
      "Keep the table clear except for what you are selling.",
    ],
    faqs: [
      { q: "Can I make a new ad every day for my specials?", a: "Yes. Your brand is saved, so a new ad only needs a photo, the dish and its price." },
      { q: "Will it work for a cloud kitchen with no seating?", a: "Yes. Use photos of the food and say where you deliver." },
    ],
  },
];

export const useBySlug = (slug: string) => uses.find((u) => u.slug === slug);
