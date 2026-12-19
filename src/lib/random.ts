import { promptTemplates, PhotoshootTemplate } from "./promptTemplates";

/**
 * Randomly shuffles the array of prompt templates and returns a subset of size `count`.
 * Falls back to maximum available if count is greater than the total number of templates.
 */
export function getRandomPrompts(count = 5): PhotoshootTemplate[] {
  const shuffled = [...promptTemplates].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}
