import { describe, expect, it } from 'vitest';
import type { Flashcard } from '../shared/types';
import { applyConfirmedQaFlashcards, parseQaPairs, toFlashcards } from './qaFlashcards';

const now = 1_700_000_000_000;
const sourceFile = 'notes/doc.md';

function fivePairText(): string {
  return [1, 2, 3, 4, 5]
    .map((i) => `Q: Question ${i}\nA: Answer ${i}`)
    .join('\n\n');
}

function fivePairJson(): string {
  return JSON.stringify(
    [1, 2, 3, 4, 5].map((i) => ({ front: `Question ${i}`, back: `Answer ${i}` }))
  );
}

function expectedCard(i: number): Flashcard {
  return {
    id: `id-${i}`,
    front: `Question ${i}`,
    back: `Answer ${i}`,
    sourceFile,
    createdAt: now,
    interval: 1,
    repetitions: 0,
    easeFactor: 2.5,
    nextReview: now,
  };
}

function idFactory(): () => string {
  let n = 0;
  return () => `id-${++n}`;
}

function cardsFrom(text: string): Flashcard[] {
  return toFlashcards(parseQaPairs(text), {
    sourceFile,
    now,
    createId: idFactory(),
  });
}

function expectSm2Cards(cards: Flashcard[]): void {
  expect(cards).toHaveLength(5);
  cards.forEach((card, index) => {
    expect(card).toEqual(expectedCard(index + 1));
    expect(card.sourceNodeId).toBeUndefined();
    expect(Object.keys(card)).not.toContain('sourceNodeId');
    expect(Object.prototype.hasOwnProperty.call(card, 'sourceNodeId')).toBe(false);
  });
}

describe('qa flashcards', () => {
  it('turns five Q/A pairs into five SM-2 cards', () => {
    expectSm2Cards(cardsFrom(fivePairText()));
  });

  it('turns a JSON array of front/back pairs into the same SM-2 cards', () => {
    expectSm2Cards(cardsFrom(fivePairJson()));
  });

  it('turns a fenced json array into the same SM-2 cards', () => {
    const fenced = '```json\n' + fivePairJson() + '\n```';
    expectSm2Cards(cardsFrom(fenced));
  });

  it('rejects text that is not a Q/A list or a JSON array', () => {
    expect(parseQaPairs('this is not qa')).toEqual([]);
    expect(parseQaPairs('{')).toEqual([]);
    expect(parseQaPairs('{"front":"x","back":"y"}')).toEqual([]);
    expect(parseQaPairs('')).toEqual([]);
  });

  it('returns the same array when confirmed text has no pairs', () => {
    const existing = [expectedCard(1)];
    const result = applyConfirmedQaFlashcards(existing, 'this is not qa', true);
    expect(result).toBe(existing);
    expect(result).toHaveLength(existing.length);
  });

  it('returns the same array when the user cancels', () => {
    const existing = [expectedCard(1)];
    const result = applyConfirmedQaFlashcards(existing, 'Q: q\nA: a', false);
    expect(result).toBe(existing);
    expect(existing).toHaveLength(1);
  });

  it('writes sourceNodeId only when the node id is known', () => {
    const cards = toFlashcards(
      [
        { front: 'known front', back: 'known back', nodeId: 'alpha' },
        { front: 'unknown front', back: 'unknown back', nodeId: 'nope' },
      ],
      { sourceFile, nodeIds: new Set(['alpha']), now, createId: idFactory() }
    );

    expect(cards).toHaveLength(2);
    expect(cards[0].sourceNodeId).toBe('alpha');
    expect(Object.keys(cards[0])).toContain('sourceNodeId');
    expect(cards[1].sourceNodeId).toBeUndefined();
    expect(Object.keys(cards[1])).not.toContain('sourceNodeId');
    expect(Object.prototype.hasOwnProperty.call(cards[1], 'sourceNodeId')).toBe(false);
  });
});
