import { INITIAL_CREDITS, STORAGE_VERSION } from "../config";
import type { Member, SkillOffer, SkillSwapState } from "../types/skillswap";

function addHoursIso(baseDate: Date, hours: number): string {
  const d = new Date(baseDate.getTime() + hours * 60 * 60 * 1000);
  d.setSeconds(0, 0);
  return d.toISOString();
}

export const DEMO_MEMBERS: Member[] = [
  {
    id: "mem-maya",
    name: "Maya Patel",
    major: "Computer Science",
    bio: "Full-stack TypeScript engineer and teaching assistant for data structures and API design.",
    initials: "MP",
  },
  {
    id: "mem-lucas",
    name: "Lucas Weber",
    major: "Product Design",
    bio: "UI systems designer specializing in Figma design tokens, accessibility, and editorial grids.",
    initials: "LW",
  },
  {
    id: "mem-aisha",
    name: "Aisha Okafor",
    major: "Machine Learning",
    bio: "Researcher focused on PyTorch training pipelines, model evaluation, and applied NLP.",
    initials: "AO",
  },
  {
    id: "mem-kenji",
    name: "Kenji Sato",
    major: "Applied Mathematics",
    bio: "Peer tutor for linear algebra, probability, and conversational Japanese.",
    initials: "KS",
  },
  {
    id: "mem-elena",
    name: "Elena Rostova",
    major: "Comparative Literature",
    bio: "Academic writing advisor, essay coach, and bilingual Russian-Spanish peer mentor.",
    initials: "ER",
  },
  {
    id: "mem-mateo",
    name: "Mateo Alvarez",
    major: "Digital Media",
    bio: "Sound designer, podcast producer, and DSLR photography mentor for student creators.",
    initials: "MA",
  },
];

export function buildSeedOffers(now: Date): SkillOffer[] {
  const createdAt = now.toISOString();
  return [
    {
      id: "OFF-101",
      title: "TypeScript Patterns & React State Architecture",
      mentorId: "mem-maya",
      mentorName: "Maya Patel",
      category: "Programming",
      description:
        "Refactor messy component trees into predictable TypeScript state machines, custom hooks, and strict type guards.",
      level: "Intermediate",
      duration: 60,
      creditCost: 3,
      rating: 4.9,
      ratingCount: 14,
      createdAt,
      slots: [
        { id: "SLOT-101-A", startIso: addHoursIso(now, 5), isBooked: false },
        { id: "SLOT-101-B", startIso: addHoursIso(now, 28), isBooked: false },
        { id: "SLOT-101-C", startIso: addHoursIso(now, 74), isBooked: false },
      ],
    },
    {
      id: "OFF-102",
      title: "Data Structures & Technical Interview Drills",
      mentorId: "mem-maya",
      mentorName: "Maya Patel",
      category: "Programming",
      description:
        "Live whiteboard practice covering trees, graphs, sliding windows, and clean time-complexity explanations.",
      level: "Advanced",
      duration: 60,
      creditCost: 4,
      rating: 4.8,
      ratingCount: 11,
      createdAt,
      slots: [
        { id: "SLOT-102-A", startIso: addHoursIso(now, 1.5), isBooked: false },
        { id: "SLOT-102-B", startIso: addHoursIso(now, 48), isBooked: false },
      ],
    },
    {
      id: "OFF-103",
      title: "Python & PyTorch Model Debugging Clinic",
      mentorId: "mem-aisha",
      mentorName: "Aisha Okafor",
      category: "AI & ML",
      description:
        "Bring a training notebook and troubleshoot vanishing gradients, dataset leakage, batch sizing, and evaluation metrics.",
      level: "Intermediate",
      duration: 60,
      creditCost: 4,
      rating: 5.0,
      ratingCount: 9,
      createdAt,
      slots: [
        { id: "SLOT-103-A", startIso: addHoursIso(now, 6), isBooked: false },
        { id: "SLOT-103-B", startIso: addHoursIso(now, 30), isBooked: false },
        { id: "SLOT-103-C", startIso: addHoursIso(now, 96), isBooked: false },
      ],
    },
    {
      id: "OFF-104",
      title: "Foundations of Prompt & RAG Evaluation",
      mentorId: "mem-aisha",
      mentorName: "Aisha Okafor",
      category: "AI & ML",
      description:
        "Learn how to build reproducible retrieval benchmarks, chunking strategies, and confusion-matrix grading rubrics.",
      level: "Beginner",
      duration: 30,
      creditCost: 2,
      rating: 4.7,
      ratingCount: 7,
      createdAt,
      slots: [
        { id: "SLOT-104-A", startIso: addHoursIso(now, 12), isBooked: false },
        { id: "SLOT-104-B", startIso: addHoursIso(now, 54), isBooked: false },
      ],
    },
    {
      id: "OFF-105",
      title: "Figma Design Systems & Component Tokens",
      mentorId: "mem-lucas",
      mentorName: "Lucas Weber",
      category: "Design",
      description:
        "Structure scalable variables, auto-layout grids, and WCAG-compliant color scales for real product teams.",
      level: "Intermediate",
      duration: 60,
      creditCost: 3,
      rating: 4.9,
      ratingCount: 16,
      createdAt,
      slots: [
        { id: "SLOT-105-A", startIso: addHoursIso(now, 5), isBooked: false },
        { id: "SLOT-105-B", startIso: addHoursIso(now, 36), isBooked: false },
        { id: "SLOT-105-C", startIso: addHoursIso(now, 84), isBooked: false },
      ],
    },
    {
      id: "OFF-106",
      title: "Portfolio Critique & Case Study Storytelling",
      mentorId: "mem-lucas",
      mentorName: "Lucas Weber",
      category: "Design",
      description:
        "Tighten your UX case study narrative, typographic hierarchy, and visual proof before internship applications.",
      level: "Beginner",
      duration: 30,
      creditCost: 2,
      rating: 4.6,
      ratingCount: 8,
      createdAt,
      slots: [
        { id: "SLOT-106-A", startIso: addHoursIso(now, 18), isBooked: false },
        { id: "SLOT-106-B", startIso: addHoursIso(now, 64), isBooked: false },
      ],
    },
    {
      id: "OFF-107",
      title: "Conversational Japanese for Everyday Campus Life",
      mentorId: "mem-kenji",
      mentorName: "Kenji Sato",
      category: "Languages",
      description:
        "Practice polite phrasing, natural listening cadence, and reading practical menus and transit signage.",
      level: "Beginner",
      duration: 30,
      creditCost: 1,
      rating: 4.8,
      ratingCount: 19,
      createdAt,
      slots: [
        { id: "SLOT-107-A", startIso: addHoursIso(now, 4), isBooked: false },
        { id: "SLOT-107-B", startIso: addHoursIso(now, 26), isBooked: false },
        { id: "SLOT-107-C", startIso: addHoursIso(now, 70), isBooked: false },
      ],
    },
    {
      id: "OFF-108",
      title: "Linear Algebra Intuition & Matrix Proofs",
      mentorId: "mem-kenji",
      mentorName: "Kenji Sato",
      category: "Academics",
      description:
        "Demystify eigenvalues, SVD, and orthogonality visually so exam proofs and ML math click naturally.",
      level: "Intermediate",
      duration: 60,
      creditCost: 3,
      rating: 4.9,
      ratingCount: 12,
      createdAt,
      slots: [
        { id: "SLOT-108-A", startIso: addHoursIso(now, 10), isBooked: false },
        { id: "SLOT-108-B", startIso: addHoursIso(now, 50), isBooked: false },
      ],
    },
    {
      id: "OFF-109",
      title: "Academic Research Writing & Thesis Clarity",
      mentorId: "mem-elena",
      mentorName: "Elena Rostova",
      category: "Academics",
      description:
        "Structure literature reviews, tighten topic sentences, and polish citations for seminar papers and capstones.",
      level: "Intermediate",
      duration: 30,
      creditCost: 2,
      rating: 4.7,
      ratingCount: 10,
      createdAt,
      slots: [
        { id: "SLOT-109-A", startIso: addHoursIso(now, 8), isBooked: false },
        { id: "SLOT-109-B", startIso: addHoursIso(now, 40), isBooked: false },
        { id: "SLOT-109-C", startIso: addHoursIso(now, 108), isBooked: false },
      ],
    },
    {
      id: "OFF-110",
      title: "Spanish Pronunciation & Speaking Fluency Lab",
      mentorId: "mem-elena",
      mentorName: "Elena Rostova",
      category: "Languages",
      description:
        "Guided 30-minute conversation drills focused on verb aspect, rolling Rs, and real-world idiomatic fluency.",
      level: "Intermediate",
      duration: 30,
      creditCost: 2,
      rating: 4.5,
      ratingCount: 6,
      createdAt,
      slots: [
        { id: "SLOT-110-A", startIso: addHoursIso(now, 16), isBooked: false },
        { id: "SLOT-110-B", startIso: addHoursIso(now, 60), isBooked: false },
      ],
    },
    {
      id: "OFF-111",
      title: "Podcast Audio Editing & Noise Cleanup",
      mentorId: "mem-mateo",
      mentorName: "Mateo Alvarez",
      category: "Creative",
      description:
        "Learn EQ, compression, loudness normalization (-16 LUFS), and tight pacing for student podcasts and demos.",
      level: "Beginner",
      duration: 30,
      creditCost: 1,
      rating: 4.6,
      ratingCount: 9,
      createdAt,
      slots: [
        { id: "SLOT-111-A", startIso: addHoursIso(now, 7), isBooked: false },
        { id: "SLOT-111-B", startIso: addHoursIso(now, 44), isBooked: false },
      ],
    },
    {
      id: "OFF-112",
      title: "Editorial Portrait Lighting & Color Grading",
      mentorId: "mem-mateo",
      mentorName: "Mateo Alvarez",
      category: "Creative",
      description:
        "Master window-light shaping, exposure histograms, and natural skin-tone color grading in Lightroom.",
      level: "Advanced",
      duration: 60,
      creditCost: 5,
      rating: 4.9,
      ratingCount: 15,
      createdAt,
      slots: [
        { id: "SLOT-112-A", startIso: addHoursIso(now, 22), isBooked: false },
        { id: "SLOT-112-B", startIso: addHoursIso(now, 90), isBooked: false },
      ],
    },
    {
      id: "OFF-113",
      title: "Distributed Systems Architecture Clinic",
      mentorId: "mem-maya",
      mentorName: "Maya Patel",
      category: "Programming",
      description:
        "Deep dive into idempotency keys, consensus trade-offs, and event-driven queues for capstone projects.",
      level: "Advanced",
      duration: 60,
      creditCost: 5,
      rating: 5.0,
      ratingCount: 5,
      createdAt,
      slots: [
        {
          id: "SLOT-113-A",
          startIso: addHoursIso(now, 32),
          isBooked: true,
          bookingId: "BK-COHORT-RESERVED",
        },
      ],
    },
  ];
}

export function createInitialState(now: Date = new Date()): SkillSwapState {
  const balances: Record<string, number> = {};
  for (const member of DEMO_MEMBERS) {
    balances[member.id] = INITIAL_CREDITS;
  }

  return {
    version: STORAGE_VERSION,
    activeMemberId: DEMO_MEMBERS[0].id,
    members: DEMO_MEMBERS.map((m) => ({ ...m })),
    balances,
    offers: buildSeedOffers(now),
    bookings: [],
    ledger: [],
    reviews: [],
    idCounter: 1000,
  };
}
