export type Person = {
  name: string;
  image: string | null;
  /** Colour that marks this person's comments across the track. */
  color: string;
  isViewer: boolean;
};

export type MessageView = {
  id: string;
  body: string;
  /** ISO date, or null to leave it out. */
  createdAt: string | null;
  author: Person;
  canDelete: boolean;
};

export type ThreadView = MessageView & {
  timestampMs: number;
  replies: MessageView[];
};

const COLORS = [
  "#ff8a73",
  "#ffd05c",
  "#7cc7ff",
  "#ff9fd0",
  "#8fe39b",
  "#c3b1ff",
  "#ffab5e",
  "#6fe0d6",
];

export const personColor = (index: number) => COLORS[index % COLORS.length];
