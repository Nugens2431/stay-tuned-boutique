/**
 * Client-confirmed website content (Dec 2026). Used as defaults and written to the database by
 *   npm run db:content
 * After that, everything is edited in Admin → Website content.
 */

export const CLIENT_CONTACT = {
  phone: "+91 93420 91082",
  whatsapp: "9342091082",
  address: "Near High Court, Y. Othakadai,\nMadurai – 625107, Tamil Nadu",
};

/** Home page hero. Portrait photos (3:4) — the model is shown in full beside the text. */
export const CLIENT_HERO = [
  { eyebrow: "Made to measure", title: "Custom pieces, designed around you", subtitle: "Handcrafted, comfortable and finished to your size and style — XXXS to 5XL or your own measurements.",
    ctaLabel: "Start a custom order", ctaHref: "/custom-orders", image: "/hero/hero-custom-suit.jpg", imageAlt: "Model in an orange printed kurta set with dupatta" },
  { eyebrow: "The festive edit", title: "Tradition, tailored to you", subtitle: "Half sarees, suit sets and Anarkalis in premium fabrics, finished with a personal touch.",
    ctaLabel: "Shop the collection", ctaHref: "/shop", image: "/hero/hero-half-saree.jpg", imageAlt: "Model in a cream lotus-print half saree with a purple blouse" },
  { eyebrow: "Little ones", title: "Made for little moments", subtitle: "Festive and everyday traditional wear for kids — comfortable, playful and made with care.",
    ctaLabel: "Shop kids wear", ctaHref: "/collections/kids-wear", image: "/hero/hero-kids.jpg", imageAlt: "Girl in a blue top and skirt set with yellow striped frills" },
];

export const CLIENT_ANNOUNCEMENTS = [
  "Customised to your size — XXXS to 5XL",
  "Handcrafted in Madurai since 2021",
  "Delivered in 3–5 days within India",
  "Talk to a designer on WhatsApp · +91 93420 91082",
];

export const CLIENT_ABOUT = {
  eyebrow: "About us",
  title: "Handcrafted in Madurai, made around you",
  intro:
    "Stay Tuned Boutique is a women’s boutique in Madurai, Tamil Nadu, creating handcrafted, customised clothing — maxi dresses, Anarkalis, suit sets, sarees and more, finished with the personal attention only a boutique can give.\n\n" +
    "We started in 2021 and became an officially registered business in May 2022. From the beginning, our focus has been simple: premium fabrics, comfortable fits and thoughtful details, made the way you want them.\n\n" +
    "Choose a ready design in your size, add the details you love — feeding zip, padding, cancan and more — or tell us exactly what you have in mind. Our designers are a WhatsApp message away.",
  milestones: [
    { year: "2021", title: "Where it began", body: "Stay Tuned Boutique started in Madurai, creating handcrafted, customised pieces for women." },
    { year: "May 2022", title: "Officially registered", body: "The boutique became an officially registered business." },
    { year: "Today", title: "Now online", body: "Shop our collection online — pick your size and add-ons, or have a piece customised for you." },
  ],
};

export const CLIENT_BRAND_INTRO_BODY =
  "Since 2021, Stay Tuned Boutique has been creating handcrafted, customised clothing for women from our studio in Madurai — premium fabrics, comfortable fits and thoughtful details, finished with the personal attention only a boutique can give.";

export const CLIENT_SHIPPING_NOTE = "Delivered in 3–5 days within India; delivery times outside India may vary. Customised pieces ship once ready.";

const WA = "WhatsApp at +91 93420 91082";

export const CLIENT_POLICIES = {
  shipping: [
    "We ship from our boutique in Madurai, Tamil Nadu.",
    "Delivery time\nOrders within India are delivered in 3–5 days. For deliveries outside India, delivery times may vary depending on the destination.",
    "Customised and made-to-order pieces\nPieces that are stitched or customised for you are shipped once they are ready. Any extra time is shown on the product page — for example, “Wrap on saree” adds about 15 days.",
    "Shipping charges\nAny shipping charge is shown at checkout before you pay. International orders may attract customs duties or taxes in the destination country, payable by the customer.",
    "Delivery details\nPlease make sure your delivery address and phone number are complete and correct. Delays caused by incorrect details are outside our control.",
    `Questions about your delivery? Message us on ${WA}.`,
  ].join("\n\n"),
  refund: [
    "All sales are final. We do not accept returns and we do not offer refunds on any order.",
    "Many of our pieces are customised and made to order for you, so please check the size, add-ons and details carefully before you place your order.",
    `Not sure which size or option to choose? Talk to our designer on ${WA} before you buy — we’re happy to help.`,
  ].join("\n\n"),
  exchange: [
    "We do not offer exchanges on any order.",
    "Please review the size chart, your selected size, add-ons and any notes in the customization box before placing your order.",
    `For help choosing the right size or fit, talk to our designer on ${WA} before you buy.`,
  ].join("\n\n"),
  privacy: [
    "This policy explains how Stay Tuned Boutique collects and uses your information when you shop with us or contact us.",
    "What we collect\nYour name, phone number, email address and delivery address; your order details; and, for customised pieces, the measurements and notes you share with us.",
    "How we use it\nTo process, stitch and deliver your orders, to contact you about your order or enquiry, and to provide customer support.",
    "Payments\nPayments are processed securely by Razorpay. We never see or store your card, UPI or banking details.",
    "Sharing\nWe share your details only with the partners needed to complete your order, such as our payment provider and delivery partners. We do not sell your personal information.",
    `Your choices\nTo access, correct or delete your information, message us on ${WA} or use our contact page.`,
  ].join("\n\n"),
  terms: [
    "These terms apply to all purchases from Stay Tuned Boutique, Madurai, Tamil Nadu. By placing an order you agree to them.",
    "Products\nWe show our products as accurately as possible. Colours may look slightly different on your screen, and handcrafted pieces can have small variations — these are part of their character.",
    "Customised orders\nCustomised pieces are made using the size, add-ons, measurements and notes you provide. Please check them carefully before ordering.",
    "Prices and payment\nAll prices are in Indian Rupees (₹). Prices for add-ons are shown when you select them. Payments are processed securely through Razorpay.",
    "Shipping\nOrders within India are delivered in 3–5 days; delivery outside India may vary. See our Shipping Policy for details.",
    "Returns, refunds and exchanges\nAll sales are final. We do not offer returns, refunds or exchanges.",
    "Content\nAll photos, designs and text on this website belong to Stay Tuned Boutique and may not be copied without permission.",
    "Governing law\nThese terms are governed by the laws of India.",
    `Contact\nFor any questions about these terms, message us on ${WA}.`,
  ].join("\n\n"),
};

export const CLIENT_SEO = {
  title: "Stay Tuned Boutique Madurai — Custom Maxi Dresses & Ethnic Wear",
  description:
    "Handcrafted, customised women’s wear from Madurai since 2021 — maxi dresses, Anarkalis, suit sets and sarees with stitched blouses. Sizes XXXS to 5XL.",
  keywords: [
    "Stay Tuned Boutique", "boutique in Madurai", "Madurai boutique", "custom maxi dresses", "customised dresses online",
    "women's ethnic wear", "made to measure dresses India", "Anarkali suits", "suit sets for women", "silk sarees with stitched blouse",
    "feeding zip dresses", "maternity friendly dresses", "designer boutique Tamil Nadu",
  ].join(", "),
  address: { street: "Near High Court, Y. Othakadai", city: "Madurai", region: "Tamil Nadu", postalCode: "625107" },
  foundingDate: "2021",
};
