// ─────────────────────────────────────────────────────────────
// LUXEVA — Default CMS settings content (bilingual)
// The seed script writes these into WebsiteSettings (with real
// image URLs from the pool). The client falls back to this when
// a key is missing.
// ─────────────────────────────────────────────────────────────
import type { SiteSettings } from "./types";

// Image tokens are replaced by the seed with real pool URLs.
// The client-side fallback uses generic editorial placeholders.
export const IMAGE_TOKENS = {
  hero1: "hero.0",
  hero2: "hero.1",
  hero3: "hero.2",
  womenMain: "women_campaign.0",
  womenSub: "women_dress.0",
  menMain: "men_suit.0",
  storyImg: "boutique.0",
  storyImg2: "boutique.1",
  limitedImg: "jewelry.0",
  lookbook: "lookbook",
  campaigns: "women_campaign",
} as const;

export const defaultSettings: Record<string, unknown> = {
  "site.announcement": {
    enabled: true,
    text: {
      en: "Complimentary nationwide shipping on orders over 50,000৳ — The Éclat d'Or collection has arrived",
      bn: "৫০,০০০৳ এর বেশি অর্ডারে ফ্রি সারাদেশে শিপিং — একলা দর কালেকশন এসে গেছে",
    },
  },
  "site.tagline": { en: "Elegance Beyond Time.", bn: "কালের অতীত রূপের নিখুঁত প্রতিধ্বনি।" },

  "hero.slides": [
    {
      image: "IMG:hero1",
      titleEn: "Éclat d'Or",
      titleBn: "একলা দর",
      subtitleEn: "Autumn/Winter 2025 — molten gold meets midnight wool.",
      subtitleBn: "শরৎ/শীত ২০২৫ — গলিত সোনার সাথে মধ্যরাতের উলের মিলন।",
      ctaEn: "Shop the Collection",
      ctaBn: "কালেকশন কিনুন",
      link: "/collection/eclat-dor",
    },
    {
      image: "IMG:hero2",
      titleEn: "The Art of Tailoring",
      titleBn: "টেইলরিংয়ের শিল্প",
      subtitleEn: "Sovereign tailoring for the contemporary gentleman.",
      subtitleBn: "সমসাময়িক ভদ্রলোকের জন্য সভরিন টেইলরিং।",
      ctaEn: "Discover Men",
      ctaBn: "পুরুষদের দেখুন",
      link: "/men",
    },
    {
      image: "IMG:hero3",
      titleEn: "Ivory Reverie",
      titleBn: "আইভরি রেভারি",
      subtitleEn: "Weightless silk in every shade of dawn.",
      subtitleBn: "ভোরের প্রতিটি রঙে ওজনহীন সিল্ক।",
      ctaEn: "Discover Women",
      ctaBn: "মহিলাদের দেখুন",
      link: "/women",
    },
  ],

  "home.sectionHead": {
    newSeason: { en: "The New Season", bn: "নতুন সিজন" },
    newSeasonSub: { en: "Éclat d'Or — Autumn/Winter 2025", bn: "একলা দর — শরৎ/শীত ২০২৫" },
  },
  "home.newSeason": { image: "IMG:womenMain", collectionSlug: "eclat-dor" },
  "home.menBanner": {
    image: "IMG:menMain",
    titleEn: "The Gentleman's Code",
    titleBn: "ভদ্রলোকের সংকেত",
    subEn: "Sovereign suits, cashmere overcoats, hand-sewn shoes.",
    subBn: "সভরিন স্যুট, ক্যাশমিয়ার ওভারকোট, হাতে-সেলাই জুতো।",
    link: "/men",
  },
  "home.womenBanner": {
    image: "IMG:womenSub",
    titleEn: "The Modern Muse",
    titleBn: "আধুনিক মিউজ",
    subEn: "Bias-cut silk, sculpted knits, evening drama.",
    subBn: "বায়াস-কাট সিল্ক, ভাস্কর্যখচিত নিট, সন্ধ্যার নাটকীয়তা।",
    link: "/women",
  },
  "home.limited": {
    image: "IMG:limitedImg",
    titleEn: "Héritage Or — 300 Pieces. No More.",
    titleBn: "হেরিটেজ ওর — ৩০০টি। আর নয়।",
    subtitleEn: "A numbered edition of our first automatic watch. When the last piece is sold, the mould is retired.",
    subtitleBn: "আমাদের প্রথম অটোমেটিক ঘড়ির সংখ্যাযুক্ত সংস্করণ। শেষ পরিধান বিক্রির পর ছাঁচ অবসরে চলে যাবে।",
    link: "/product/heritage-or-automatic-39",
  },
  "home.story": {
    titleEn: "Founded on a Single Belief",
    titleBn: "একটি বিশ্বাসে প্রতিষ্ঠিত",
    bodyEn: "LUXEVA was born in a small atelier with one conviction: that true luxury is not loud, it is lasting. Every piece we make is designed to outlive seasons and trends — cut by hand, finished by hand, and made to be worn for decades, not photographed for days. From our First atelier to the world, we remain a house of quiet obsessions.",
    bodyBn: "লাক্সেভা জন্মেছে একটি ক্ষুদ্র অ্যাটেলিয়েতে একটি বিশ্বাস থেকে: প্রকৃত বিলাসিতা চিৎকার করে না, এটি স্থায়ী হয়। আমরা প্রতিটি নিদর্শন ঋতু ও প্রবণতার অতীতে টিকে থাকার জন্য গড়ি — হাতে কাটা, হাতে সম্পন্ন, দিনের ছবির জন্য নয়, দশকের পরিধানের জন্য তৈরি। আমাদের প্রথম অ্যাটেলিয়ে থেকে বিশ্বজুড়ে — আমরা স্থির আবেগের ঘরানা।",
    image: "IMG:storyImg",
  },

  "lookbook.items": [
    { image: "IMG:lookbook.0", titleEn: "Look 01 — The Arrival", titleBn: "লুক ০১ — আগমন", tagEn: "Éclat d'Or", tagBn: "একলা দর" },
    { image: "IMG:lookbook.1", titleEn: "Look 02 — Champagne Hour", titleBn: "লুক ০২ — শ্যাম্পেন প্রহর", tagEn: "Ivory Reverie", tagBn: "আইভরি রেভারি" },
    { image: "IMG:lookbook.2", titleEn: "Look 03 — Monochrome Study", titleBn: "লুক ০৩ — একরঙা পাঠ", tagEn: "Noir Atelier", tagBn: "নোয়া অ্যাটেলিয়ে" },
    { image: "IMG:lookbook.3", titleEn: "Look 04 — The Long Weekend", titleBn: "লুক ০৪ — দীর্ঘ ছুটি", tagEn: "La Riviera", tagBn: "লা রিভিয়েরা" },
    { image: "IMG:lookbook.4", titleEn: "Look 05 — Wool & Gold", titleBn: "লুক ০৫ — উল ও সোনা", tagEn: "Éclat d'Or", tagBn: "একলা দর" },
    { image: "IMG:lookbook.5", titleEn: "Look 06 — First Light", titleBn: "লুক ০৬ — প্রথম আলো", tagEn: "Ivory Reverie", tagBn: "আইভরি রেভারি" },
    { image: "IMG:lookbook.6", titleEn: "Look 07 — The Entrance", titleBn: "লুক ০৭ — প্রবেশ", tagEn: "Noir Atelier", tagBn: "নোয়া অ্যাটেলিয়ে" },
    { image: "IMG:lookbook.7", titleEn: "Look 08 — Coastal Silence", titleBn: "লুক ০৮ — উপকূলীয় নীরবতা", tagEn: "La Riviera", tagBn: "লা রিভিয়েরা" },
  ],

  "campaigns.items": [
    {
      slug: "eclat-dor", image: "IMG:campaigns.0",
      titleEn: "Éclat d'Or — The Golden Hour", titleBn: "একলা দর — সোনালি প্রহর",
      descEn: "Shot in a shuttered theatre in old Dhaka, the AW25 campaign pairs molten gold light with midnight wool. Sculptural coats, champagne knits and the season's defining watch.",
      descBn: "পুরান ঢাকার বন্ধ থিয়েটারে ধারণকৃত — শরৎ/শীত ২৫ ক্যাম্পেইন গলিত সোনার আলো ও মধ্যরাতের উলকে জুড়ে দেয়। ভাস্কর্যখচিত কোট, শ্যাম্পেন নিট ও এই মৌসুমের সংজ্ঞাসূচক ঘড়ি।",
      year: "2025",
    },
    {
      slug: "ivory-reverie", image: "IMG:campaigns.1",
      titleEn: "Ivory Reverie — Dawn Studies", titleBn: "আইভরি রেভারি — ভোরের পাঠ",
      descEn: "Bias-cut silk photographed at first light across the Padma delta. A collection about weightlessness — and the gravity of being adored.",
      descBn: "পদ্মা ব-দ্বীপের প্রথম আলোয় ধারণকৃত বায়াস-কাট সিল্ক। ওজনহীনতার সংগ্রহ — এবং প্রশংসিত হওয়ার মহাকর্ষ।",
      year: "2026",
    },
    {
      slug: "noir-atelier", image: "IMG:campaigns.2",
      titleEn: "Noir Atelier — After Midnight", titleBn: "নোয়া অ্যাটেলিয়ে — মধ্যরাত পরে",
      descEn: "Evening dressing for candlelit rooms: liquid pleats, velvet clutches and an onyx-dialled watch. Black, but never simple.",
      descBn: "মোমবাতির ঘরের সন্ধ্যার পোশাক: তরল ভাঁজ, ভেলভেট ক্লাচ ও অনিক্স-ডায়াল ঘড়ি। কালো, কিন্তু কখনো সাদামাটা নয়।",
      year: "2025",
    },
    {
      slug: "la-riviera", image: "IMG:campaigns.3",
      titleEn: "La Riviera — The Endless Summer", titleBn: "লা রিভিয়েরা — অনন্ত গ্রীষ্ম",
      descEn: "Linen, salt air and unhurried afternoons on the Cox's Bazar coast. The resort wardrobe for those who never really leave.",
      descBn: "কক্সবাজারের উপকূলে লিনেন, লবণ-বাতাস ও অবাধ অপরাহ্ন। যারা সত্যিই চলে যায় না — তাদের রিসোর্ট ওয়ারড্রোব।",
      year: "2026",
    },
  ],

  "about.content": {
    heroImage: "IMG:storyImg",
    image2: "IMG:storyImg2",
    titleEn: "The House of Quiet Obsession",
    titleBn: "স্থির আবেগের ঘরানা",
    bodyEn: "LUXEVA was founded on a single belief: true luxury is not loud — it is lasting. What began as a two-person atelier making hand-finished coats has become an international house of tailoring, leather goods, horology and jewellery, yet every piece still passes through the same hands-on standards: measured twice, cut once, finished until it deserves the name inside the collar.\n\nWe design for decades, not seasons. We choose materials the way one chooses friends — carefully, for character, and for how they age. Our cashmere is Grade-A and traceable. Our leather comes from tanneries we have visited and revisited. Our gold is recycled where it can be, and our silks are woven at a mill that has supplied couture houses for three generations.\n\nThe name LUXEVA carries two promises: luxury, and eva — the evening hour when everything beautiful slows down and is finally seen.",
    bodyBn: "লাক্সেভা প্রতিষ্ঠিত হয়েছে একটি বিশ্বাস থেকে: প্রকৃত বিলাসিতা চিৎকার করে না — এটি স্থায়ী হয়। হাতে-সম্পন্ন কোট বানানো দুই ব্যক্তির অ্যাটেলিয়ে থেকে শুরু করে আজ আমরা টেইলরিং, লেদার সামগ্রী, হরোলজি ও জুয়েলারির আন্তর্জাতিক ঘরানা — তবু প্রতিটি নিদর্শন একই হাতে-করা মানদণ্ড পার হয়: দুইবার মাপা, একবার কাটা, কলারের ভিতরের নামটি অর্জনের মতো সম্পন্ন।\n\nআমরা ঋতুর জন্য নয়, দশকের জন্য ডিজাইন করি। উপকরণ বাছি বন্ধু বাছাইয়ের মতো — সতর্কভাবে, চরিত্রের জন্য এবং কীভাবে বয়স বাড়ে তার জন্য। আমাদের ক্যাশমিয়ার গ্রেড-এ ও উৎস-সন্ধানযোগ্য। লেদার আসে এমন ট্যানারি থেকে যেখানে আমরা বারবার গিয়েছি। সোনা যতটা সম্ভব রিসাইকেল, আর সিল্ক বোনা এমন কারখানায় যা তিন প্রজন্ম কাউচার ঘরানাকে সরবরাহ করেছে।\n\nলাক্সেভা নামটি দুটি প্রতিশ্রুতি বহন করে: লাক্স (luxury), এবং এভা — সেই সন্ধ্যার প্রহর যখন সব সুন্দর কিছু ধীর হয়ে অবশেষে দেখা যায়।",
    values: [
      { titleEn: "Craft Above Speed", titleBn: "দ্রুততার ঊর্ধ্বে কারুকাজ", descEn: "Twelve hours of handwork in a single handbag. We release fewer pieces, finished properly.", descBn: "একটি হ্যান্ডব্যাগে বারো ঘণ্টা হাতের কাজ। আমরা কম নিদর্শন বাজারে আনি, সঠিকভাবে সম্পন্ন।" },
      { titleEn: "Materials With Memory", titleBn: "স্মৃতিবাহী উপকরণ", descEn: "Grade-A cashmere, traceable leather, recycled gold — chosen for how beautifully they age.", descBn: "গ্রেড-এ ক্যাশমিয়ার, উৎস-সন্ধানযোগ্য লেদার, রিসাইকেল সোনা — নির্বাচিত সুন্দর বয়সের জন্য।" },
      { titleEn: "Service as Ceremony", titleBn: "সেবা যেন অনুষ্ঠান", descEn: "Every order leaves wrapped by hand with a written note. Our concierge replies within a day.", descBn: "প্রতিটি অর্ডার হাতে মোড়া, লেখা নোটসহ যাত্রা করে। আমাদের সহায়তা দল একদিনেই উত্তর দেয়।" },
      { titleEn: "Quiet by Design", titleBn: "নকশাতেই স্থিরতা", descEn: "No shouting logos. Our monogram is blind-embossed — for those who know, that is enough.", descBn: "চিৎকার করা লোগো নয়। আমাদের মনোগ্রাম ব্লাইন্ড-এমবস — যারা জানেন, তাদের জন্যই এটি।" },
    ],
  },

  "contact.info": {
    addressEn: "Maison LUXEVA, House 27, Road 11, Banani, Dhaka 1213, Bangladesh",
    addressBn: "মেজন লাক্সেভা, বাড়ি ২৭, রোড ১১, বনানী, ঢাকা ১২১৩, বাংলাদেশ",
    phone: "+880 1711-000000",
    email: "concierge@luxeva.com",
    hoursEn: "Client concierge: Sat–Thu, 10:00–20:00 (GMT+6)",
    hoursBn: "ক্লায়েন্ট সহায়তা: শনি–বৃহস্পতি, ১০:০০–২০:০০ (জিএমটি+৬)",
  },

  "footer.about": {
    en: "LUXEVA is an international house of quiet luxury — tailoring, leather goods, horology and jewellery made to outlive seasons. Elegance Beyond Time.",
    bn: "লাক্সেভা একটি আন্তর্জাতিক স্থির-বিলাসিতার ঘরানা — টেইলরিং, লেদার সামগ্রী, হরোলজি ও জুয়েলারি, ঋতুর অতীতে টিকে থাকার জন্য গড়া। কালের অতীত রূপের নিখুঁত প্রতিধ্বনি।",
  },
  "social.links": {
    instagram: "https://instagram.com/luxeva",
    facebook: "https://facebook.com/luxeva",
    x: "https://x.com/luxeva",
    youtube: "https://youtube.com/@luxeva",
    pinterest: "https://pinterest.com/luxeva",
    whatsapp: "https://wa.me/8801711000000",
  },
  "seo.meta": {
    titleEn: "LUXEVA — Elegance Beyond Time | Luxury Fashion House",
    titleBn: "লাক্সেভা — কালের অতীত রূপের প্রতিধ্বনি | বিলাসবহুল ফ্যাশন ঘরানা",
    descriptionEn: "Discover LUXEVA: couture-grade womenswear, sovereign menswear, leather goods, timepieces and jewellery. Complimentary nationwide shipping.",
    descriptionBn: "লাক্সেভা আবিষ্কার করুন: কাউচার-মানের মহিলাদের পোশাক, সভরিন পুরুষদের পোশাক, লেদার সামগ্রী, ঘড়ি ও জুয়েলারি। সারাদেশে ফ্রি শিপিং।",
  },
  "shop.shipping": {
    standard: 120,
    express: 350,
    freeThreshold: 50000,
    noteEn: "Standard 3–5 days, Express next day inside Dhaka.",
    noteBn: "স্ট্যান্ডার্ড ৩–৫ দিন, এক্সপ্রেস ঢাকায় পরদিন।",
  },
  "shop.tax": { rate: 5 },
  "payment.config": {
    codEnabled: true,
    onlineEnabled: true,
    bkashNumber: "01711-000000 (Merchant)",
    bankInfo: "LUXEVA Ltd. — City Bank, Banani Branch, A/C 1402-XXXXXXX-1",
    instructionsEn: "Send the exact amount to our bKash merchant number, then enter your Transaction ID below. Our team verifies payments within 24 hours — your order ships once verified.",
    instructionsBn: "আমাদের বিকাশ মার্চেন্ট নম্বরে সঠিক অঙ্ক পাঠান, অতঃপর নিচে আপনার ট্রানজেকশন আইডি লিখুন। আমাদের দল ২৪ ঘণ্টার মধ্যে পেমেন্ট যাচাই করে — যাচাই শেষে অর্ডার প্রেরিত হবে।",
  },
  "newsletter.block": {
    titleEn: "Join the World of LUXEVA",
    titleBn: "লাক্সেভার জগতে যুক্ত হন",
    bodyEn: "Private previews, collection invitations and atelier stories — delivered rarely, always beautifully.",
    bodyBn: "ব্যক্তিগত প্রিভিউ, কালেকশনের আমন্ত্রণ ও অ্যাটেলিয়ের গল্প — বিরল, সর্বদা নিখুঁতভাবে।",
  },
  "faq.items": [
    { qEn: "Do I need an account to order?", qBn: "অর্ডার করতে কি অ্যাকাউন্ট লাগবে?", aEn: "No. You can checkout as a guest — we only need your name, phone, email and shipping address. Creating an account simply saves your orders and lets you track them faster.", aBn: "না। গেস্ট হিসেবে চেকআউট করা যায় — আমাদের শুধু আপনার নাম, ফোন, ইমেইল ও শিপিং ঠিকানা লাগে। অ্যাকাউন্ট খুললে অর্ডার সংরক্ষিত থাকে ও দ্রুত ট্র্যাক করা যায়।" },
    { qEn: "How long does delivery take?", qBn: "ডেলিভারিতে কত সময় লাগে?", aEn: "Standard delivery is 3–5 business days nationwide; Express delivery reaches Dhaka addresses the next day. You will receive a call from our concierge before dispatch.", aBn: "স্ট্যান্ডার্ড ডেলিভারি সারাদেশে ৩–৫ কর্মদিবস; এক্সপ্রেস ডেলিভারি ঢাকায় পরদিন পৌঁছায়। প্রেরণার আগে আমাদের সহায়তা দল ফোন করবে।" },
    { qEn: "Is Cash on Delivery available?", qBn: "ক্যাশ অন ডেলিভারি আছে?", aEn: "Yes — pay in cash when your order arrives. For high-value orders (above 100,000৳) we may request a 20% advance via bKash.", aBn: "হ্যাঁ — অর্ডার পৌঁছালে নগদে পরিশোধ করুন। উচ্চ-মূল্যের অর্ডারে (১,০০,০০০৳ এর ঊর্ধ্বে) ২০% অগ্রিম চাওয়া হতে পারে বিকাশে।" },
    { qEn: "How are online payments verified?", qBn: "অনলাইন পেমেন্ট কীভাবে যাচাই হয়?", aEn: "When you pay via bKash or bank transfer, you enter your transaction ID at checkout. Our team verifies the payment within 24 hours and your order enters production/dispatch only after verification — we never mark unverified payments as paid.", aBn: "বিকাশ বা ব্যাংক ট্রান্সফারে পরিশোধ করলে চেকআউটে ট্রানজেকশন আইডি দিন। আমাদের দল ২৪ ঘণ্টার মধ্যে যাচাই করে এবং যাচাই শেষেই অর্ডার এগিয়ে যায় — অযাচাইকৃত পেমেন্ট কখনো 'পরিশোধিত' দেখানো হয় না।" },
    { qEn: "Can I return a piece?", qBn: "কি রিটার্ন করা যাবে?", aEn: "Yes — unworn pieces in original packaging can be returned within 14 days of delivery. Request a return from the tracking page or your account, and our concierge will arrange the pickup. Fragrance and engraved jewellery are final sale.", aBn: "হ্যাঁ — অব্যবহৃত নিদর্শন মূল প্যাকেজিংসহ ডেলিভারির ১৪ দিনের মধ্যে ফেরত দেওয়া যায়। ট্র্যাকিং পেজ বা অ্যাকাউন্ট থেকে রিটার্নের আবেদন করুন; আমাদের দল পিকআপ আয়োজন করবে। সুগন্ধ ও খোদাইকৃত জুয়েলারি ফেরতযোগ্য নয়।" },
    { qEn: "How do I care for cashmere and silk?", qBn: "ক্যাশমিয়ার ও সিল্কের যত্ন কীভাবে নেব?", aEn: "Cashmere: hand wash cold with cashmere shampoo, dry flat. Silk: dry clean only. Each product page includes exact care instructions for its material.", aBn: "ক্যাশমিয়ার: ঠান্ডা পানিতে ক্যাশমিয়ার শ্যাম্পু দিয়ে হাতে ধুয়ে সমতলে শুকান। সিল্ক: শুধু ড্রাই ক্লিন। প্রতিটি পণ্যের পাতায় উপকরণ অনুসারে সঠিক যত্নের নির্দেশনা আছে।" },
    { qEn: "Are your products authentic?", qBn: "আপনাদের পণ্য কি খাঁটি?", aEn: "Every LUXEVA piece is made by our own ateliers and carries a serial-numbered certificate of authenticity. Nothing is drop-shipped or resold.", aBn: "প্রতিটি লাক্সেভা নিদর্শন আমাদের নিজস্ব অ্যাটেলিয়েতে তৈরি ও সিরিয়াল-নম্বরযুক্ত খাঁটিত্বের সনদপত্র বহন করে। কিছুই ড্রপশিপ বা পুনর্বিক্রয় নয়।" },
    { qEn: "Do you ship outside Bangladesh?", qBn: "বাংলাদেশের বাইরে শিপিং হয়?", aEn: "International shipping is available on request — contact our concierge at concierge@luxeva.com with your city and the pieces you love.", aBn: "অনুরোধে আন্তর্জাতিক শিপিং করা হয় — আপনার শহর ও পছন্দের নিদর্শন জানিয়ে concierge@luxeva.com এ যোগাযোগ করুন।" },
    { qEn: "What sizes should I order?", qBn: "কোন সাইজ নেব?", aEn: "Our pieces run true to size with a relaxed cut noted on each product page. When between sizes, we suggest the smaller for tailoring and the larger for knitwear.", aBn: "আমাদের নিদর্শন সাধারণ সাইজ অনুসরণ করে; শিথিল কাট পণ্য পাতায় উল্লেখ থাকে। দুই সাইজের মাঝামাঝি হলে টেইলরিংয়ে ছোট, নিটওয়্যারে বড় সাইজ গ্রহণ করুন।" },
    { qEn: "How will I know my order status?", qBn: "অর্ডারের অবস্থা কীভাবে জানব?", aEn: "Track any order with your order number and phone on our tracking page. Logged-in clients also see live status in their account.", aBn: "অর্ডার নম্বর ও ফোন দিয়ে আমাদের ট্র্যাকিং পেজে যেকোনো অর্ডার দেখুন। লগইন করা ক্লায়েন্ট অ্যাকাউন্টেও সরাসরি অবস্থা দেখতে পারেন।" },
  ],

  "policies.privacy": {
    bodyEn: "Your privacy is treated with the same care as your wardrobe.\n\nWHAT WE COLLECT — We collect only what is needed to serve you: your name, contact details, shipping address, order history and — if you create an account — your email and a securely hashed password. Payment transaction IDs are stored solely for verification. We never store card numbers.\n\nHOW WE USE IT — Your data is used to fulfil orders, provide client care, prevent fraud and — with your consent — send rare editorial emails. We do not sell or rent your data to anyone, ever.\n\nSECURITY — Passwords are hashed with bcrypt and never readable by our staff. Sessions use HTTP-only cookies. Admin access is role-based and every administrative action is written to an audit log.\n\nCOOKIES — We use a minimal set: one for your session, one for your shopping bag, one for your theme and language preference, and privacy-friendly analytics.\n\nYOUR RIGHTS — You may request a copy or deletion of your data at any time by writing to concierge@luxeva.com. We respond within 7 days.\n\nThis policy was last updated in January 2025.",
    bodyBn: "আপনার প্রাইভেসি সম্পর্কে আমরা ঠিক আপনার ওয়ারড্রোবের মতোই যত্নশীল।\n\nযা সংগ্রহ করি — আমরা কেবল সেবার প্রয়োজনীয় তথ্য নি: আপনার নাম, যোগাযোগ বিবরণ, শিপিং ঠিকানা, অর্ডার ইতিহাস এবং অ্যাকাউন্ট খুললে ইমেইল ও নিরাপদে হ্যাশ করা পাসওয়ার্ড। পেমেন্ট ট্রানজেকশন আইডি কেবল যাচাইয়ের জন্য সংরক্ষিত। আমরা কখনো কার্ড নম্বর সংরক্ষণ করি না।\n\nযেভাবে ব্যবহার করি — আপনার তথ্য অর্ডার সম্পাদন, ক্লায়েন্ট সেবা, জালিয়াতি প্রতিরোধ এবং আপনার সম্মতিক্রমে বিরল সম্পাদকীয় ইমেইলে ব্যবহৃত হয়। আপনার তথ্য কখনো বিক্রি বা ভাড়া দেওয়া হয় না।\n\nনিরাপত্তা — পাসওয়ার্ড bcrypt দিয়ে হ্যাশ করা, কর্মীরা পড়তে পারেন না। সেশন HTTP-only কুকি ব্যবহার করে। অ্যাডমিন প্রবেশ ভূমিকা-ভিত্তিক এবং প্রতিটি অ্যাডমিন কার্যক্রম অডিট লগে লেখা হয়।\n\nকুকি — আমরা সর্বনিম্ন সেট ব্যবহার করি: সেশন, শপিং ব্যাগ, থিম ও ভাষা পছন্দ এবং প্রাইভেসি-বান্ধব বিশ্লেষণ।\n\nআপনার অধিকার — concierge@luxeva.com এ লিখে যেকোনো সময় আপনার তথ্যের প্রতিলিপি বা মুছে ফেলার অনুরোধ করতে পারেন। আমরা ৭ দিনের মধ্যে সাড়া দিই।\n\nএই নীতি সর্বশেষ হালনাগাদ জানুয়ারি ২০২৫।",
  },
  "policies.terms": {
    bodyEn: "Welcome to LUXEVA. By using this website and placing an order you agree to these terms.\n\nORDERS — All orders are subject to availability and confirmation. We reserve the right to decline or cancel any order (with a full refund of any verified payment) if a piece becomes unavailable, if shipping restrictions apply, or if the order appears fraudulent.\n\nPRICING — Prices are listed in Bangladeshi Taka (৳) and include product cost but not shipping or VAT, which are calculated at checkout. Prices and promotions may change without notice; the price confirmed at checkout is the price you pay.\n\nPAYMENT — We accept Cash on Delivery, bKash and bank transfer. Online payments are provisional until verified by our team (within 24 hours). An order is only dispatched after payment verification or COD confirmation.\n\nSHIPPING & RISK — Title and risk pass to you on delivery. Please inspect parcels in front of the courier; report transit damage within 48 hours for a full resolution.\n\nRETURNS — Unworn pieces in original packaging may be returned within 14 days of delivery (see Return & Refund Policy). Fragrance, engraved and made-to-order pieces are final sale.\n\nINTELLECTUAL PROPERTY — All content on this site — photography, text, design and the LUXEVA marks — belongs to LUXEVA Ltd. and may not be reproduced without written permission.\n\nLIABILITY — To the extent permitted by law, LUXEVA's liability for any claim relating to an order is limited to the amount paid for that order.\n\nGOVERNING LAW — These terms are governed by the laws of the People's Republic of Bangladesh.\n\nLast updated: January 2025.",
    bodyBn: "লাক্সেভায় স্বাগতম। এই ওয়েবসাইট ব্যবহার ও অর্ডার প্রদানের মাধ্যমে আপনি এই শর্তগুলো মানছেন।\n\nঅর্ডার — সকল অর্ডার প্রাপ্যতা ও নিশ্চিতকরণের অধীন। নিদর্শন অনুপলব্ধ হলে, শিপিং বিধিনিষেধ থাকলে বা অর্ডার জালিয়াতি বলে মনে হলে যেকোনো অর্ডার প্রত্যাখ্যান বা বাতিলের (যাচাইকৃত পেমেন্ট সম্পূর্ণ ফেরতসহ) অধিকার আমরা সংরক্ষণ করি।\n\nমূল্যনির্ধারণ — মূল্য বাংলাদেশি টাকায় (৳) তালিকাভুক্ত; পণ্যের মূল্য অন্তর্ভুক্ত কিন্তু শিপিং ও ভ্যাট বাদ — চেকআউটে গণনা হয়। মূল্য ও প্রচার বিজ্ঞপ্তি ছাড়া পরিবর্তন হতে পারে; চেকআউটে নিশ্চিত মূল্যই চূড়ান্ত।\n\nপেমেন্ট — আমরা ক্যাশ অন ডেলিভারি, বিকাশ ও ব্যাংক ট্রান্সফার গ্রহণ করি। অনলাইন পেমেন্ট আমাদের দল যাচাই করা পর্যন্ত (২৪ ঘণ্টার মধ্যে) সাময়িক। পেমেন্ট যাচাই বা সিওডি নিশ্চিতকরণের পরেই অর্ডার প্রেরিত হয়।\n\nশিপিং ও ঝুঁকি — ডেলিভারির পর স্বত্ব ও ঝুঁকি আপনার। কুরিয়ারের সামনে পার্সেল পরীক্ষা করুন; পরিবহনজনিত ক্ষতি ৪৮ ঘণ্টার মধ্যে জানালে পূর্ণ সমাধান প্রদান করা হয়।\n\nরিটার্ন — অব্যবহৃত নিদর্শন মূল প্যাকেজিংসহ ডেলিভারির ১৪ দিনের মধ্যে ফেরত দেওয়া যায় (রিটার্ন ও রিফান্ড নীতি দেখুন)। সুগন্ধ, খোদাইকৃত ও অর্ডার-নির্মিত নিদর্শন ফেরতযোগ্য নয়।\n\nমেধাস্বত্ব — এই সাইটের সব বিষয়বস্তু — আলোকচিত্র, লেখা, নকশা ও লাক্সেভা চিহ্ন — লাক্সেভা লিমিটেডের সম্পত্তি; লিখিত অনুমতি ছাড়া পুনরুৎপাদন নিষিদ্ধ।\n\nদায় — আইনের অনুমোদিত পরিসরে, অর্ডার সংক্রান্ত যেকোনো দাবিতে লাক্সেভার দায় সেই অর্ডারের পরিশোধিত অঙ্কে সীমিত।\n\nআইনি শাসন — এই শর্তাবলী গণপ্রজাতন্ত্রী বাংলাদেশের আইন দ্বারা শাসিত।\n\nসর্বশেষ হালনাগাদ: জানুয়ারি ২০২৫।",
  },
  "policies.returns": {
    bodyEn: "We accept returns because we are confident in what we make.\n\nWINDOW — Unworn, unwashed pieces in their original packaging (dust bags, boxes, certificates included) may be returned within 14 days of delivery.\n\nHOW TO RETURN — 1) Open the tracking page, enter your order number and phone, and press Request Return; or apply from your account's order history. 2) Describe the reason. 3) Our concierge confirms within 24 hours and arranges free pickup inside Dhaka; outside Dhaka, courier to our Banani atelier with the receipt.\n\nREFUNDS — Once the piece passes inspection (1–2 days after arrival), refunds are issued to your bKash number or bank account within 5 business days. COD orders are refunded via bKash or bank transfer. Shipping fees are refunded when the return is due to our error or transit damage.\n\nEXCEPTIONS — Fragrance, engraved jewellery and made-to-order pieces are final sale. Sale items may be exchanged or credited, not refunded.\n\nDAMAGED ITEMS — If a piece arrives damaged, photograph the parcel before opening and contact us within 48 hours — we will replace or refund in full, including shipping.\n\nEXCHANGES — Prefer a different size or colour? Choose 'exchange' as your return reason and we will hold the replacement for you.",
    bodyBn: "আমরা নিজেদের তৈরিতে আত্মবিশ্বাসী বলেই রিটার্ন গ্রহণ করি।\n\nসময়সীমা — অব্যবহৃত, অধৌত নিদর্শন মূল প্যাকেজিংসহ (ডাস্ট ব্যাগ, বাক্স, সনদপত্র অন্তর্ভুক্ত) ডেলিভারির ১৪ দিনের মধ্যে ফেরত দেওয়া যায়।\n\nরিটার্নের পদ্ধতি — ১) ট্র্যাকিং পেজে অর্ডার নম্বর ও ফোন দিয়ে 'রিটার্নের আবেদন' চাপুন; অথবা অ্যাকাউন্টের অর্ডার ইতিহাস থেকে আবেদন করুন। ২) কারণ লিখুন। ৩) আমাদের সহায়তা দল ২৪ ঘণ্টার মধ্যে নিশ্চিত করে ঢাকার ভিতরে ফ্রি পিকআপ আয়োজন করবে; ঢাকার বাইরে রশিদসহ বনানীর অ্যাটেলিয়েতে কুরিয়ার করুন।\n\nরিফান্ড — নিদর্শন পরীক্ষা পার হলে (আগমনের ১–২ দিন পরে) আপনার বিকাশ নম্বর বা ব্যাংক অ্যাকাউন্টে ৫ কর্মদিবসের মধ্যে রিফান্ড প্রদান করা হয়। সিওডি অর্ডার বিকাশ বা ব্যাংক ট্রান্সফারে ফেরত দেওয়া হয়। আমাদের ভুল বা পরিবহনজনিত ক্ষতিতে শিপিং ফি-ও ফেরত দেওয়া হয়।\n\nব্যতিক্রম — সুগন্ধ, খোদাইকৃত জুয়েলারি ও অর্ডার-নির্মিত নিদর্শন ফেরতযোগ্য নয়। অফারের আইটেম বিনিময় বা ক্রেডিট হয়, রিফান্ড নয়।\n\nক্ষতিগ্রস্ত আইটেম — ক্ষতিগ্রস্ত অবস্থায় পৌঁছালে খোলার আগে পার্সেলের ছবি তুলে ৪৮ ঘণ্টার মধ্যে জানান — শিপিংসহ সম্পূর্ণ বিনিময় বা রিফান্ড করব।\n\nবিনিময় — ভিন্ন সাইজ বা রঙ চান? রিটার্নের কারণে 'বিনিময়' নির্বাচন করুন, আমরা প্রতিস্থাপন আপনার জন্য সংরক্ষণ করব।",
  },
} as const;
