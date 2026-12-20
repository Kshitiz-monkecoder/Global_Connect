// Idempotent content seed for MGR Global Connect (India + Japan).
//
//   npm run db:seed:content
//
// Requires DATABASE_URL in .env.local. Prices and images are placeholders
// (see docs/PROGRESS.md) — no reviews or ratings are seeded.

import { Prisma, PrismaClient } from "@prisma/client";

const FX_JPY_PER_INR = 1.75;

const IMG = {
  hero: "/images/hero-boat.jpg",
  mountain: "/tours/mountain-lake.png",
  monastery: "/tours/monastery-lake.png",
  santorini: "/images/hero-boat.jpg",
};

function roundTo(value, step) {
  return Math.round(value / step) * step;
}

function prices(inrAdult, inrOriginal) {
  const adultInr = roundTo(inrAdult, 10);
  const adultJpy = roundTo(inrAdult * FX_JPY_PER_INR, 100);
  return {
    INR: {
      adult: adultInr,
      child: roundTo(adultInr * 0.75, 10),
      original: inrOriginal ? roundTo(inrOriginal, 10) : null,
    },
    JPY: {
      adult: adultJpy,
      child: roundTo(adultJpy * 0.75, 100),
      original: inrOriginal
        ? roundTo(inrOriginal * FX_JPY_PER_INR, 100)
        : null,
    },
  };
}

function fixedUuid(series, index) {
  return `${series}-0000-4000-8000-${String(index).padStart(12, "0")}`;
}

const day = (n, title, description, overnight, image) => ({
  day: n,
  title,
  description,
  overnight,
  image,
});

const faq = (question, answer) => ({ question, answer });

const countries = [
  {
    slug: "india",
    name: "India",
    code: "IN",
    tagline: "Backwaters, palaces and Himalayan passes",
    description:
      "From Kerala's palm-lined backwaters and Goa's beaches to Rajasthan's forts and the high passes of Ladakh, India rewards every kind of traveller. Our India journeys pair handpicked stays with local guides and comfortable private transfers.",
    heroImage: IMG.monastery,
    cardImage: IMG.monastery,
    bestTime: "Oct – Mar (varies by region)",
    visaNote:
      "Indian nationals need no visa. Foreign nationals can apply for an e-Visa online in advance.",
    isActive: true,
    sortOrder: 1,
  },
  {
    slug: "japan",
    name: "Japan",
    code: "JP",
    tagline: "Temples, neon skylines and cherry blossoms",
    description:
      "Japan blends ancient shrines and quiet gardens with fast trains and food that is worth the trip on its own. Our Japan itineraries cover the classic Tokyo–Kyoto route alongside seasonal escapes to Hokkaido and western Japan.",
    heroImage: IMG.mountain,
    cardImage: IMG.santorini,
    bestTime: "Mar – May and Oct – Nov",
    visaNote:
      "Indian nationals need a visa; apply at the Japanese embassy, consulate or an authorised visa centre before travel.",
    isActive: true,
    sortOrder: 2,
  },
];

const indiaTrips = [
  {
    slug: "kerala-backwaters-bliss",
    countrySlug: "india",
    title: "Kerala Backwaters Bliss",
    route: "Kochi • Munnar • Alleppey",
    summary:
      "Tea-covered hills, spice plantations and an overnight houseboat through Kerala's backwaters.",
    about:
      "Begin in Kochi with its colourful fishing nets and colonial lanes before climbing into the misty tea hills of Munnar. The final two days slow right down: a private houseboat drifts through the Alleppey backwaters, with freshly cooked Kerala meals served on board.\n\nThis trip works beautifully for couples and families alike, with short driving days and a gentle pace throughout.",
    heroImage: IMG.monastery,
    gallery: [IMG.monastery, IMG.mountain, IMG.santorini, IMG.hero],
    nights: 4,
    days: 5,
    badge: "Popular",
    themes: ["Honeymoon", "Family", "Culture"],
    bestMonths: ["Aug", "Sep", "Oct", "Nov", "Dec", "Jan"],
    highlights: [
      { icon: "Ship", label: "Overnight private houseboat in Alleppey" },
      { icon: "Mountain", label: "Tea plantations and viewpoints in Munnar" },
      { icon: "Landmark", label: "Fort Kochi heritage walk and Chinese fishing nets" },
      { icon: "UtensilsCrossed", label: "Authentic Kerala meals on board" },
      { icon: "Car", label: "Private air-conditioned transfers throughout" },
    ],
    inclusions: [
      "4 nights in handpicked boutique hotels and a private houseboat",
      "Daily breakfast and dinner",
      "Private air-conditioned vehicle with driver",
      "Alleppey overnight houseboat with all meals",
      "Airport transfers and sightseeing as per itinerary",
    ],
    exclusions: [
      "Flights and train fares",
      "Entry tickets and boating charges",
      "Lunch unless mentioned",
      "Personal expenses and travel insurance",
      "Anything not listed under inclusions",
    ],
    itinerary: [
      day(1, "Arrive in Kochi", "Meet your driver at Kochi airport and transfer to your hotel. Spend the late afternoon exploring Fort Kochi's streets and watching the Chinese fishing nets at sunset.", "Kochi", IMG.monastery),
      day(2, "Kochi to Munnar", "Drive through spice country into the Western Ghats. Stop at the Cheeyappara waterfalls and check into your Munnar hotel with the evening free.", "Munnar", IMG.mountain),
      day(3, "Munnar tea country", "Visit a working tea estate, Mattupetty Dam and the Eravikulam National Park viewpoints before driving down to Alleppey.", "Alleppey", IMG.hero),
      day(4, "Alleppey houseboat", "Board your private houseboat for a slow cruise along the backwater canals. Meals are prepared on board and the boat anchors overnight in a quiet village.", "Alleppey houseboat", IMG.santorini),
      day(5, "Depart from Kochi", "Disembark after breakfast and drive to Kochi airport or railway station for your onward journey.", undefined, IMG.monastery),
    ],
    faqs: [
      faq("When is the best time to visit Kerala?", "October to March is the most comfortable window, though Kerala's backwaters remain pleasant through much of the year. Monsoon months from June to August are greener and quieter."),
      faq("How long is the Alleppey houseboat cruise?", "The houseboat departs around noon and cruises through the afternoon before anchoring for the night. Breakfast and the return transfer happen the following morning."),
      faq("Is this trip suitable for families and honeymooners?", "Yes. The driving hours are short, the hotels are comfortable, and the private houseboat is a favourite with couples and families alike."),
      faq("What should I pack for Munnar?", "Bring a light rain jacket and a warm layer for the evening — the tea hills are noticeably cooler than the coast."),
      faq("Are meals included?", "Breakfast and dinner are included at your hotels, and all meals are included on the houseboat. Other meals can be ordered locally."),
    ],
    featured: true,
    sortOrder: 0,
    priceInr: 24990,
    priceOriginalInr: 29990,
  },
  {
    slug: "goa-beach-escape",
    countrySlug: "india",
    title: "Goa Beach Escape",
    route: "North Goa • South Goa",
    summary:
      "A relaxed four-day break pairing North Goa's beaches and forts with South Goa's quieter coast.",
    about:
      "Goa is at its most enjoyable when you sample both sides of the state. Start with the north's lively beaches, beach shacks and Portuguese-era forts, then head south for palm-fringed bays and a slower rhythm.\n\nEverything is private and flexible, so there is plenty of time to swim, explore or simply sit by the sea.",
    heroImage: IMG.santorini,
    gallery: [IMG.santorini, IMG.hero, IMG.monastery, IMG.mountain],
    nights: 3,
    days: 4,
    badge: "Value Deal",
    themes: ["Beach", "Family", "Adventure"],
    bestMonths: ["Nov", "Dec", "Jan", "Feb"],
    highlights: [
      { icon: "Palmtree", label: "North Goa beaches and beach-shack lunches" },
      { icon: "Landmark", label: "Aguada Fort and Panjim's old quarter" },
      { icon: "Ship", label: "Sunset cruise on the Mandovi river" },
      { icon: "Binoculars", label: "South Goa churches and quiet coves" },
    ],
    inclusions: [
      "3 nights in handpicked beach hotels",
      "Daily breakfast",
      "Private airport transfers",
      "Half-day sightseeing in North and South Goa",
      "Sunset river cruise",
    ],
    exclusions: [
      "Flights and train fares",
      "Lunch and dinner",
      "Water sports and activities",
      "Personal expenses and travel insurance",
      "Anything not listed under inclusions",
    ],
    itinerary: [
      day(1, "Arrive in North Goa", "Transfer from Goa airport or railway station to your beach hotel. Spend the evening exploring nearby beach shacks and watching the sunset.", "North Goa", IMG.santorini),
      day(2, "North Goa sightseeing", "Visit Aguada Fort, the Church of Mae de Deus and Panjim's Latin quarter. In the evening enjoy a sunset river cruise on the Mandovi.", "North Goa", IMG.hero),
      day(3, "North Goa to South Goa", "Check out and transfer to South Goa via Margao. Stop at Se Cathedral and the Basilica of Bom Jesus, then settle in at a quieter beach hotel.", "South Goa", IMG.monastery),
      day(4, "Departure", "Morning at leisure on the beach before your transfer back to the airport or railway station.", undefined, IMG.mountain),
    ],
    faqs: [
      faq("What is the best time to visit Goa?", "November to February brings the driest, most comfortable weather. December is busiest, while November and February are slightly quieter."),
      faq("Can I add a few extra beach days?", "Yes — extra nights can be added at either the North or South Goa hotel before you confirm your booking."),
      faq("Are beach shacks open during this trip?", "Most beach shacks and restaurants are open in season, and your local coordinator will share a list of favourites on arrival."),
      faq("Is Goa good for families?", "Absolutely. The itinerary mixes beach time with sightseeing and uses private transfers so younger travellers are comfortable."),
    ],
    featured: true,
    sortOrder: 1,
    priceInr: 14990,
    priceOriginalInr: 18990,
  },
  {
    slug: "rajasthan-royal-circuit",
    countrySlug: "india",
    title: "Rajasthan Royal Circuit",
    route: "Jaipur • Udaipur • Jodhpur",
    summary:
      "Palaces, hill forts and desert-blue cities on a week-long loop through Rajasthan's classics.",
    about:
      "Rajasthan is India at its most cinematic: amber palaces in Jaipur, the blue lanes and towering fort of Jodhpur, and lakeside havelis in Udaipur. This route threads them together without rushing.\n\nExpect local guides who bring history to life, handpicked heritage-style hotels and plenty of time for bazaars and rooftop dinners.",
    heroImage: IMG.santorini,
    gallery: [IMG.santorini, IMG.monastery, IMG.mountain, IMG.hero],
    nights: 6,
    days: 7,
    badge: "New",
    themes: ["Culture", "Family", "Luxury"],
    bestMonths: ["Oct", "Nov", "Dec", "Jan", "Feb"],
    highlights: [
      { icon: "Landmark", label: "Amber Fort and the Pink City of Jaipur" },
      { icon: "Mountain", label: "Mehrangarh Fort above Jodhpur's blue old town" },
      { icon: "Ship", label: "Boat ride across Lake Pichola in Udaipur" },
      { icon: "BookUser", label: "Local guides at every fort and palace" },
      { icon: "Hotel", label: "Heritage-style stays in each city" },
    ],
    inclusions: [
      "6 nights in handpicked heritage and 4-star hotels",
      "Daily breakfast and dinner",
      "Private air-conditioned vehicle with driver",
      "Local English-speaking guides on sightseeing days",
      "All monument visits listed in the itinerary",
    ],
    exclusions: [
      "Flights and train fares",
      "Camera and video charges at monuments",
      "Lunches",
      "Personal expenses and travel insurance",
      "Anything not listed under inclusions",
    ],
    itinerary: [
      day(1, "Arrive in Jaipur", "Check into your hotel in the Pink City. The evening is free to stroll the bazaars or relax before dinner.", "Jaipur", IMG.santorini),
      day(2, "Jaipur city tour", "Visit the Amber Fort and enjoy a locally guided walk through the Pink City's palace quarter and Hawa Mahal.", "Jaipur", IMG.monastery),
      day(3, "Jaipur to Jodhpur", "Drive to Jodhpur, stopping at the ornate temple town of Pushkar for lunch. Check in and enjoy a rooftop dinner overlooking the fort.", "Jodhpur", IMG.mountain),
      day(4, "Jodhpur sights", "Explore Mehrangarh Fort, Jaswant Thada and the blue lanes of the old town with your guide before an evening at leisure.", "Jodhpur", IMG.hero),
      day(5, "Jodhpur to Udaipur", "Travel south to Udaipur via the Ranakpur Jain Temple. Arrive at your lakeside hotel in the evening.", "Udaipur", IMG.santorini),
      day(6, "Udaipur city palace and lakes", "Discover the City Palace, Saheliyon-ki-Bari and take a sunset boat ride on Lake Pichola.", "Udaipur", IMG.monastery),
      day(7, "Departure", "After breakfast transfer to Udaipur airport for your onward journey.", undefined, IMG.hero),
    ],
    faqs: [
      faq("What is the best season for Rajasthan?", "October to February is ideal, with cool mornings and clear days. March is warmer but still workable with early starts."),
      faq("Are the cities connected by train or road?", "This itinerary travels between Jaipur, Jodhpur and Udaipur in a private air-conditioned car with a driver, which keeps stops flexible."),
      faq("How much walking is involved?", "Fort visits involve some walking and steps, though your guide can adjust the pace. Comfortable shoes are recommended."),
      faq("Can the tour be upgraded to luxury hotels?", "Yes. We can swap any segment to a 5-star or heritage palace property on request."),
    ],
    featured: false,
    sortOrder: 2,
    priceInr: 39990,
    priceOriginalInr: 47990,
  },
  {
    slug: "leh-ladakh-adventure",
    countrySlug: "india",
    title: "Leh Ladakh Adventure",
    route: "Leh • Nubra Valley • Pangong",
    summary:
      "High-altitude passes, Buddhist monasteries and the changing colours of Pangong Lake.",
    about:
      "Ladakh is a landscape of vast skies, prayer flags and mountain passes that seem to change at every turn. This eight-day journey is paced to allow proper acclimatisation in Leh before heading into the Nubra Valley and out to Pangong Lake.\n\nNights are spent in comfortable Ladakhi guesthouses and camps, with a local driver-guide who knows when to slow down and where to stop for photographs.",
    heroImage: IMG.mountain,
    gallery: [IMG.mountain, IMG.monastery, IMG.santorini, IMG.hero],
    nights: 7,
    days: 8,
    badge: "Popular",
    themes: ["Adventure", "Culture", "Family"],
    bestMonths: ["Jun", "Jul", "Aug", "Sep"],
    highlights: [
      { icon: "Mountain", label: "Khardung La pass into the Nubra Valley" },
      { icon: "Landmark", label: "Thiksey and Hemis monasteries near Leh" },
      { icon: "Binoculars", label: "Pangong Lake sunrise and lakeside camp" },
      { icon: "Car", label: "Private 4x4 with experienced local driver-guide" },
      { icon: "BookUser", label: "Two acclimatisation days built into the plan" },
    ],
    inclusions: [
      "7 nights in Leh hotels, Ladakhi guesthouses and a lakeside camp",
      "Daily breakfast and dinner",
      "Private 4x4 vehicle with driver-guide for all transfers",
      "Inner-line permits for Nubra Valley and Pangong Lake",
      "Sightseeing and monastery visits as listed",
    ],
    exclusions: [
      "Flights to and from Leh",
      "Lunch",
      "Optional rafting and camel rides",
      "Personal expenses and travel insurance",
      "Anything not listed under inclusions",
    ],
    itinerary: [
      day(1, "Arrive in Leh", "Land at Leh airport and transfer to your hotel. Take the day to rest and acclimatise with short walks only.", "Leh", IMG.mountain),
      day(2, "Leh monastery circuit", "Visit Thiksey, Hemis and Shey monasteries with your guide, then return to Leh for a relaxed evening.", "Leh", IMG.monastery),
      day(3, "Leh to Nubra Valley", "Cross Khardung La and descend into the Nubra Valley. Visit Diskit Monastery and enjoy the evening among Hunder's dunes.", "Nubra Valley", IMG.santorini),
      day(4, "Nubra to Pangong Lake", "Drive via Shyok to the vivid blue waters of Pangong Lake and settle into a lakeside camp for the night.", "Pangong Lake", IMG.hero),
      day(5, "Pangong to Leh", "Wake early for the sunrise over the lake and return to Leh via Chang La pass.", "Leh", IMG.mountain),
      day(6, "Leh at leisure and rafting", "A free day in Leh with an optional easy rafting trip on the Zanskar river or time in the old bazaar.", "Leh", IMG.monastery),
      day(7, "Sham Valley excursion", "Drive through the Sham Valley visiting Magnetic Hill, the confluence of the Indus and Zanskar rivers and Basgo monastery.", "Leh", IMG.hero),
      day(8, "Departure", "Transfer to Leh airport for your flight home.", undefined, IMG.mountain),
    ],
    faqs: [
      faq("When is the best time for Ladakh?", "June to September gives clear roads over the high passes and reliable weather. May and early October can work too, depending on road conditions."),
      faq("Do I need extra days in Leh to acclimatise?", "Yes. This itinerary includes two nights in Leh before you cross Khardung La, which helps your body adjust to the altitude."),
      faq("Do Indian citizens need an inner-line permit?", "Indian nationals do not need a permit for Nubra and Pangong on this route, though foreign nationals do; we arrange permits in advance."),
      faq("Are the roads comfortable?", "The 4x4 is comfortable for Ladakh's mountain roads, and driving days are kept moderate where possible. A little bumpiness is part of the adventure."),
    ],
    featured: false,
    sortOrder: 3,
    priceInr: 65000,
    priceOriginalInr: 78000,
  },
];

const japanTrips = [
  {
    slug: "tokyo-kyoto-classic",
    countrySlug: "japan",
    title: "Tokyo–Kyoto Classic",
    route: "Tokyo • Hakone • Kyoto • Osaka",
    summary:
      "The essential first journey through Japan: Tokyo's energy, Hakone's lakeside views, Kyoto's temples and Osaka's food scene.",
    about:
      "This eight-day route connects Japan's best-known cities by train and private transfer. You will experience Tokyo's neighbourhoods from Shibuya to Asakusa, take in Mount Fuji from Hakone when the skies are clear, wander Kyoto's shrines and bamboo groves, and finish with a night of street food in Osaka.\n\nHotels are both well located and comfortable, with local guides on sightseeing days and free time to explore at your own pace.",
    heroImage: IMG.mountain,
    gallery: [IMG.mountain, IMG.santorini, IMG.monastery, IMG.hero],
    nights: 7,
    days: 8,
    badge: "Bestseller",
    themes: ["Culture", "Family", "Luxury"],
    bestMonths: ["Mar", "Apr", "Oct", "Nov"],
    highlights: [
      { icon: "Train", label: "Ride the Shinkansen between Kyoto and Osaka" },
      { icon: "Landmark", label: "Senso-ji temple and Shibuya in Tokyo" },
      { icon: "Mountain", label: "Mt. Fuji views and Lake Ashi cruise in Hakone" },
      { icon: "Palmtree", label: "Arashiyama bamboo grove and Nara's free-roaming deer" },
      { icon: "UtensilsCrossed", label: "Evening in Osaka's Dotonbori food district" },
    ],
    inclusions: [
      "7 nights in centrally located 4-star hotels",
      "Daily breakfast",
      "Airport transfers and reserved intercity train tickets",
      "English-speaking local guides on sightseeing days",
      "Tokyo, Hakone, Kyoto and Osaka sightseeing as listed",
    ],
    exclusions: [
      "International flights",
      "JR Pass (available as an optional add-on)",
      "Most lunches and dinners",
      "Personal expenses and travel insurance",
      "Entrance fees not mentioned in the itinerary",
    ],
    itinerary: [
      day(1, "Arrive in Tokyo", "Arrive at Narita or Haneda airport and transfer to your Tokyo hotel. Spend the evening at leisure in Shinjuku.", "Tokyo", IMG.mountain),
      day(2, "Tokyo highlights", "Visit Senso-ji temple in Asakusa, cross the Shibuya scramble and finish the day in Harajuku with your guide.", "Tokyo", IMG.santorini),
      day(3, "Tokyo at leisure", "A free day for the teamLab exhibits, a day trip to Kamakura, or simply exploring the city's cafés and department stores.", "Tokyo", IMG.monastery),
      day(4, "Tokyo to Hakone", "Travel to Hakone by train. Cruise Lake Ashi, ride the ropeway and enjoy views of Mt. Fuji from Owakudani.", "Hakone", IMG.hero),
      day(5, "Hakone to Kyoto", "Continue by Shinkansen to Kyoto and spend the afternoon exploring the lantern-lit lanes of Gion.", "Kyoto", IMG.santorini),
      day(6, "Kyoto temples", "Visit Fushimi Inari's torii gates, the Golden Pavilion and the bamboo grove of Arashiyama.", "Kyoto", IMG.monastery),
      day(7, "Kyoto to Osaka", "Enjoy a morning at Nara with its temples and deer park, then continue to Osaka and explore Dotonbori at night.", "Osaka", IMG.mountain),
      day(8, "Departure", "Transfer to Kansai airport for your flight home.", undefined, IMG.hero),
    ],
    faqs: [
      faq("Do Indian citizens need a visa for Japan?", "Yes. Indian nationals need a short-term tourist visa before travel. We send a checklist and invitation documents after booking."),
      faq("Do I need a JR Pass for this trip?", "It is not required, because your intercity tickets are included. If you plan to add rail day trips, a JR Pass can be arranged as an optional extra."),
      faq("When is the best season to visit Japan?", "Spring (March to May) and autumn (October to November) are the most popular seasons for mild weather and seasonal scenery."),
      faq("Is Japan easy to travel with children?", "Yes. Trains are efficient and clean, hotels are family-friendly, and this itinerary keeps travel days short."),
      faq("Can I extend my stay in Tokyo?", "Extra nights before or after the tour can be added at your Tokyo or Osaka hotel."),
    ],
    featured: true,
    sortOrder: 0,
    priceInr: 149990,
    priceOriginalInr: 179990,
  },
  {
    slug: "cherry-blossom-special",
    countrySlug: "japan",
    title: "Cherry Blossom Special",
    route: "Tokyo • Mt. Fuji • Kyoto • Nara",
    summary:
      "A spring departure timed for sakura season, spending extra time at Japan's most photogenic blossom spots.",
    about:
      "Japan in cherry blossom season is a once-in-a-lifetime spectacle. This seven-day trip is timed for the March–April bloom window and visits Tokyo's parks, the lakes around Mt. Fuji, Kyoto's temple gardens and Nara's blossom-lined avenues.\n\nYour guide keeps an eye on the bloom forecast and adjusts the order of sightseeing so you see the flowers at their best.",
    heroImage: IMG.santorini,
    gallery: [IMG.santorini, IMG.mountain, IMG.monastery, IMG.hero],
    nights: 6,
    days: 7,
    badge: "Seasonal",
    themes: ["Honeymoon", "Culture", "Family"],
    bestMonths: ["Mar", "Apr"],
    highlights: [
      { icon: "Palmtree", label: "Sakura viewing in Tokyo and Kyoto's temple gardens" },
      { icon: "Mountain", label: "Mt. Fuji and Lake Kawaguchiko in spring" },
      { icon: "Landmark", label: "Kyoto's Kiyomizu-dera and Gion by lantern light" },
      { icon: "BookUser", label: "Local guide adjusts stops to the bloom forecast" },
      { icon: "Train", label: "Intercity rail travel included" },
    ],
    inclusions: [
      "6 nights in handpicked 4-star hotels",
      "Daily breakfast",
      "Airport transfers and intercity train tickets",
      "English-speaking local guide on sightseeing days",
      "Sakura-season sightseeing as listed",
    ],
    exclusions: [
      "International flights",
      "Optional JR Pass",
      "Most lunches and dinners",
      "Personal expenses and travel insurance",
      "Anything not listed under inclusions",
    ],
    itinerary: [
      day(1, "Arrive in Tokyo", "Arrive at Tokyo airport and transfer to your hotel. The evening is free to walk beneath the cherry trees along the Meguro river.", "Tokyo", IMG.santorini),
      day(2, "Tokyo in bloom", "Explore Ueno Park, the Imperial Palace gardens and Asakusa with your guide, returning to the hotel in the early evening.", "Tokyo", IMG.mountain),
      day(3, "Mt. Fuji and Kawaguchiko", "Travel to Lake Kawaguchiko for blossoms framing Mt. Fuji. Cruise the lake and visit the Yuransen lakeside path.", "Kawaguchiko", IMG.hero),
      day(4, "Kawaguchiko to Kyoto", "Travel by rail to Kyoto and spend the afternoon wandering the Higashiyama lanes and Kiyomizu-dera in blossom season.", "Kyoto", IMG.monastery),
      day(5, "Kyoto gardens", "Visit the Philosopher's Path, the Silver Pavilion and Fushimi Inari with your guide. The evening is free in Gion.", "Kyoto", IMG.santorini),
      day(6, "Nara and Osaka", "Take a morning trip to Nara for its deer park and Todai-ji temple, then continue to Osaka for your final night.", "Osaka", IMG.mountain),
      day(7, "Departure", "Transfer from Osaka to Kansai airport for your flight home.", undefined, IMG.hero),
    ],
    faqs: [
      faq("Do Indian citizens need a visa for Japan?", "Yes. Indian nationals need a short-term tourist visa before travel. We provide an invitation letter and checklist once your booking is confirmed."),
      faq("Do I need a JR Pass for this tour?", "No, intercity train tickets are included. A JR Pass is optional if you plan additional rail day trips."),
      faq("When exactly is cherry blossom season?", "It usually starts in late March and peaks in early April, depending on the year and region. This itinerary is timed to maximise the chance of seeing blooms."),
      faq("What if the blossoms are early or late?", "Your guide adjusts sightseeing order based on the current bloom forecast, and the trip still includes all the classic sights if the flowers peak earlier or later."),
      faq("Is this trip good for honeymooners?", "It is one of our most popular honeymoon choices, with plenty of free time for photographs, cafés and quiet gardens."),
    ],
    featured: true,
    sortOrder: 1,
    priceInr: 169990,
    priceOriginalInr: 199990,
  },
  {
    slug: "hokkaido-winter-wonderland",
    countrySlug: "japan",
    title: "Hokkaido Winter Wonderland",
    route: "Sapporo • Otaru • Niseko • Hakodate",
    summary:
      "Snow-covered landscapes, steaming ramen and winter activities across Hokkaido's best-loved towns.",
    about:
      "Hokkaido feels like a different Japan in winter: wide snowy landscapes, warm bowls of miso ramen and gondolas rising above the snow. This six-day trip combines Sapporo's winter atmosphere, Otaru's canal warehouses, the powder-snow slopes of Niseko and Hakodate's night views.\n\nWe keep the pace gentle, with comfortable hotels and transfers timed around the weather.",
    heroImage: IMG.mountain,
    gallery: [IMG.mountain, IMG.monastery, IMG.hero, IMG.santorini],
    nights: 5,
    days: 6,
    badge: "New",
    themes: ["Snow", "Adventure", "Family"],
    bestMonths: ["Dec", "Jan", "Feb"],
    highlights: [
      { icon: "Mountain", label: "Snow activities and Mt. Yotei views in Niseko" },
      { icon: "Landmark", label: "Otaru canal and glass workshops" },
      { icon: "UtensilsCrossed", label: "Sapporo's ramen and seafood alley" },
      { icon: "Binoculars", label: "Hakodate's star-shaped fort and night view" },
      { icon: "Car", label: "Heated coach transfers throughout" },
    ],
    inclusions: [
      "5 nights in heated 4-star hotels",
      "Daily breakfast and dinner",
      "Airport transfers and chartered coach travel",
      "Snow activities at Niseko (snowshoeing and tube sledding)",
      "English-speaking local guide",
    ],
    exclusions: [
      "International flights",
      "JR Pass",
      "Lunches and alcohol",
      "Optional ski lessons or lift passes",
      "Personal expenses and travel insurance",
    ],
    itinerary: [
      day(1, "Arrive in Sapporo", "Factory-map the snow at Sapporo airport and transfer to your warm hotel. If evening falls, try a bowl of Sapporo miso ramen.", "Sapporo", IMG.mountain),
      day(2, "Sapporo city", "Visit Odori Park, the Former Hokkaido Government Building and the Clock Tower, with free time for the evening food alley.", "Sapporo", IMG.monastery),
      day(3, "Otaru and Niseko", "Scenic transfer to Otaru to wander the canal and glass shops, then continue to Niseko for the night.", "Niseko", IMG.hero),
      day(4, "Niseko snow day", "Enjoy snowshoeing through woodland and tube sledding on the slopes with views of Mt. Yotei.", "Niseko", IMG.santorini),
      day(5, "Niseko to Hakodate", "Travel to Hakodate by coach, visiting Goryokaku's star fort and riding up Mt. Hakodate for one of Japan's finest night views.", "Hakodate", IMG.mountain),
      day(6, "Departure", "After breakfast transfer to Hakodate airport for your flight home.", undefined, IMG.monastery),
    ],
    faqs: [
      faq("Do Indian citizens need a visa for Japan?", "Yes. Indian nationals need a short-term tourist visa before travel. We supply the documents you need for the application."),
      faq("When is the best season for Hokkaido?", "December to February is the winter season, with reliable snow at Niseko and the Sapporo Snow Festival usually in early February."),
      faq("Is a JR Pass required for this route?", "No. Your coach transfers are included in the tour, and a JR Pass is optional for extra rail travel."),
      faq("What should I pack for Hokkaido's winter?", "Pack thermal layers, a warm waterproof coat, gloves, a hat, and boots with good grip. Hand warmers are easy to buy locally if needed."),
      faq("Can you cater for special diets?", "Vegetarian meals can be arranged with advance notice. Most hotels and restaurants are happy to adjust where possible."),
    ],
    featured: false,
    sortOrder: 2,
    priceInr: 129990,
    priceOriginalInr: 149990,
  },
  {
    slug: "osaka-hiroshima-heritage",
    countrySlug: "japan",
    title: "Osaka–Hiroshima Heritage",
    route: "Osaka • Nara • Hiroshima • Miyajima",
    summary:
      "Western Japan's food, history and sacred island on a relaxed journey by bullet train.",
    about:
      "This seven-day route starts in exuberant Osaka, visits Nara's ancient capital and travels west to Hiroshima and the red torii gates of Miyajima. It is a trip for travellers who love food, history and slower mornings.\n\nThe bullet train makes the long distances feel easy, with local guides adding context and plenty of free time in each stop.",
    heroImage: IMG.monastery,
    gallery: [IMG.monastery, IMG.santorini, IMG.mountain, IMG.hero],
    nights: 6,
    days: 7,
    badge: "Popular",
    themes: ["Culture", "Family", "Luxury"],
    bestMonths: ["Mar", "Apr", "Oct", "Nov"],
    highlights: [
      { icon: "UtensilsCrossed", label: "Osaka's Dotonbori street food and Kuromon market" },
      { icon: "Landmark", label: "Hiroshima Peace Memorial Park with a local guide" },
      { icon: "Ship", label: "Ferry to Miyajima and its floating torii gate" },
      { icon: "Binoculars", label: "Nara's deer park and Todai-ji temple" },
      { icon: "Train", label: "Shinkansen journeys between cities" },
    ],
    inclusions: [
      "6 nights in central 4-star hotels",
      "Daily breakfast",
      "Airport transfers and reserved bullet train tickets",
      "Local English-speaking guides on sightseeing days",
      "Sightseeing and ferry to Miyajima as listed",
    ],
    exclusions: [
      "International flights",
      "Optional JR Pass",
      "Most lunches and dinners",
      "Personal expenses and travel insurance",
      "Anything not listed under inclusions",
    ],
    itinerary: [
      day(1, "Arrive in Osaka", "Arrive at Kansai airport and transfer to your hotel. Explore the canal lights of Dotonbori in the evening.", "Osaka", IMG.monastery),
      day(2, "Osaka food and heritage", "Visit Osaka Castle and Kuromon market with your guide, then enjoy a free evening trying takoyaki and okonomiyaki.", "Osaka", IMG.santorini),
      day(3, "Nara day trip", "Travel to Nara to see Todai-ji temple and the deer park, returning to Osaka in the late afternoon.", "Osaka", IMG.mountain),
      day(4, "Osaka to Hiroshima", "Take the Shinkansen to Hiroshima. Visit Peace Memorial Park and the museum with a local guide.", "Hiroshima", IMG.hero),
      day(5, "Miyajima island", "Ferry across to Miyajima to see Itsukushima Shrine and the floating torii. Return for a free evening in Hiroshima.", "Hiroshima", IMG.monastery),
      day(6, "Hiroshima to Kyoto", "Travel east to Kyoto by bullet train and spend the afternoon among the temples of Higashiyama.", "Kyoto", IMG.santorini),
      day(7, "Departure", "Transfer to Kansai airport by train for your homeward flight.", undefined, IMG.mountain),
    ],
    faqs: [
      faq("Do Indian citizens need a visa for Japan?", "Yes. Indian nationals need a short-term tourist visa before travel. We provide a checklist and supporting documents."),
      faq("Is the JR Pass needed for this tour?", "Not for this itinerary, because your bullet train tickets are included. You can add a JR Pass if you want extra rail travel."),
      faq("What is the best time to visit western Japan?", "Spring (March–May) and autumn (October–November) offer the most comfortable weather, though the route is enjoyable year-round."),
      faq("How much walking will we do?", "City and shrine days involve a moderate amount of walking. Public transport and taxis are used where it helps."),
      faq("Is vegetarian food easy to find?", "Osaka and Hiroshima have plenty of vegetarian options, and your guide can point out suitable restaurants each day."),
    ],
    featured: false,
    sortOrder: 3,
    priceInr: 139990,
    priceOriginalInr: 164990,
  },
];

const generalFaqs = [
  {
    question: "How do I book a tour with MGR Global Connect?",
    answer:
      "Pick the package you like and share your travel dates and room preferences. We confirm availability and pricing within 24 hours, then hold your seats against a booking advance.",
  },
  {
    question: "What payment options do you accept, and can I pay in parts?",
    answer:
      "We accept UPI, credit and debit cards, net banking and bank transfers. Most packages can be split into an initial booking advance, with the balance payable before departure.",
  },
  {
    question: "Are visas and insurance included in the package price?",
    answer:
      "It depends on the itinerary, so every package page states exactly what is included and excluded. Visa assistance and travel insurance can be added to almost any trip at an extra cost.",
  },
  {
    question: "Can I customise an itinerary?",
    answer:
      "Yes. Every itinerary on this site is a starting point rather than a fixed product. Tell us your dates, budget and preferred pace, and we will rework the hotels, transfers and activities around them.",
  },
  {
    question: "What is your cancellation and refund policy?",
    answer:
      "Cancellation charges depend on how close you are to the departure date and on each supplier's own rules. You receive the full schedule in writing before you pay, and eligible refunds go back to your original payment method.",
  },
  {
    question: "Do you handle group and corporate trips?",
    answer:
      "We do. Family reunions, corporate offsites and large group departures are a regular part of what we run, and we assign a single coordinator so you have one point of contact for the whole booking.",
  },
  {
    question: "How do I reach support while I am travelling?",
    answer:
      "Contact us by phone, email or WhatsApp using the details in your booking documents. Every trip also includes a local emergency contact for each destination you visit.",
  },
];

const offers = [
  {
    id: fixedUuid("22222222", 1),
    kind: "OFFER",
    title: "Cherry Blossom Special",
    subtitle: "Tokyo, Mt. Fuji, Kyoto and Nara timed for sakura season",
    image: IMG.santorini,
    tripSlug: "cherry-blossom-special",
    badge: "Early Bird",
    sortOrder: 0,
  },
  {
    id: fixedUuid("22222222", 2),
    kind: "OFFER",
    title: "Kerala Backwaters Bliss",
    subtitle: "Houseboat nights, tea hills and Kochi's fishing nets",
    image: IMG.monastery,
    tripSlug: "kerala-backwaters-bliss",
    badge: "Season Sale",
    sortOrder: 1,
  },
  {
    id: fixedUuid("22222222", 3),
    kind: "OFFER",
    title: "Leh Ladakh Adventure",
    subtitle: "High passes, monasteries and the blue of Pangong Lake",
    image: IMG.mountain,
    tripSlug: "leh-ladakh-adventure",
    badge: "Last Minute",
    sortOrder: 2,
  },
  {
    id: fixedUuid("22222222", 4),
    kind: "DEAL",
    title: "Tokyo–Kyoto Classic",
    subtitle: "8 days across Tokyo, Hakone, Kyoto and Osaka",
    image: IMG.mountain,
    tripSlug: "tokyo-kyoto-classic",
    badge: "A DREAM VACATION",
    sortOrder: 0,
  },
];

const siteSettings = [
  {
    key: "fx",
    value: {
      jpyPerInr: FX_JPY_PER_INR,
      updatedAt: new Date().toISOString(),
    },
  },
  {
    key: "contact",
    value: {
      phone: "+1 234 567 890",
      email: "info@globalconnect.com",
      supportEmail: "support@globalconnect.com",
      address:
        "MGR Global Connect Holidays Pvt. Ltd., B-120, Sector 63, Noida, Uttar Pradesh - 201301, India",
      hours: "Mon - Sat | 9:30 AM - 6:30 PM",
    },
  },
  {
    key: "hero",
    value: {
      eyebrow: "The World Awaits You",
      headlineLines: ["Explore.", "Dream."],
      scriptWord: "Discover.",
      subtitle:
        "Handpicked journeys to the world's most breathtaking places.",
      image: "/images/hero-boat.jpg",
    },
  },
  { key: "announcement", value: Prisma.JsonNull },
  { key: "stats", value: {} },
  {
    key: "social",
    value: [
      { id: "instagram", icon: "Instagram", href: "#", color: "#E1306C" },
      { id: "facebook", icon: "Facebook", href: "#", color: "#1877F2" },
      { id: "youtube", icon: "Youtube", href: "#", color: "#FF0000" },
      { id: "twitter", icon: "Twitter", href: "#", color: "#1DA1F2" },
      { id: "linkedin", icon: "Linkedin", href: "#", color: "#0A66C2" },
    ],
  },
];

function buildDepartureDates(tripIndex, count) {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const dates = [];
  for (let i = 1; i <= count; i += 1) {
    const dayOfMonth = 8 + ((tripIndex * 3 + i * 2) % 15);
    dates.push(new Date(Date.UTC(year, month + i, dayOfMonth)));
  }
  return dates;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("Missing DATABASE_URL in .env.local");
    process.exit(1);
  }

  const prisma = new PrismaClient();

  try {
    const countryBySlug = new Map();
    for (const country of countries) {
      const saved = await prisma.country.upsert({
        where: { slug: country.slug },
        update: country,
        create: country,
      });
      countryBySlug.set(country.slug, saved);
    }

    const allTrips = [
      ...indiaTrips.map((trip, index) => ({ trip, index })),
      ...japanTrips.map((trip, index) => ({ trip, index: index + indiaTrips.length })),
    ];
    const tripBySlug = new Map();
    const publishedAt = new Date();

    for (const { trip, index } of allTrips) {
      const country = countryBySlug.get(trip.countrySlug);
      if (!country) throw new Error(`Unknown country ${trip.countrySlug}`);

      const tripData = {
        countryId: country.id,
        title: trip.title,
        route: trip.route,
        summary: trip.summary,
        about: trip.about,
        heroImage: trip.heroImage,
        gallery: trip.gallery,
        nights: trip.nights,
        days: trip.days,
        badge: trip.badge ?? null,
        themes: trip.themes,
        bestMonths: trip.bestMonths,
        highlights: trip.highlights,
        inclusions: trip.inclusions,
        exclusions: trip.exclusions,
        itinerary: trip.itinerary,
        faqs: trip.faqs,
        brochureUrl: null,
        offerEndsAt: null,
        status: "PUBLISHED",
        featured: trip.featured,
        sortOrder: trip.sortOrder,
        ratingAvg: 0,
        reviewCount: 0,
      };

      const savedTrip = await prisma.trip.upsert({
        where: { slug: trip.slug },
        update: { ...tripData, publishedAt },
        create: { slug: trip.slug, ...tripData, publishedAt },
      });
      tripBySlug.set(trip.slug, savedTrip);

      const tripPrices = prices(trip.priceInr, trip.priceOriginalInr);
      for (const currency of ["INR", "JPY"]) {
        const price = tripPrices[currency];
        await prisma.tripPrice.upsert({
          where: {
            tripId_currency: { tripId: savedTrip.id, currency },
          },
          update: price,
          create: { tripId: savedTrip.id, currency, ...price },
        });
      }

      const departureDates = buildDepartureDates(index, 6);
      for (let i = 0; i < departureDates.length; i += 1) {
        const startDate = departureDates[i];
        const existing = await prisma.departure.findUnique({
          where: {
            tripId_startDate: { tripId: savedTrip.id, startDate },
          },
          select: { id: true },
        });
        if (!existing) {
          await prisma.departure.create({
            data: {
              tripId: savedTrip.id,
              startDate,
              seatsTotal: 12 + ((index + i * 3) % 9),
              seatsBooked: 0,
              status: "OPEN",
            },
          });
        }
      }

      console.log(`Seeded trip ${trip.title}`);
    }

    for (let i = 0; i < generalFaqs.length; i += 1) {
      const item = generalFaqs[i];
      const id = fixedUuid("11111111", i + 1);
      await prisma.faq.upsert({
        where: { id },
        update: {
          question: item.question,
          answer: item.answer,
          sortOrder: i,
          isActive: true,
        },
        create: {
          id,
          question: item.question,
          answer: item.answer,
          sortOrder: i,
          isActive: true,
        },
      });
    }

    for (const offer of offers) {
      const trip = offer.tripSlug ? tripBySlug.get(offer.tripSlug) : null;
      const data = {
        kind: offer.kind,
        title: offer.title,
        subtitle: offer.subtitle,
        image: offer.image,
        tripId: trip?.id ?? null,
        priceInr: null,
        priceJpy: null,
        badge: offer.badge ?? null,
        startsAt: null,
        endsAt: null,
        isActive: true,
        sortOrder: offer.sortOrder,
      };
      await prisma.offer.upsert({
        where: { id: offer.id },
        update: data,
        create: { id: offer.id, ...data },
      });
    }

    for (const setting of siteSettings) {
      await prisma.siteSetting.upsert({
        where: { key: setting.key },
        update: { value: setting.value },
        create: { key: setting.key, value: setting.value },
      });
    }

    console.log(
      `\n✓ Seeded ${countries.length} countries, ${allTrips.length} trips, ` +
        `${generalFaqs.length} FAQs, ${offers.length} offers and ${siteSettings.length} settings.`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
