import { ExtractedEntities, TaskPriority } from '@domate/types';
import { parseNaturalDate, extractTimeOfDay } from './date-parser.js';

export function extractEntities(rawText: string, normalizedText: string): ExtractedEntities {
  const entities: ExtractedEntities = {};

  // 1. Priority extraction
  if (/\b(urgent|critical|highest|p0)\b/i.test(normalizedText)) {
    entities.priority = TaskPriority.URGENT;
  } else if (/\b(high|important|p1)\b/i.test(normalizedText)) {
    entities.priority = TaskPriority.HIGH;
  } else if (/\b(low|minor|p3)\b/i.test(normalizedText)) {
    entities.priority = TaskPriority.LOW;
  } else if (/\b(medium|normal|p2)\b/i.test(normalizedText)) {
    entities.priority = TaskPriority.MEDIUM;
  }

  // 2. Assignee extraction (e.g. "assign to Alex", "@alex")
  const mentionMatch = rawText.match(/@([a-zA-Z0-9_-]+)/);
  if (mentionMatch && mentionMatch[1]) {
    entities.assigneeName = mentionMatch[1];
  } else {
    const assignMatch = rawText.match(/assign(ed)? to ([A-Z][a-zA-Z0-9_-]*)/i);
    if (assignMatch && assignMatch[2]) {
      entities.assigneeName = assignMatch[2];
    }
  }

  // 3. Tags extraction (e.g. "#frontend #bug")
  const tagsMatch = rawText.match(/#([a-zA-Z0-9_-]+)/g);
  if (tagsMatch) {
    entities.tags = tagsMatch.map((t) => t.substring(1));
  }

  // 4. Duration extraction (e.g. "for 45 mins", "takes 2 hours")
  const durationHourMatch = normalizedText.match(/(\d+)\s*(hour|hr|hrs|ghante)/i);
  const durationMinMatch = normalizedText.match(/(\d+)\s*(min|minute|minutes|mins)/i);

  let totalMinutes = 0;
  if (durationHourMatch && durationHourMatch[1]) {
    totalMinutes += parseInt(durationHourMatch[1], 10) * 60;
  }
  if (durationMinMatch && durationMinMatch[1]) {
    totalMinutes += parseInt(durationMinMatch[1], 10);
  }
  if (totalMinutes > 0) {
    entities.durationMinutes = totalMinutes;
  }

  // 5. Date & Time extraction
  const parsedDate = parseNaturalDate(rawText);
  if (parsedDate.date) {
    entities.dueDate = parsedDate.date;
  }

  const time = extractTimeOfDay(rawText);
  if (time) {
    entities.time = time;
    entities.alarmTime = time;
  }

  // 6. Dependency target extraction (e.g. "Task A depends on Task B")
  const dependsOnMatch = rawText.match(/(.+) depends on (.+)/i);
  if (dependsOnMatch && dependsOnMatch[1] && dependsOnMatch[2]) {
    entities.taskTitle = dependsOnMatch[1].replace(/^(create|add|task)?\s*/i, '').trim();
    entities.dependencyTargetTitle = dependsOnMatch[2].trim();
  }

  // 7. Clean task title if not already set by dependency
  if (!entities.taskTitle) {
    let cleanTitle = rawText;
    // Strip command prefixes
    cleanTitle = cleanTitle.replace(/^(create|add|make|set)\s+(a\s+)?(task|reminder|alarm)?(\s*:)?\s*/i, '');
    cleanTitle = cleanTitle.replace(/\s*(due|by|before|at)\s+.+$/i, '');
    cleanTitle = cleanTitle.replace(/\s*(high|urgent|low|medium)\s+priority/i, '');
    cleanTitle = cleanTitle.replace(/@\w+/g, '');
    cleanTitle = cleanTitle.replace(/#\w+/g, '');
    cleanTitle = cleanTitle.replace(/\s+for\s+\d+\s*(hours?|mins?|minutes?)/i, '');
    cleanTitle = cleanTitle.trim();

    if (cleanTitle.length > 0) {
      entities.taskTitle = cleanTitle;
    }
  }

  return entities;
}
