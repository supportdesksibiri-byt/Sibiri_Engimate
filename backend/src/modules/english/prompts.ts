export const PROMPTS = [
  { id: "introduce-yourself", level: "easy", task: "Introduce yourself to your new classmates." },
  { id: "daily-routine", level: "easy", task: "Describe what you do on a normal college day." },
  { id: "why-branch", level: "easy", task: "Why did you choose your engineering branch?" },
  {
    id: "ask-leave",
    level: "medium",
    task: "Ask your teacher for two days of leave and give a reason.",
  },
  {
    id: "explain-topic",
    level: "medium",
    task: "Explain something you learned this week to a friend.",
  },
  {
    id: "team-problem",
    level: "medium",
    task: "A teammate is not doing their part of a project. What do you say to them?",
  },
  { id: "interview-self", level: "hard", task: "In a job interview: tell me about yourself." },
  {
    id: "interview-strength",
    level: "hard",
    task: "In a job interview: what is your biggest strength? Give an example.",
  },
] as const;
