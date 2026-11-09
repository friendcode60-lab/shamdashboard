export interface ProjectTask {
  id: string;
  text: string;
  done: boolean;
}

export type ProjectStatus = "Active" | "Planning" | "Shipped";

export interface Project {
  id: string;
  name: string;
  tagline: string;
  status: ProjectStatus;
  stack: string[];
  repoUrl: string;
  tasks: ProjectTask[];
}

export const STACK_OPTIONS = [
  "Java",
  "Spring Boot",
  "React",
  "MySQL",
  "Docker",
  "PostgreSQL",
  "Redis",
  "Kafka",
  "AWS",
  "TypeScript",
  "Tailwind",
  "Flutter",
];

export const SEED_PROJECTS: Project[] = [
  {
    id: "tixify",
    name: "Tixify",
    tagline: "Movie ticket booking web app — shows, seats and payments.",
    status: "Active",
    stack: ["Java", "Spring Boot", "React", "MySQL", "Docker"],
    repoUrl: "",
    tasks: [
      { id: "t1", text: "Design seat-lock flow to prevent double booking", done: false },
      { id: "t2", text: "REST APIs for movies, shows and theatres", done: false },
      { id: "t3", text: "JWT auth with Spring Security", done: false },
      { id: "t4", text: "Dockerize backend + MySQL with docker-compose", done: false },
    ],
  },
  {
    id: "sheti-bandhu",
    name: "Sheti Bandhu",
    tagline: "AgriTech app helping farmers with crop info, prices and advice.",
    status: "Active",
    stack: ["Java", "Spring Boot", "React", "MySQL"],
    repoUrl: "",
    tasks: [
      { id: "s1", text: "Crop catalogue + market price module", done: false },
      { id: "s2", text: "Marathi / English language support", done: false },
      { id: "s3", text: "Farmer profile and saved crops", done: false },
    ],
  },
  {
    id: "narmada-digital",
    name: "Narmada Digital",
    tagline: "Digital services platform and business website.",
    status: "Planning",
    stack: ["React", "Spring Boot", "MySQL", "Docker"],
    repoUrl: "",
    tasks: [
      { id: "n1", text: "Define services and page structure", done: false },
      { id: "n2", text: "Contact / enquiry API with email alerts", done: false },
      { id: "n3", text: "Deploy with Docker on cloud VM", done: false },
    ],
  },
];
