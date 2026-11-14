import type { DayKind, PlanDay, PlanLevel } from "@/lib/curriculum";

type Row = [title: string, task: string, minutes: number, kind: DayKind];

const LEVELS: { title: string; goal: string; rows: Row[] }[] = [
  {
    title: "Foundations",
    goal: "Speak about yourself clearly and get comfortable hearing your own voice.",
    rows: [
      [
        "Self-introduction draft",
        "Write a 5-line introduction: name, role, stack, best project, goal. Read it aloud 3 times.",
        15,
        "workplace",
      ],
      [
        "Record and listen",
        "Record your introduction on your phone. Note 2 words you rushed or swallowed.",
        15,
        "drill",
      ],
      [
        "Pause practice",
        "Read one paragraph of tech news aloud, pausing at every full stop for one second.",
        10,
        "drill",
      ],
      [
        "Filler-word audit",
        "Talk for 60 seconds about your day. Count every 'um', 'basically' and 'actually'.",
        10,
        "drill",
      ],
      [
        "Clear sentences",
        "Explain what a REST API is in 3 short sentences. One idea per sentence.",
        15,
        "code",
      ],
      [
        "Pronunciation set 1",
        "Practise cache, queue, schema, integer and algorithm from the guide, 5 times each.",
        10,
        "drill",
      ],
      [
        "Talk about your stack",
        "Explain why you use Java and Spring Boot in under 45 seconds.",
        15,
        "workplace",
      ],
      [
        "Mirror practice",
        "Say your introduction to a mirror, keeping eye contact and a steady pace.",
        10,
        "workplace",
      ],
      [
        "Pronunciation set 2",
        "Practise hierarchy, asynchronous, idempotent, recursion and boolean.",
        10,
        "drill",
      ],
      [
        "Level 1 check",
        "Record a 90-second introduction with no notes. Compare it with Day 2.",
        20,
        "drill",
      ],
    ],
  },
  {
    title: "Workplace fluency",
    goal: "Handle stand-ups, meetings and messages like a confident teammate.",
    rows: [
      [
        "Daily stand-up",
        "Say yesterday / today / blockers for a real task in under 45 seconds.",
        10,
        "workplace",
      ],
      [
        "Asking for help",
        "Practise 3 polite ways to ask a senior for help with a bug.",
        10,
        "workplace",
      ],
      [
        "Giving an update",
        "Explain the status of a feature that is delayed, with the reason and new date.",
        15,
        "workplace",
      ],
      [
        "Disagreeing politely",
        "Practise: 'I see your point. Another option could be…' on a design choice.",
        15,
        "workplace",
      ],
      [
        "Clarifying questions",
        "Write 5 clarifying questions for a vague task, then say them aloud.",
        10,
        "workplace",
      ],
      [
        "Status email",
        "Write a 5-line status email, then read it aloud as if in a meeting.",
        15,
        "workplace",
      ],
      [
        "Explaining a bug",
        "Describe a bug you fixed: what broke, why, and how you fixed it, in 60 seconds.",
        15,
        "code",
      ],
      [
        "Meeting phrases",
        "Practise phrases to interrupt, summarise and confirm next steps in a call.",
        10,
        "workplace",
      ],
      [
        "Talking to non-tech people",
        "Explain Tixify seat locking to someone who doesn't code.",
        15,
        "workplace",
      ],
      [
        "Level 2 check",
        "Record a mock stand-up plus a bug explanation, back to back, with no fillers.",
        20,
        "drill",
      ],
    ],
  },
  {
    title: "Technical vocabulary",
    goal: "Explain core CS and Java concepts precisely, in simple words.",
    rows: [
      ["HashMap internals", "Explain hashing, buckets and collisions in 60 seconds.", 15, "code"],
      [
        "OOP pillars",
        "Explain encapsulation, inheritance, polymorphism and abstraction with one Java example each.",
        20,
        "code",
      ],
      ["Interface vs abstract class", "Compare them and say when you would pick each.", 15, "code"],
      [
        "Time complexity words",
        "Say O(1), O(log n), O(n), O(n log n), O(n²) aloud with one example each.",
        15,
        "code",
      ],
      [
        "Collections tour",
        "Explain ArrayList vs LinkedList, HashSet vs TreeSet out loud.",
        15,
        "code",
      ],
      [
        "Multithreading basics",
        "Explain thread, race condition and synchronized in plain English.",
        20,
        "code",
      ],
      [
        "Spring Boot terms",
        "Explain dependency injection, beans and @RestController in 90 seconds.",
        20,
        "code",
      ],
      [
        "Database terms",
        "Explain index, join, transaction and ACID with Tixify examples.",
        20,
        "code",
      ],
      [
        "Pronunciation set 3",
        "Practise Hibernate, Kubernetes, Nginx, Linux, MySQL and daemon.",
        10,
        "drill",
      ],
      [
        "Level 3 check",
        "Pick 3 random topics from this level and explain each in 60 seconds, recorded.",
        25,
        "drill",
      ],
    ],
  },
  {
    title: "Code explanations",
    goal: "Think out loud while solving: restate, approach, code, test, complexity.",
    rows: [
      [
        "Restate and clarify",
        "Take Two Sum. Restate it and ask 3 clarifying questions aloud.",
        15,
        "code",
      ],
      [
        "Brute force first",
        "Explain the brute-force Two Sum and its complexity before coding.",
        15,
        "code",
      ],
      [
        "Optimise out loud",
        "Explain the HashMap Two Sum: why it is faster and what it costs.",
        15,
        "code",
      ],
      [
        "Narrate while coding",
        "Solve one easy array problem, describing every line as you type.",
        25,
        "code",
      ],
      [
        "Dry run",
        "Dry-run your solution on a small input, saying each variable's value.",
        15,
        "code",
      ],
      [
        "Edge cases",
        "List edge cases aloud for a string problem: empty, one char, all same, unicode.",
        15,
        "code",
      ],
      ["Two pointers", "Explain the two-pointer pattern using a sorted-array problem.", 20, "code"],
      [
        "Recursion walkthrough",
        "Explain a recursive solution and its call stack for n = 3.",
        20,
        "code",
      ],
      [
        "When you're stuck",
        "Practise 3 phrases to buy time and ask for a hint without sounding lost.",
        10,
        "drill",
      ],
      [
        "Level 4 check",
        "Solve one medium problem fully out loud in 25 minutes, recorded.",
        30,
        "drill",
      ],
    ],
  },
  {
    title: "STAR behavioural answers",
    goal: "Tell short, structured stories: Situation, Task, Action, Result.",
    rows: [
      [
        "Learn STAR",
        "Write one story about Tixify in 4 lines: Situation, Task, Action, Result.",
        15,
        "star",
      ],
      [
        "Tell me about yourself",
        "Build it in the HR answer builder and say it in under 90 seconds.",
        20,
        "star",
      ],
      ["Greatest strength", "Prepare a strength with a real example and its result.", 15, "star"],
      ["Weakness", "Prepare a real weakness and what you are doing to improve it.", 15, "star"],
      ["Conflict", "Prepare a disagreement story where you used data to decide.", 20, "star"],
      [
        "Failure",
        "Prepare a story about a mistake, what you learned and what changed.",
        20,
        "star",
      ],
      [
        "Tight deadline",
        "Prepare a story about delivering under pressure and how you prioritised.",
        15,
        "star",
      ],
      [
        "Why this company",
        "Prepare a 45-second answer linking your goals to the company.",
        15,
        "star",
      ],
      [
        "Questions for them",
        "Prepare 3 smart questions to ask the interviewer at the end.",
        10,
        "star",
      ],
      [
        "Level 5 check",
        "Answer 4 random HR questions back to back, recorded, each under 2 minutes.",
        25,
        "drill",
      ],
    ],
  },
  {
    title: "Project storytelling & design",
    goal: "Walk through architecture and defend trade-offs with confidence.",
    rows: [
      ["Tixify in 60 seconds", "Explain what Tixify does, who uses it and the stack.", 15, "code"],
      [
        "Tixify architecture",
        "Draw the architecture and explain front end, API and database aloud.",
        20,
        "code",
      ],
      [
        "Seat locking deep dive",
        "Explain how you stop two users booking the same seat.",
        20,
        "code",
      ],
      ["Sheti Bandhu story", "Explain the problem, users, features and stack.", 15, "code"],
      ["Data model", "Explain the main tables of one project and why you chose them.", 20, "code"],
      [
        "Scaling",
        "Explain how Tixify would handle 10× traffic: cache, indexes, replicas.",
        20,
        "code",
      ],
      [
        "Trade-offs",
        "Practise 'I chose X over Y because…, the downside is…' for 3 decisions.",
        15,
        "code",
      ],
      [
        "Failure handling",
        "Explain what happens if payment fails halfway through a booking.",
        15,
        "code",
      ],
      ["Handling pushback", "Practise answering 'Why not use NoSQL here?' calmly.", 15, "drill"],
      [
        "Level 6 check",
        "Give a 10-minute recorded system design walkthrough of one project.",
        30,
        "drill",
      ],
    ],
  },
  {
    title: "Interview drills",
    goal: "Put it all together under real interview pressure.",
    rows: [
      [
        "Timed intro + project",
        "Introduction plus one project walkthrough in 5 minutes total.",
        15,
        "drill",
      ],
      ["DSA round drill", "Solve 2 easy problems out loud in 40 minutes.", 40, "drill"],
      ["Core Java rapid fire", "Answer 10 Core Java questions, 1 minute each.", 20, "drill"],
      ["LLD drill", "Design the classes for a parking lot out loud in 30 minutes.", 30, "drill"],
      ["System design drill", "Design a URL shortener out loud in 30 minutes.", 30, "drill"],
      ["HR round drill", "Answer 6 behavioural questions with STAR, recorded.", 25, "star"],
      [
        "Mock with a friend",
        "Do a 45-minute mock with a friend or senior. Ask for 3 pieces of feedback.",
        45,
        "drill",
      ],
      ["Fix your weak spots", "Re-record the 2 answers your feedback flagged.", 20, "drill"],
      [
        "Full mock day",
        "Schedule and complete one full mock in the Mock Interview section.",
        60,
        "drill",
      ],
      [
        "Day 70: final recording",
        "Record your introduction again and compare it with Day 2. Celebrate!",
        20,
        "drill",
      ],
    ],
  },
];

export const COMMUNICATION_PLAN: PlanLevel[] = LEVELS.map((l, i) => ({
  level: i + 1,
  title: l.title,
  goal: l.goal,
  days: l.rows.map(([title, task, minutes, kind], j): PlanDay => ({
    day: i * 10 + j + 1,
    title,
    task,
    minutes,
    kind,
  })),
}));

export const ALL_PLAN_DAYS: PlanDay[] = COMMUNICATION_PLAN.flatMap((l) => l.days);

export const KIND_LABEL: Record<DayKind, string> = {
  workplace: "Workplace fluency",
  code: "Code explanation",
  star: "STAR answer",
  drill: "Interview drill",
};
