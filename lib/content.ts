/** Every fact on the site lives here, so it can be updated in one place. */
export const site = {
  name: "Alankrit S Bajoria",
  // Change this if the site moves to its own domain
  url: "https://alankrit100.github.io",
  email: "alankritbajoria100@gmail.com",
  linkedin: "https://www.linkedin.com/in/alankrit-bajoria-03a2ba416/",
  github: "https://github.com/alankrit100",
  title: "Alankrit S Bajoria | Engineer and startup operator",
  description:
    "Alankrit S Bajoria builds software, sells it and runs the operations behind it. See the products, campaigns and startups he has worked on from MIT Manipal.",
};

export type StoryId = "me" | "engineering" | "sales" | "operations" | "marketing";
export type Chapter = {
  /** short label for the tab */
  tab: string;
  title: string;
  where: string;
  text: string;
  /** engineering: how the thing works, step by step */
  flow?: string[];
  /** sales: names written on the paper */
  names?: string[];
  /** marketing: what the sound waves spell */
  shout?: string;
  tools?: string;
  link?: [string, string];
};

/**
 * The letter behind the person in the middle: one string per paragraph.
 * *Stars* mark the words a skimmer should catch.
 */
export const letter = [
  "As a kid I was *always building something*, and usually breaking it too. I haven’t changed much.",
  "In college I *said yes to way too much*. I spoke on stages, talked to strangers, and started plenty of things that went nowhere. I burned out once. I’d still rather try something and get it wrong than sit and wonder.",
  "What I enjoy most is *people*. I like finding out how someone thinks, and when they know more than I do, I try to just listen.",
  "Long term, I want to *build a company of my own*, in manufacturing or trade. There’s a lot I don’t know yet, so for now I’m putting in the hours.",
  "I *run, swim and lift*, usually with some hard endurance goal ahead of me. It teaches me to keep going on the days I don’t feel like it.",
  "If any of this sounds familiar, *write to me*. I’d like to hear your story too.",
];

/** What opens when someone picks a member of the crew. */
export const stories: { id: StoryId; /** its link, as in /#engineer */ slug: string; name: string; line: string; chapters: Chapter[] }[] = [
  {
    id: "engineering",
    slug: "engineer",
    name: "Engineer",
    line: "What I’ve built",
    chapters: [
      {
        tab: "whatsapp-support",
        title: "300+ customer conversations a day",
        where: "Campus Express",
        text: "An AI support platform on WhatsApp. It searches by meaning and by keyword, remembers the conversation, and checks its answers for made-up claims before they go out.",
        flow: ["Message", "Search", "Rerank", "Draft", "Check", "Reply"],
        tools: "Fastify, PostgreSQL with pgvector, Redis, Gemini, Docker",
      },
      {
        tab: "veyp",
        title: "VEYP, a marketplace I founded",
        where: "Founder",
        text: "YouTube creators post jobs and video editors bid on them. Google sign-in has four levels of channel access, so an editor only gets what the creator allows.",
        flow: ["Job posted", "Editors bid", "One accepted", "Rest closed"],
        tools: "React, TypeScript, Node.js, Express, MongoDB, Socket.io",
        link: ["Visit VEYP", "https://veyp.vercel.app"],
      },
      {
        tab: "quant-engine",
        title: "95% cheaper, with the same accuracy",
        where: "Telegram Quant Engine",
        text: "It pulls trading signals from 80+ Telegram channels and tests them against six months of market data. Filtering and batching 140,000+ messages cut the number of model calls by 25 times.",
        flow: ["140,000+ messages", "Filter", "Batch", "Extract signals", "Backtest"],
        tools: "Python, FastAPI, Supabase, Gemini, SvelteKit",
        link: ["View the code", "https://github.com/alankrit100/kattalan_telegram"],
      },
      {
        tab: "logistics-backend",
        title: "The system behind the orders",
        where: "Campus Express",
        text: "Backend services for warehousing, orders and shipment tracking. I connected Delhivery for pickups and shipments, and Zoho Books for invoices.",
        flow: ["Order", "Warehouse", "Pickup", "Tracking", "Invoice"],
        tools: "Next.js, TypeScript, PostgreSQL, Drizzle ORM, Redis, Docker",
      },
      {
        tab: "angular-migration",
        title: "Angular 8 to Angular 20",
        where: "Goyaana",
        text: "I moved an application across twelve major versions, broke old modules into standalone components, and built Ionic components for its web app.",
        flow: ["Version 8", "Deprecated code fixed", "Standalone components", "Version 20"],
        tools: "Angular, TypeScript, Ionic",
      },
    ],
  },
  {
    id: "sales",
    slug: "salesperson",
    name: "Salesperson",
    line: "What I’ve closed",
    chapters: [
      {
        tab: "Merchandise",
        title: "₹5–10L per account",
        where: "Search Your Merch",
        text: "I built the outbound pipeline by cold-calling college procurement teams, then negotiated and closed their merchandise orders.",
      },
      {
        tab: "Agreements",
        title: "Institutions I signed",
        where: "Search Your Merch",
        text: "I dealt directly with general secretaries and college committees. Some agreements included exclusivity.",
        names: ["BITS Pilani, all campuses", "IIT Bombay’s flagship fest", "Multiple IIMs", "ISB", "MIT Manipal", "Several NITs"],
      },
      {
        tab: "Campus campaign",
        title: "₹40L from one campus",
        where: "Campus Express",
        text: "Estimated revenue from MIT Manipal, in a 20 to 25 day campaign I planned and led there and at BITS Hyderabad.",
      },
      {
        tab: "Startup growth",
        title: "From first outreach to ongoing account",
        where: "Atlasship",
        text: "I found and onboarded small businesses and institutions, then managed the accounts. The company grew to a ₹40–50L monthly run rate while I worked alongside the founding team.",
      },
      {
        tab: "Corporate gifting",
        title: "The full sales cycle",
        where: "Kultkit",
        text: "Prospecting, negotiation and closing, with both companies and individual clients.",
      },
    ],
  },
  {
    id: "me",
    slug: "me",
    name: "Alankrit",
    line: "A letter from me",
    chapters: [],
  },
  {
    id: "operations",
    slug: "ops-manager",
    name: "Ops Manager",
    line: "What I’ve kept moving",
    chapters: [
      {
        tab: "700+ orders",
        title: "700+ orders, two campuses",
        where: "Campus Express",
        text: "I ran every order end to end across MIT Manipal and BITS Hyderabad in 20 to 25 days.",
      },
      {
        tab: "Tracking",
        title: "Every order accounted for",
        where: "Campus Express",
        text: "I built the sheets that tracked volume, revenue and performance by campus, and used them to move effort while the campaign was still running.",
      },
      {
        tab: "Supply chain",
        title: "A brand from factory to doorstep",
        where: "Kattalan",
        text: "I found the manufacturers, negotiated price and supply terms, and ran the Amazon and Flipkart stores through to fulfilment.",
      },
      {
        tab: "Partners",
        title: "15+ partners at once",
        where: "Search Your Merch",
        text: "I turned each client’s requirements into a plan, then coordinated vendors and our own team through procurement, production and delivery.",
      },
      {
        tab: "Summit",
        title: "A summit with a team of 200",
        where: "E-Cell, MIT Manipal",
        text: "I helped organise the Manipal Entrepreneurship Summit 2025, covering logistics, sponsors and speakers. Before that I handled logistics for 200+ teams at Techtatva 2024.",
      },
    ],
  },
  {
    id: "marketing",
    slug: "marketer",
    name: "Marketer",
    line: "What I’ve made people notice",
    chapters: [
      {
        tab: "Partner campaigns",
        title: "Campaigns for 15+ institutions",
        where: "Search Your Merch",
        shout: "15+ partners",
        text: "I directed the digital marketing team behind their Instagram presence and campaigns, and used engagement and order numbers to decide who to approach next.",
      },
      {
        tab: "Campus launch",
        title: "700+ orders in under a month",
        where: "Campus Express",
        shout: "700+ orders",
        text: "I planned the marketing and the selling together, spotted which channels were working, and shifted effort to them in real time.",
      },
      {
        tab: "Content",
        title: "Instagram, planned and produced",
        where: "Search Your Merch",
        shout: "Instagram",
        text: "I managed the content strategy and worked with video editors to grow the brand and bring in customers.",
      },
      {
        tab: "Search",
        title: "Getting found without paying for ads",
        where: "Atlasship",
        shout: "SEO",
        text: "I led AI-assisted SEO to bring in customers through search and strengthen inbound growth.",
      },
      {
        tab: "Founders",
        title: "Go-to-market for other founders",
        where: "E-Cell, MIT Manipal",
        shout: "Go to market",
        text: "I advised early-stage teams on how to launch and win their first customers.",
      },
    ],
  },
];

export const roles = [
  { when: "From Jan 2027", role: "Founder’s Office, Business Operations", org: "Nyayanidhi", what: "Joining in January.", next: true },
  { when: "2026", role: "Business Development", org: "Kultkit", what: "Outreach and closing for a corporate gifting startup, from first contact to signed deal." },
  { when: "Mar – Jul 2026", role: "Campaign Lead, then Software Engineering Intern", org: "Campus Express", what: "Led the campus sales campaign, then built backend services for the logistics platform, including Delhivery and Zoho Books integrations." },
  { when: "Feb – Aug 2026", role: "Business Operations and Growth", org: "Atlasship", what: "Worked alongside the founding team as the company grew to a ₹40–50L monthly revenue run rate." },
  { when: "Dec 2025 – Feb 2026", role: "Founder", org: "Kattalan", what: "Launched a workstation brand on Amazon and Flipkart, then wound it down." },
  { when: "2025", role: "Business Development and Brand Operations", org: "Search Your Merch", what: "Signed colleges and festivals, and coordinated their orders from procurement to delivery." },
  { when: "May – Oct 2025", role: "Web Development Intern", org: "Goyaana", what: "Moved an Angular application from version 8 to version 20." },
  { when: "Oct 2024 – Dec 2025", role: "Startup Development Executive", org: "E-Cell, MIT Manipal", what: "Helped run the Manipal Entrepreneurship Summit with a 200-member team." },
  { when: "2023 – 2027", role: "B.Tech, Cyber Physical Systems", org: "Manipal Institute of Technology", what: "Currently in the seventh semester." },
];
