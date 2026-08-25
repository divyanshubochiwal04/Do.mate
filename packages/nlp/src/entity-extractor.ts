import { ExtractedEntities, TaskPriority } from '@domate/types';
import { parseNaturalDate, extractTimeOfDay } from './date-parser.js';

export function extractEntities(rawText: string, normalizedText: string): ExtractedEntities {
  const entities: ExtractedEntities = {};

  // 1. Priority extraction
  if (/\b(urgent|critical|highest|p0|sabse important|urgent kar do)\b/i.test(normalizedText)) {
    entities.priority = TaskPriority.URGENT;
  } else if (/\b(high|important|p1|high kar do|important kar do)\b/i.test(normalizedText)) {
    entities.priority = TaskPriority.HIGH;
  } else if (/\b(low|minor|p3|low kar do)\b/i.test(normalizedText)) {
    entities.priority = TaskPriority.LOW;
  } else if (/\b(medium|normal|p2|medium kar do)\b/i.test(normalizedText)) {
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

  // 5. Date & Time extraction (Use both normalizedText and rawText for Chrono and custom time parser)
  const parsedDate = parseNaturalDate(normalizedText) || parseNaturalDate(rawText);
  if (parsedDate.date) {
    entities.dueDate = parsedDate.date;
  }

  const time = extractTimeOfDay(rawText) || extractTimeOfDay(normalizedText);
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

    // Strip English command prefixes
    cleanTitle = cleanTitle.replace(/^(create|add|make|set|schedule)\s+(a\s+)?(high\s+priority\s+|urgent\s+priority\s+)?(task|reminder|alarm|meeting|call)?(\s*:)?\s*/i, '');
    cleanTitle = cleanTitle.replace(/^task\s+(create\s+kar\s+do|banao|banado)\s*/i, '');

    // Strip Hindi command preambles & intent phrases
    cleanTitle = cleanTitle.replace(/^(mera|meri|mujhe|is\s+task\s+ki|wo\s+task|woh\s+task|last\s+task)\s*/i, '');
    cleanTitle = cleanTitle.replace(/\s*(complete\s+kar\s+do|pura\s+kar\s+do|khatam\s+kar\s+do|mark\s+done|mark\s+as\s+done|mark\s+complete)$/i, '');
    cleanTitle = cleanTitle.replace(/\s*(priority\s+(high|low|urgent|medium|critical)\s*kar\s*do|priority\s+high|priority\s+urgent)$/i, '');
    cleanTitle = cleanTitle.replace(/\s*(shift\s+kar\s+do|par\s+shift\s+kar\s+do|postpone\s+kar\s+do)$/i, '');
    cleanTitle = cleanTitle.replace(/\s*(yaad\s+dilana|yaad\s+dila\s+dena|yaad\s+dilao)$/i, '');
    cleanTitle = cleanTitle.replace(/\s*(karna\s+hai|karni\s+hai|karo|banao|banado|finish\s+karna)$/i, '');
    cleanTitle = cleanTitle.replace(/\s*(ka\s+alarm|alarm\s+lagana|alarm\s+lagao|sone\s+ka\s+alarm)$/i, '');

    // Strip time & due qualifiers
    if (parsedDate.textExtracted) {
      cleanTitle = cleanTitle.replace(new RegExp(`\\b${escapeRegExp(parsedDate.textExtracted)}\\b`, 'gi'), '');
    }
    cleanTitle = cleanTitle.replace(/\s*(due|by|before|at|tak)\s+\d{1,2}(:\d{2})?\s*(am|pm)?/gi, '');
    cleanTitle = cleanTitle.replace(/\s*\d{1,2}(:\d{2})?\s*(baje|am|pm)/gi, '');
    cleanTitle = cleanTitle.replace(/\s*(subah|shaam|dopahar|raat|today|tomorrow|aaj|kal|parso)\s*/gi, '');
    cleanTitle = cleanTitle.replace(/\s*(with\s+)?(high|urgent|low|medium|critical)\s+priority/gi, '');
    cleanTitle = cleanTitle.replace(/@\w+/g, '');
    cleanTitle = cleanTitle.replace(/#\w+/g, '');
    cleanTitle = cleanTitle.replace(/\s+for\s+\d+\s*(hours?|mins?|minutes?)/gi, '');

    // Clean up residual words like "task", "ka"
    cleanTitle = cleanTitle.replace(/^task\s+/i, '');
    cleanTitle = cleanTitle.replace(/\s+task$/i, '');
    cleanTitle = cleanTitle.replace(/^(ka\s+|ki\s+|ko\s+|tak\s+)/i, '');
    cleanTitle = cleanTitle.replace(/\s+(ka|ki|ko|tak)$/i, '');
    cleanTitle = cleanTitle.trim();

    if (cleanTitle.length > 0) {
      entities.taskTitle = cleanTitle;
    }
  }

  return entities;
}

function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
