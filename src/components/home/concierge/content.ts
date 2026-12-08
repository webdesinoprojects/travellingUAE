/**
 * Fixed homepage copy and imagery for the concierge redesign. Kept in code
 * for now (not the home CMS). Photos are licensed Unsplash placeholders until
 * the client supplies their own.
 */
import type { ServiceEnquiryKey } from "@/lib/service-enquiry";

const unsplash = (id: string, width = 1200) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;

export const HERO_IMAGE = {
  src: unsplash("1512453979798-5ea266f8880c", 2400),
  alt: "Dubai skyline at dusk with the Burj Khalifa above the city lights",
};

export const ABOUT_IMAGE = {
  src: unsplash("1540962351504-03099e0a754b", 1400),
  alt: "Private jet waiting on the apron with its stairs down",
};

export const PILLARS = [
  { title: "Aviation", text: "Airline tickets in every cabin, and private jet charter" },
  { title: "Hospitality", text: "Five-star hotels, resorts and private villas" },
  { title: "Mobility", text: "Chauffeurs, airport transfers and luxury cars" },
  { title: "Concierge", text: "Dining, yachts, events and bespoke requests" },
];

export type ServiceCategory = "online" | "aviation" | "mobility" | "lifestyle" | "visa";

export const SERVICE_CATEGORIES: Array<{ key: "all" | ServiceCategory; label: string }> = [
  { key: "all", label: "All services" },
  { key: "online", label: "Book online" },
  { key: "aviation", label: "Aviation & flights" },
  { key: "mobility", label: "Cars & chauffeurs" },
  { key: "lifestyle", label: "Lifestyle & VIP" },
  { key: "visa", label: "Visa & pilgrimage" },
];

export type ConciergeService = {
  title: string;
  tag: string;
  category: ServiceCategory;
  description: string;
  points: string[];
  href: string;
  cta: string;
  image: string;
  imageAlt: string;
};

export const SERVICES: ConciergeService[] = [
  {
    title: "Luxury Hotels & Resorts",
    tag: "Hospitality",
    category: "online",
    description: "Search live rates and book five-star hotels, resorts and villas worldwide.",
    points: ["Live availability and instant booking", "Beachfront resorts and city icons", "Honeymoon and family stays"],
    href: "/hotels",
    cta: "Search hotels",
    image: unsplash("1571896349842-33c89424de2d", 900),
    imageAlt: "Resort pool lit up at night",
  },
  {
    title: "Holiday Packages",
    tag: "Holidays",
    category: "online",
    description: "Ready-made journeys with flights, stays, transfers and experiences, booked online.",
    points: ["Hand-picked itineraries", "Choose your hotel and options", "Secure online checkout"],
    href: "/trips",
    cta: "Browse holidays",
    image: unsplash("1514282401047-d79a71a590e8", 900),
    imageAlt: "Overwater villas above a turquoise lagoon",
  },
  {
    title: "Travel eSIM",
    tag: "Connectivity",
    category: "online",
    description: "Data plans for 190+ countries. Buy online and receive your QR code by email.",
    points: ["Instant activation QR", "No roaming surprises", "Plans by country or region"],
    href: "/esim",
    cta: "Find a plan",
    image: unsplash("1512941937669-90a1b58e7e9c", 900),
    imageAlt: "Smartphone held in a hand",
  },
  {
    title: "Flight Tickets",
    tag: "Aviation",
    category: "aviation",
    description: "International and regional tickets with leading airlines, in every cabin.",
    points: ["Economy, business and first class", "Multi-city and group fares", "Changes handled for you"],
    href: "/enquire/flight",
    cta: "Request a fare",
    image: unsplash("1436491865332-7a61a109cc05", 900),
    imageAlt: "Aircraft wing above the clouds",
  },
  {
    title: "Private Jet Charter",
    tag: "Aviation",
    category: "aviation",
    description: "The right aircraft for every journey, sourced from vetted charter operators.",
    points: ["Light to ultra long range jets", "Empty legs and one-way trips", "Catering and ground handling"],
    href: "/enquire/private-jet",
    cta: "Charter a jet",
    image: unsplash("1540962351504-03099e0a754b", 900),
    imageAlt: "Private jet parked on the apron",
  },
  {
    title: "Airport Meet & Assist",
    tag: "VIP arrivals",
    category: "aviation",
    description: "Fast-track arrivals, departures and transits with a dedicated greeter.",
    points: ["Meet and greet at the gate", "Lounge access", "Wheelchair and special assistance"],
    href: "/enquire/assist-service",
    cta: "Arrange assistance",
    image: unsplash("1569154941061-e231b4725ef1", 900),
    imageAlt: "Airliner on an airport taxiway",
  },
  {
    title: "Private Transfers & Chauffeurs",
    tag: "Chauffeur",
    category: "mobility",
    description: "Airport transfers, city-to-city journeys and chauffeurs on call.",
    points: ["Fixed prices, confirmed in advance", "Sedans, SUVs, vans and coaches", "Flight tracking on arrivals"],
    href: "/enquire/transfers",
    cta: "Book a transfer",
    image: unsplash("1503376780353-7e6692767b70", 900),
    imageAlt: "Black luxury saloon driving on an open road",
  },
  {
    title: "Luxury Car Rental",
    tag: "Fleet",
    category: "mobility",
    description: "Flagship saloons, premium SUVs and supercars, delivered to your door.",
    points: ["Daily, weekly and monthly", "Delivery to hotel or terminal", "Sports and grand tourers"],
    href: "/enquire/car-rental",
    cta: "Reserve a car",
    image: unsplash("1544636331-e26879cd4d9b", 900),
    imageAlt: "Silver hypercar photographed from the front",
  },
  {
    title: "Restaurant Reservations",
    tag: "Dining",
    category: "lifestyle",
    description: "Tables at sought-after restaurants, rooftop lounges and chef's tables.",
    points: ["Hard-to-get tables", "Birthdays and proposals arranged", "Dubai and international cities"],
    href: "/enquire/dining",
    cta: "Reserve a table",
    image: unsplash("1414235077428-338989a2e8c0", 900),
    imageAlt: "Plated fine-dining course on a set table",
  },
  {
    title: "Yacht Charter",
    tag: "Coastline",
    category: "lifestyle",
    description: "Private yachts along the Palm and Dubai Marina, from sunset cruises to full days.",
    points: ["Yachts of every size", "Catering and decor on board", "Celebrations and corporate days"],
    href: "/enquire/yacht",
    cta: "Charter a yacht",
    image: unsplash("1567899378494-47b22a2ae96a", 900),
    imageAlt: "White superyacht moored in clear water",
  },
  {
    title: "Cruises",
    tag: "At sea",
    category: "lifestyle",
    description: "Sailings across the Arabian Gulf, the Mediterranean and beyond.",
    points: ["Cabin and suite selection", "Pre and post-cruise stays", "Shore excursions"],
    href: "/enquire/cruise",
    cta: "Plan a cruise",
    image: unsplash("1546412414-e1885259563a", 900),
    imageAlt: "Burj Al Arab rising from the sea",
  },
  {
    title: "VIP & Bespoke Concierge",
    tag: "Bespoke",
    category: "lifestyle",
    description: "Personal assistance for special requests, events and lifestyle arrangements.",
    points: ["VIP arrangements and protocol", "Event and entertainment access", "Last-minute priority requests"],
    href: "/enquire/vip-concierge",
    cta: "Make a request",
    image: unsplash("1520250497591-112f2f40a3f4", 900),
    imageAlt: "Palm-lined resort pool at sunset",
  },
  {
    title: "Tailor-made Journeys",
    tag: "Itineraries",
    category: "lifestyle",
    description: "Custom itineraries for honeymoons, families, groups and executive travel.",
    points: ["Built around your dates and budget", "Multi-destination trips", "One contact from start to finish"],
    href: "/enquire/customized-packages",
    cta: "Design my trip",
    image: unsplash("1547234935-80c7145ec969", 900),
    imageAlt: "Red desert dunes under a pale sky",
  },
  {
    title: "Gulf Visas",
    tag: "Visa desk",
    category: "visa",
    description: "UAE, Saudi Arabia and GCC visit visas, handled by our visa team.",
    points: ["Tourist and visit visas", "Clear document checklists", "Status updates by WhatsApp"],
    href: "/gulf-visa",
    cta: "View Gulf visas",
    image: unsplash("1580674684081-7617fbf3d745", 900),
    imageAlt: "Dubai skyline beside palm trees",
  },
  {
    title: "Global Visas",
    tag: "Visa desk",
    category: "visa",
    description: "Schengen, UK, US and other visa applications, prepared with care.",
    points: ["Appointment booking", "Application review", "Travel insurance for visas"],
    href: "/global-visa",
    cta: "View global visas",
    image: unsplash("1578894381163-e72c17f2d45f", 900),
    imageAlt: "Passport, camera and map on a table",
  },
  {
    title: "Hajj & Umrah",
    tag: "Pilgrimage",
    category: "visa",
    description: "Pilgrimage packages and guidance, from visas to hotels near the Haram.",
    points: ["Umrah packages year round", "Hajj registration support", "Hotels, transport and guidance"],
    href: "/hajj-umrah",
    cta: "Explore packages",
    image: unsplash("1565552645632-d725f8bfc19a", 900),
    imageAlt: "Makkah clock tower above the city",
  },
  {
    title: "Travel Insurance",
    tag: "Cover",
    category: "visa",
    description: "Single-trip, annual and Schengen-compliant cover for every traveller.",
    points: ["Visa-ready certificates", "Medical and cancellation cover", "Family and senior plans"],
    href: "/enquire/insurance",
    cta: "Get a quote",
    image: unsplash("1450101499163-c8848c66ca85", 900),
    imageAlt: "Signing travel documents at a desk",
  },
];

export const JETS = [
  { key: "light", name: "Light Jet", seats: "6-8 passengers", range: "Up to about 1,500 NM", text: "Short regional hops and quick business trips, with private-aviation comfort and flexibility." },
  { key: "midsize", name: "Midsize Jet", seats: "7-9 passengers", range: "Up to about 3,000 NM", text: "Longer regional journeys with more cabin space and a quieter ride." },
  { key: "super-midsize", name: "Super Midsize Jet", seats: "8-10 passengers", range: "Up to about 3,500 NM", text: "Spacious cabins and the range for longer flights across the region and beyond." },
  { key: "heavy", name: "Heavy Jet", seats: "10-16 passengers", range: "Up to about 7,000 NM", text: "Long-range flying with stand-up cabins and premium interiors for international trips." },
];

export const REASONS = [
  { title: "Personal attention", text: "Every journey and arrangement is shaped around your preferences." },
  { title: "Premium experiences", text: "Exceptional travel, stays and lifestyle services, carefully chosen." },
  { title: "One trusted contact", text: "Flights, hotels, cars and requests coordinated in one place." },
  { title: "Book online or with us", text: "Hotels, holidays and eSIMs online; everything else through our desk." },
  { title: "Global reach", text: "Arrangements and experiences across international destinations." },
  { title: "Attention to detail", text: "We confirm the small things so nothing is left to chance." },
];

export const GALLERY = [
  { title: "Tarmac to skyline", place: "Dubai · International", image: unsplash("1540962351504-03099e0a754b", 1400), alt: "Private jet on the apron", wide: true },
  { title: "Golden hour on the Gulf", place: "Dubai Marina · Palm Jumeirah", image: unsplash("1567899378494-47b22a2ae96a", 900), alt: "Superyacht on calm water" },
  { title: "Architectural sanctuaries", place: "Palm Jumeirah · Worldwide", image: unsplash("1542314831-068cd1dbfeeb", 900), alt: "Resort pool glowing at dusk" },
  { title: "Elevated tables", place: "DIFC · Downtown Dubai", image: unsplash("1517248135467-4c7edcad34c4", 1400), alt: "Candle-lit restaurant interior", wide: true },
  { title: "Grand touring", place: "Dubai · Europe", image: unsplash("1503376780353-7e6692767b70", 900), alt: "Luxury saloon on the road" },
  { title: "Above the clouds", place: "Worldwide routes", image: unsplash("1436491865332-7a61a109cc05", 900), alt: "Aircraft wing above the clouds" },
  { title: "Icons of the coast", place: "Jumeirah · Dubai", image: unsplash("1546412414-e1885259563a", 900), alt: "Burj Al Arab rising from the sea" },
];

export const STEPS = [
  { title: "Get in touch", text: "Book online, send an enquiry or message us on WhatsApp." },
  { title: "Personal assistance", text: "Our team learns your requirements and preferences." },
  { title: "Your arrangement", text: "We confirm options, prices and every detail with you." },
  { title: "Enjoy the experience", text: "Travel with one team looking after you throughout." },
];

/** Services offered in the homepage enquiry desk selector. */
export const DESK_SERVICES: Array<{ key: ServiceEnquiryKey; label: string }> = [
  { key: "flight", label: "Flight tickets" },
  { key: "private-jet", label: "Private jet charter" },
  { key: "hotel", label: "Luxury hotels & resorts" },
  { key: "customized-packages", label: "Tailor-made journey" },
  { key: "transfers", label: "Private transfers & chauffeurs" },
  { key: "car-rental", label: "Luxury car rental" },
  { key: "dining", label: "Restaurant reservations" },
  { key: "yacht", label: "Yacht charter" },
  { key: "cruise", label: "Cruises" },
  { key: "assist-service", label: "Airport meet & assist" },
  { key: "insurance", label: "Travel insurance" },
  { key: "vip-concierge", label: "VIP & bespoke concierge" },
];
