import type { BuilderField } from "@/lib/fluency";

export interface Phrase {
  label: string;
  text: string;
}

export interface TemplateSection {
  id: string;
  title: string;
  when: string;
  phrases: Phrase[];
}

/** Words in [brackets] are blanks Yogesh fills with his own details. */
export const SPEAKING_TEMPLATES: TemplateSection[] = [
  {
    id: "intro",
    title: "Technical introduction",
    when: "First 60–90 seconds of any round",
    phrases: [
      {
        label: "Opening",
        text: "Hi, I'm Yogesh Gawande. I'm a software development engineer focused on Java backend development, mainly with Spring Boot and MySQL.",
      },
      {
        label: "Experience",
        text: "Over the last [duration], I've been building REST APIs, designing database schemas and working on the React front end when needed.",
      },
      {
        label: "Best project",
        text: "The project I'm most proud of is Tixify, a movie ticket booking platform where I handled show management, seat selection and seat locking so two users can't book the same seat.",
      },
      {
        label: "Second project",
        text: "I also built Sheti Bandhu, an AgriTech application that helps farmers get crop information, market prices and practical advice in one place.",
      },
      {
        label: "Close",
        text: "I enjoy solving data structure problems and I practise regularly on the Striver A2Z sheet. I'm looking for a role where I can own backend features end to end.",
      },
    ],
  },
  {
    id: "tixify",
    title: "Explaining Tixify's architecture",
    when: "System design round, or 'walk me through a project'",
    phrases: [
      {
        label: "One-line summary",
        text: "Tixify is a movie ticket booking system. Users browse movies and shows, pick seats, pay, and receive a confirmed booking.",
      },
      {
        label: "High-level design",
        text: "At a high level, there's a React front end, a Spring Boot REST API, and a MySQL database. The services are containerised with Docker.",
      },
      {
        label: "Data model",
        text: "The core tables are movies, theatres, screens, shows, seats and bookings. A show links a movie to a screen at a specific time, and each booking references the show and the seats.",
      },
      {
        label: "Hard problem",
        text: "The most interesting problem was concurrency. If two users click the same seat at the same moment, only one of them should get it.",
      },
      {
        label: "Solution",
        text: "I solved it with a temporary seat lock. When a user selects seats, we lock them for [a few] minutes inside a transaction. If payment succeeds, the lock becomes a booking; if it expires, the seats are released.",
      },
      {
        label: "Scaling",
        text: "If traffic grew, I would cache show and seat-map reads, add indexes on show ID and seat status, and move the seat locks to Redis with an expiry.",
      },
    ],
  },
  {
    id: "sheti",
    title: "Explaining Sheti Bandhu",
    when: "Product sense, impact and 'why did you build this'",
    phrases: [
      {
        label: "Problem",
        text: "Many farmers struggle to find reliable crop information and current market prices in one place. Sheti Bandhu solves that.",
      },
      {
        label: "What it does",
        text: "The app gives farmers crop guidance, market price information and practical advice, with a simple interface designed for first-time smartphone users.",
      },
      {
        label: "Tech stack",
        text: "It's built with a Spring Boot backend exposing REST APIs, a React front end, and MySQL for storing crops, prices and user data.",
      },
      {
        label: "Design choice",
        text: "I kept the API responses small and the screens simple, because many users are on slow mobile networks.",
      },
      {
        label: "What I'd improve",
        text: "Next, I'd add regional language support and push notifications for price changes.",
      },
    ],
  },
  {
    id: "code",
    title: "Walking through code out loud",
    when: "DSA round, live coding",
    phrases: [
      {
        label: "Restate",
        text: "Let me restate the problem to make sure I've understood it correctly.",
      },
      {
        label: "Clarify",
        text: "Before I start, can I ask a couple of clarifying questions? Can the input be empty, and can it contain duplicates or negative numbers?",
      },
      {
        label: "Brute force",
        text: "The brute-force approach is to check every pair, which gives O(n squared) time. Let me see if we can do better.",
      },
      {
        label: "Optimise",
        text: "If I store the values I've already seen in a HashMap, I can find the complement in constant time, so the whole solution becomes O(n) time and O(n) space.",
      },
      {
        label: "While coding",
        text: "Here I'm initialising two pointers, one at the start and one at the end. I'll move them towards each other based on the sum.",
      },
      {
        label: "Dry run",
        text: "Let me dry-run this with a small example to make sure the logic is correct.",
      },
      {
        label: "Edge cases",
        text: "Now let me check the edge cases: an empty array, a single element, and the case where no answer exists.",
      },
      {
        label: "Complexity",
        text: "So the final complexity is O(n) time, because we visit each element once, and O(1) extra space.",
      },
    ],
  },
  {
    id: "stuck",
    title: "When you're stuck or need time",
    when: "Any round: stay calm and keep talking",
    phrases: [
      {
        label: "Buy time",
        text: "That's a good question. Let me take a moment to think it through.",
      },
      {
        label: "Think aloud",
        text: "I'm not sure yet, but my first thought is to approach it like this.",
      },
      {
        label: "Ask for a hint",
        text: "I'm considering two approaches. Would it be fair to assume the input is sorted?",
      },
      {
        label: "Don't know",
        text: "I haven't worked with that directly, but based on how similar systems work, I'd expect it to behave like this.",
      },
      {
        label: "Correct yourself",
        text: "Actually, let me correct that. There's an edge case I missed, so I'll adjust the condition.",
      },
    ],
  },
  {
    id: "tradeoffs",
    title: "Discussing trade-offs",
    when: "System design and LLD rounds",
    phrases: [
      {
        label: "Two options",
        text: "There are two ways to handle this, and each has a trade-off.",
      },
      {
        label: "Pick one",
        text: "For this scale, I'd go with a relational database, because we need strong consistency for bookings.",
      },
      {
        label: "Cost of choice",
        text: "The downside is that writes are harder to scale horizontally, so I'd revisit this if traffic grew ten times.",
      },
      {
        label: "Consistency",
        text: "For payments I'd prefer consistency over availability, but for the movie catalogue, eventual consistency is acceptable.",
      },
    ],
  },
];

export interface HrBuilder {
  id: string;
  title: string;
  question: string;
  tip: string;
  fields: BuilderField[];
  example: Record<string, string>;
}

export const HR_BUILDERS: HrBuilder[] = [
  {
    id: "strength",
    title: "Strengths",
    question: "What is your greatest strength?",
    tip: "Name one strength, prove it with a real example, then link it to the job.",
    fields: [
      {
        id: "strength",
        label: "Your strength",
        hint: "e.g. breaking big problems into small steps",
        lead: "I'd say my biggest strength is",
      },
      {
        id: "example",
        label: "Proof from your work",
        hint: "A moment it made a difference",
        lead: "For example, while building Tixify,",
      },
      { id: "result", label: "Result", hint: "What changed because of it", lead: "As a result," },
      {
        id: "role",
        label: "Why it matters here",
        hint: "How it helps in this role",
        lead: "I think this will help me in this role because",
      },
    ],
    example: {
      strength: "breaking a big problem into small, testable pieces",
      example:
        "I split the booking flow into seat selection, seat locking and payment, and built and tested each part separately",
      result: "I found the double-booking bug early, before it reached users",
      role: "backend features are easier to deliver reliably when each part is tested on its own",
    },
  },
  {
    id: "weakness",
    title: "Weaknesses",
    question: "What is your biggest weakness?",
    tip: "Pick a real but non-critical weakness, and spend most of the answer on how you're fixing it.",
    fields: [
      {
        id: "weakness",
        label: "The weakness",
        hint: "Real, but not core to the job",
        lead: "One area I'm working on is",
      },
      {
        id: "impact",
        label: "How it showed up",
        hint: "A short, honest example",
        lead: "Earlier, this meant that",
      },
      {
        id: "action",
        label: "What you're doing about it",
        hint: "Concrete steps",
        lead: "To improve, I now",
      },
      {
        id: "progress",
        label: "Progress so far",
        hint: "Evidence it's working",
        lead: "Since then,",
      },
    ],
    example: {
      weakness: "spending too long polishing code before asking for feedback",
      impact: "I sometimes shared work late and had to redo parts after review",
      action: "share a small working version early and ask for review within a day",
      progress: "I get feedback sooner and my pull requests are smaller and easier to review",
    },
  },
  {
    id: "conflict",
    title: "Conflict resolution",
    question: "Tell me about a time you had a disagreement with a teammate.",
    tip: "Use STAR: Situation, Task, Action, Result. Stay respectful and focus on the outcome.",
    fields: [
      {
        id: "situation",
        label: "Situation",
        hint: "Where and what the disagreement was",
        lead: "In one project,",
      },
      { id: "task", label: "Task", hint: "What you needed to achieve", lead: "My goal was to" },
      {
        id: "action",
        label: "Action",
        hint: "How you handled it: listened, used data, found middle ground",
        lead: "So I",
      },
      { id: "result", label: "Result", hint: "Outcome and what you learned", lead: "In the end," },
    ],
    example: {
      situation: "a teammate and I disagreed on whether to lock seats in the database or in memory",
      task: "agree on an approach quickly without hurting our working relationship",
      action:
        "listened to his concerns, wrote down the pros and cons of both options, and suggested we test both with a small load script",
      result:
        "the database lock was safer, we went with it, and we both agreed the decision was based on data rather than opinion",
    },
  },
  {
    id: "about",
    title: "Tell me about yourself",
    question: "Tell me about yourself.",
    tip: "Present, past, future in under 90 seconds. Keep it about work.",
    fields: [
      { id: "present", label: "Present", hint: "Who you are and what you do now", lead: "I'm" },
      {
        id: "past",
        label: "Past",
        hint: "Your most relevant experience or project",
        lead: "Recently,",
      },
      {
        id: "skill",
        label: "What you're good at",
        hint: "Skills the role needs",
        lead: "Along the way, I've become comfortable with",
      },
      {
        id: "future",
        label: "Future",
        hint: "Why this role, why now",
        lead: "Now, I'm looking for",
      },
    ],
    example: {
      present:
        "Yogesh Gawande, a software development engineer focused on Java backend development",
      past: "I built Tixify, a movie ticket booking system with seat locking, and Sheti Bandhu, an AgriTech app for farmers",
      skill: "Spring Boot, REST API design, MySQL and solving DSA problems",
      future:
        "a backend role where I can own features end to end and keep learning from a strong team",
    },
  },
];

export interface VocabWord {
  word: string;
  say: string;
  avoid?: string;
  note?: string;
}

/** Tech words that are often mispronounced in interviews. `say` is a plain-English sound guide. */
export const TECH_VOCAB: VocabWord[] = [
  { word: "Cache", say: "KASH", avoid: "ka-CHAY", note: "Rhymes with cash." },
  { word: "Queue", say: "KYOO", avoid: "kyoo-ee", note: "Same sound as the letter Q." },
  { word: "Deque", say: "DECK", note: "Double-ended queue." },
  { word: "Schema", say: "SKEE-muh", avoid: "SHE-ma" },
  { word: "Hierarchy", say: "HY-er-ar-kee", avoid: "hi-RAR-chee" },
  { word: "Asynchronous", say: "ay-SIN-kruh-nus" },
  { word: "Idempotent", say: "eye-dem-POH-tunt", note: "Same request twice, same result." },
  { word: "Algorithm", say: "AL-guh-ri-thum", avoid: "al-go-RIT-um" },
  { word: "Recursion", say: "ri-KUR-zhun" },
  { word: "Integer", say: "IN-ti-jer", avoid: "in-TEE-ger" },
  { word: "Boolean", say: "BOO-lee-un" },
  { word: "Tuple", say: "TOO-pul" },
  { word: "Hibernate", say: "HY-ber-nayt" },
  { word: "Kubernetes", say: "koo-ber-NET-eez" },
  { word: "Nginx", say: "ENGINE-ex" },
  { word: "Linux", say: "LIN-ux", avoid: "LIE-nux" },
  { word: "MySQL", say: "my ess-kyoo-EL" },
  { word: "Daemon", say: "DEE-mun" },
  { word: "Height", say: "HITE", avoid: "heighth", note: "Ends with a T sound." },
  { word: "Width", say: "WIDTH", note: "Keep the D and the TH." },
  { word: "Paradigm", say: "PAIR-uh-dime" },
  { word: "Facade", say: "fuh-SAHD", note: "The design pattern." },
  { word: "Verbose", say: "ver-BOHS" },
  { word: "Epoch", say: "EE-pok" },
];

export interface FluencyTip {
  title: string;
  body: string;
}

export const FLUENCY_TIPS: FluencyTip[] = [
  {
    title: "Pause instead of 'um'",
    body: "A one-second silent pause sounds confident. A filler word sounds unsure. Breathe, then speak.",
  },
  {
    title: "Drop 'basically' and 'actually'",
    body: "Start the sentence with the point itself: say 'We lock the seat', not 'Basically, we actually lock the seat'.",
  },
  {
    title: "Signpost your answer",
    body: "Say 'There are three parts to this' at the start. It gives you a plan and stops you rambling.",
  },
  {
    title: "Short sentences",
    body: "One idea per sentence. Long sentences invite fillers while your brain catches up.",
  },
  {
    title: "Replace 'means' and 'na'",
    body: "Use 'in other words' or 'that is' to explain, and 'right?' sparingly to check understanding.",
  },
  {
    title: "Pace: 120–160 words a minute",
    body: "Interviewers write notes while you talk. Slightly slower than normal sounds calm and senior.",
  },
  {
    title: "End firmly",
    body: "Finish with a clear closing line such as 'So that's how I'd approach it' instead of trailing off with 'yeah, so…'.",
  },
];

export const SPEAKING_PROMPTS = [
  "Explain how a HashMap works internally in 60 seconds.",
  "Explain the difference between an abstract class and an interface.",
  "Walk me through what happens when a user books a seat in Tixify.",
  "Explain what Spring Boot dependency injection is to a beginner.",
  "Describe how you would design the database for Sheti Bandhu.",
  "Explain the time complexity of binary search and why.",
  "What is a database index, and when would you not add one?",
  "Tell me about a bug you fixed that you're proud of.",
];
