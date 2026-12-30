import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** A stable hue per project, so each one is recognisable in a list and on its page. */
export function projectHue(slug: string) {
  const hues = [163, 262, 18, 228, 340, 75, 195, 305];
  const sum = Array.from(slug).reduce((total, char) => total + char.charCodeAt(0), 0);
  return hues[sum % hues.length];
}

export function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((word) => Array.from(word)[0] ?? "").join("").toUpperCase();
}
