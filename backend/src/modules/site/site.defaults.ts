import type { SiteConfigPayload } from "./site.schemas";

export const DEFAULT_SITE_CONFIG: SiteConfigPayload = {
  announcement: {
    enabled: true,
    text: "New: Try EngiMate interactive demo free + 7-day Student Pro trial with offline desktop AI",
    ctaLabel: "Try free demo",
    ctaTo: "/#demo",
  },
  hero: {
    eyebrow: "For every branch · Day 1 of B.Tech to placement",
    headlineLead: "Your whole B.Tech journey,",
    headlineHighlight: "guided",
    headlineMiddle: "in",
    headlineAmber: "one place.",
    subtitle:
      "EngiMate knows your branch, university and semester. It tells you what to study this week, helps you clear doubts with AI that also works offline on desktop, and builds your career from the first year.",
    primaryCta: { label: "Log in", to: "/login" },
    secondaryCta: { label: "Explore features", to: "/#features" },
    launchNote:
      "Launching first for first-year students of MAKAUT-affiliated colleges in West Bengal.",
  },
  showcase: {
    enabled: true,
    eyebrow: "Inside EngiMate",
    title: "Built for labs, lecture halls, and late-night exam prep",
    subtitle:
      "Watch how your branch syllabus, previous-year papers, 75% attendance planner, and offline AI doubt solver work together in one workspace.",
    imageUrl: "",
    secondaryImageUrl: "",
    videoUrl: "",
    videoPosterUrl: "",
    cta: { label: "Start free workspace", to: "/register" },
  },
  demo: {
    enabled: true,
    eyebrow: "Interactive free demo",
    title: "Try EngiMate live before you sign up",
    subtitle:
      "Test the AI doubt solver, simulate your 75% attendance target, and explore previous-year exam questions right here.",
    freeUseBadge: "Free interactive preview · No card required",
    cta: { label: "Create your free account", to: "/register" },
  },
  features: {
    eyebrow: "Everything a first-year needs",
    title: "One platform instead of ten tabs and five WhatsApp groups",
    subtitle:
      "Notes, PYQs, labs, exams, AI help, planning, assignments and career guidance, all aware of your syllabus.",
    items: [
      {
        icon: "book",
        title: "Syllabus-mapped study",
        text: "Unit-wise notes, formula sheets and curated videos for your exact university syllabus.",
      },
      {
        icon: "exam",
        title: "PYQs and exam mode",
        text: "Previous-year papers, most-repeated questions and a day-by-day revision plan.",
      },
      {
        icon: "chat",
        title: "AI doubt solver",
        text: "Ask in English, Bengali or Hindi. Answers cite your notes. Offline on desktop.",
      },
      {
        icon: "flask",
        title: "Labs and viva",
        text: "Experiment explainers, viva question banks and a lab record helper.",
      },
      {
        icon: "cal",
        title: "Planner and attendance",
        text: "Timetable, deadlines, 75% attendance alerts and a CGPA calculator.",
      },
      {
        icon: "pen",
        title: "Writing studio",
        text: "Assignments, reports and PPTs in your college format, with citations.",
      },
      {
        icon: "users",
        title: "Seniors and community",
        text: "Notes from seniors, ask-a-senior, study groups and cross-branch teams.",
      },
      {
        icon: "rocket",
        title: "Career from year one",
        text: "Branch roadmaps, starter skills, projects, resume and placement prep.",
      },
    ],
  },
  spotlights: {
    aiEyebrow: "Offline AI",
    aiTitle: "AI that runs on your own laptop",
    aiText:
      "Ask doubts, turn lectures into notes, make mind maps and practise spoken English, even with no internet in the hostel.",
    aiCta: { label: "See the doubt solver", to: "/student/ai" },
    studioEyebrow: "Writing studio",
    studioTitle: "Assignments, reports and PPTs, done right",
    studioText:
      "You write; EngiMate explains the question, suggests an outline, formats it in your college's style and checks grammar and citations.",
    studioTags: ["Lab records", "Project reports", "Seminar PPTs", "IEEE citations"],
    studioCta: { label: "Open the studio", to: "/student/studio" },
  },
  pricing: {
    eyebrow: "Subscriptions & free demo",
    title: "Simple plans",
    subtitle: "Start free. Upgrade when you need offline AI and the full studio.",
    annualDiscountLabel: "Save 20% yearly",
    showComparison: true,
    plans: [
      {
        id: "free",
        name: "Free",
        tagline: "For everyday semester study & exam prep",
        monthlyPrice: "₹0",
        annualPrice: "₹0",
        unit: "forever",
        badge: "Free forever",
        trialNote: "Instant access · No card needed",
        popular: false,
        items: [
          "Syllabus and progress",
          "Previous-year papers and CGPA calculator",
          "Attendance and planner",
          "Limited AI questions",
        ],
        cta: { label: "Start free", to: "/register" },
      },
      {
        id: "pro",
        name: "Student Pro",
        tagline: "Complete offline desktop AI + academic studio",
        monthlyPrice: "₹149",
        annualPrice: "₹119",
        unit: "/ month",
        badge: "Most popular",
        trialNote: "Includes 7-day free desktop trial",
        popular: true,
        items: [
          "Everything in Free",
          "Offline desktop AI",
          "Voice notes and spoken English",
          "Full writing studio",
          "7-day desktop trial",
        ],
        cta: { label: "Start 7-day free trial", to: "/register" },
      },
      {
        id: "college",
        name: "College",
        tagline: "Campus-wide licences for batches & T&P cells",
        monthlyPrice: "Custom",
        annualPrice: "Custom",
        unit: "/ seat",
        badge: "Campus & T&P",
        trialNote: "Includes live campus pilot demo",
        popular: false,
        items: [
          "Pro for every student",
          "Admin and T&P tools",
          "Onboarding support",
          "Bulk seat & licence console",
        ],
        cta: { label: "Book free demo", to: "/contact" },
      },
    ],
  },
  faqs: [
    {
      q: "Is EngiMate free?",
      a: "There is a free plan with syllabus progress, previous-year papers, the CGPA calculator, attendance, planner and a limited number of AI questions. Student Pro adds offline desktop AI, voice notes, spoken English and the full writing studio with a 7-day free trial.",
    },
    {
      q: "Which university and year is it for?",
      a: "The first release is for first-year students of MAKAUT-affiliated colleges in West Bengal, in every branch. More universities and the second to fourth year follow in later phases.",
    },
    {
      q: "Does it really work without internet?",
      a: "The desktop app does: its core features work offline, except sign-up, sync and live feeds. It supports Windows 10/11, macOS 12+ and Ubuntu 22.04+, with 4 GB RAM minimum and 8 GB recommended for local AI. The website needs a connection.",
    },
    {
      q: "Will EngiMate write my assignments?",
      a: "No. It explains the question, suggests an outline, formats your work and checks grammar and citations. The writing is yours.",
    },
    {
      q: "Which languages are supported?",
      a: "English first, with Bengali and Hindi for guides and AI answers.",
    },
    {
      q: "Is there a mobile app?",
      a: "The website works in mobile browsers. A native mobile app is planned for a later phase.",
    },
    {
      q: "Is the attendance tracker my official record?",
      a: "No. It is your personal tracker to help you stay above 75%. Your college's records are the official ones.",
    },
  ],
  finalCta: {
    title: "Start first year with a plan, not panic.",
    subtitle: "Free for students. Set up in two minutes.",
    cta: { label: "Create my free account", to: "/register" },
  },
  seo: {
    title: "EngiMate - your whole B.Tech journey, guided",
    description:
      "One platform for every B.Tech branch: syllabus, previous-year papers, offline AI doubt solving, 75% attendance planner, writing studio and career guidance from day one.",
    keywords:
      "EngiMate, B.Tech study platform, MAKAUT syllabus, previous year questions, offline AI doubt solver, engineering attendance tracker, SGPA calculator, B.Tech career roadmap",
    ogTitle: "EngiMate - One platform for your full B.Tech journey",
    ogDescription:
      "Syllabus-mapped notes, PYQs, offline AI doubt solver, attendance alerts, writing studio and career guidance across 30+ engineering branches.",
    ogImage: "/logo.png",
    canonicalBaseUrl: "",
    robots: "index, follow",
  },
};
