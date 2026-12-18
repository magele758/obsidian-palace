import { describe, expect, it, vi } from 'vitest';
import {
  openSourceNoteOnReview,
  processReview,
  shouldOpenSourceNoteOnReview,
} from './reviewScheduler';

const cardWithSource = { sourceFile: 'notes/a.md' };

describe('review source note', () => {
  it('opens only a failed recall that names a source file', () => {
    expect(shouldOpenSourceNoteOnReview(1, cardWithSource)).toBe(true);
    expect(shouldOpenSourceNoteOnReview(4, cardWithSource)).toBe(false);
    expect(shouldOpenSourceNoteOnReview(2, { sourceFile: '' })).toBe(false);
    expect(shouldOpenSourceNoteOnReview(0, cardWithSource)).toBe(true);
    expect(shouldOpenSourceNoteOnReview(1, {})).toBe(false);
    expect(shouldOpenSourceNoteOnReview(3, cardWithSource)).toBe(false);
  });

  it('opens the source note once and does not write the vault', async () => {
    const openLinkText = vi.fn();
    const workspace = { openLinkText };
    const vault = { modify: vi.fn(), append: vi.fn() };

    await openSourceNoteOnReview(1, cardWithSource, workspace);
    expect(openLinkText).toHaveBeenCalledTimes(1);
    expect(openLinkText).toHaveBeenCalledWith('notes/a.md', '', true);

    await openSourceNoteOnReview(4, cardWithSource, workspace);
    expect(openLinkText).toHaveBeenCalledTimes(1);

    expect(vault.modify).not.toHaveBeenCalled();
    expect(vault.append).not.toHaveBeenCalled();
    expect(workspace).not.toHaveProperty('modify');
  });

  it('keeps sourceFile when a recall fails', () => {
    const card = {
      id: 'c1',
      front: 'q',
      back: 'a',
      sourceFile: 'notes/a.md',
      createdAt: 1,
      interval: 1,
      repetitions: 0,
      easeFactor: 2.5,
      nextReview: 1,
    };

    const result = processReview(card, 1);
    expect(result.sourceFile).toBe('notes/a.md');
    expect(result.front).toBe('q');
    expect(result.repetitions).toBe(0);
  });
});
