/**
 * Pure Q&A parsing and flashcard initial values.
 * SM-2 initials match GraphExtractor: easeFactor 2.5, interval 1, repetitions 0, nextReview = createdAt.
 * Nothing here writes palace data. Callers must confirm before assigning the returned list.
 */

import type { Flashcard } from '../shared/types';

export interface QaPair {
  front: string;
  back: string;
  nodeId?: string;
}

export interface ToFlashcardsOptions {
  sourceFile?: string;
  /** sourceNodeId is written only when this set contains the pair's nodeId. */
  nodeIds?: ReadonlySet<string>;
  now?: number;
  createId?: () => string;
}

function defaultId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function unwrapFence(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*\n?([\s\S]*?)\n?```$/i);
  return (fenced ? fenced[1] : trimmed).trim();
}

function pairFromRecord(record: unknown): QaPair | null {
  if (!record || typeof record !== 'object') return null;
  const obj = record as Record<string, unknown>;
  const front = obj.front ?? obj.question ?? obj.q ?? obj.Q;
  const back = obj.back ?? obj.answer ?? obj.a ?? obj.A;
  if (!isNonEmptyString(front) || !isNonEmptyString(back)) return null;
  const nodeRaw = obj.nodeId ?? obj.sourceNodeId;
  const pair: QaPair = { front: front.trim(), back: back.trim() };
  if (isNonEmptyString(nodeRaw)) pair.nodeId = nodeRaw.trim();
  return pair;
}

function pairsFromJsonArray(text: string): QaPair[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed)) return null;
  const pairs: QaPair[] = [];
  for (const item of parsed) {
    const pair = pairFromRecord(item);
    if (pair) pairs.push(pair);
  }
  return pairs;
}

function parseLabeledPairs(text: string): QaPair[] {
  const re = /(?:^|\n)\s*(?:Q|Question)\s*[:：]\s*([\s\S]*?)\s*(?:A|Answer)\s*[:：]\s*([\s\S]*?)(?=\n\s*(?:Q|Question)\s*[:：]|$)/gi;
  const pairs: QaPair[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    const front = match[1].trim();
    const back = match[2].trim();
    if (front && back) pairs.push({ front, back });
  }
  return pairs;
}

/** Parse Q:/A: pairs or a JSON array. Never throws. Failure returns []. */
export function parseQaPairs(text: string): QaPair[] {
  try {
    if (typeof text !== 'string') return [];
    const unwrapped = unwrapFence(text);
    if (!unwrapped) return [];
    if (unwrapped.startsWith('[')) {
      const fromJson = pairsFromJsonArray(unwrapped);
      if (fromJson) return fromJson;
    }
    const fence = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/i);
    if (fence) {
      const inner = fence[1].trim();
      if (inner.startsWith('[')) {
        const fromJson = pairsFromJsonArray(inner);
        if (fromJson) return fromJson;
      }
    }
    return parseLabeledPairs(text);
  } catch {
    return [];
  }
}

export function toFlashcards(
  pairs: readonly QaPair[],
  options: ToFlashcardsOptions = {}
): Flashcard[] {
  const now = options.now ?? Date.now();
  const createId = options.createId ?? defaultId;
  const nodeIds = options.nodeIds;
  const cards: Flashcard[] = [];
  for (const pair of pairs) {
    const card: Flashcard = {
      id: createId(),
      front: pair.front,
      back: pair.back,
      sourceFile: options.sourceFile,
      createdAt: now,
      interval: 1,
      repetitions: 0,
      easeFactor: 2.5,
      nextReview: now,
    };
    if (pair.nodeId && nodeIds?.has(pair.nodeId)) {
      card.sourceNodeId = pair.nodeId;
    }
    cards.push(card);
  }
  return cards;
}

/**
 * Returns `existing` unchanged (same reference) when the user cancels or the text yields no pairs.
 * Does not mutate `existing`.
 */
export function applyConfirmedQaFlashcards(
  existing: readonly Flashcard[],
  text: string,
  confirmed: boolean,
  options?: ToFlashcardsOptions
): Flashcard[] {
  if (!confirmed) return existing as Flashcard[];
  const pairs = parseQaPairs(text);
  if (pairs.length === 0) return existing as Flashcard[];
  return [...existing, ...toFlashcards(pairs, options)];
}

export function latestAssistantText(
  messages: readonly { role: string; content: string }[] | null | undefined
): string {
  if (!messages) return '';
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (message?.role === 'assistant' && typeof message.content === 'string') {
      return message.content;
    }
  }
  return '';
}
