import {
  allowedTransitions,
  canTransition,
  isBarredFromPublication,
  isPublicStatus,
  violatesPublicationBar,
} from './publish-rules';

/**
 * The Trainee/Intern rule and the fact-check state machine.
 *
 * CLAUDE.md singles this rule out as the one most likely to be implemented
 * wrongly in a way that passes casual testing — a permission check instead of a
 * per-record flag — so it gets the most direct tests in the codebase.
 */
describe('publication bar (the Trainee/Intern rule)', () => {
  const traineeContent = { isPublishable: false };
  const editorContent = { isPublishable: true };

  it('bars content whose snapshotted flag is false', () => {
    expect(isBarredFromPublication(traineeContent)).toBe(true);
  });

  it('allows content whose snapshotted flag is true', () => {
    expect(isBarredFromPublication(editorContent)).toBe(false);
  });

  it('blocks a transition to PUBLISHED for barred content', () => {
    expect(violatesPublicationBar(traineeContent, 'PUBLISHED')).toBe(true);
  });

  it('permits review of barred content — it can be reviewed, just never published', () => {
    // product.md: "A Supervisor can review and even formally approve their
    // drafts" — the bar is on publication alone, not on the workflow.
    expect(violatesPublicationBar(traineeContent, 'REVIEWED')).toBe(false);
    expect(violatesPublicationBar(traineeContent, 'APPROVED')).toBe(false);
    expect(violatesPublicationBar(traineeContent, 'ARCHIVED')).toBe(false);
  });

  it('permits publishing unbarred content', () => {
    expect(violatesPublicationBar(editorContent, 'PUBLISHED')).toBe(false);
  });

  it('depends only on the record, never on who is acting', () => {
    // The function takes no actor. An Admin who "can override any gate in the
    // system" has no parameter through which to override this one — the rule is
    // "permanently barred... no matter what".
    expect(violatesPublicationBar.length).toBe(2);
    expect(violatesPublicationBar(traineeContent, 'PUBLISHED')).toBe(true);
  });

  it('stays barred no matter what the author\'s role later becomes', () => {
    // The scenario the spec calls out: author promoted from Trainee to Editor.
    // The record is unchanged, so the answer is unchanged — there is no input
    // here that promotion could alter.
    const draftWrittenWhileTrainee = { isPublishable: false };
    const authorIsNowAnEditor = true;
    void authorIsNowAnEditor;
    expect(violatesPublicationBar(draftWrittenWhileTrainee, 'PUBLISHED')).toBe(true);
  });

  it('treats PUBLISHED as the only public-facing status', () => {
    expect(isPublicStatus('PUBLISHED')).toBe(true);
    for (const status of ['DRAFT', 'SUBMITTED_FOR_REVIEW', 'REVIEWED', 'APPROVED', 'UNPUBLISHED', 'ARCHIVED'] as const) {
      expect(isPublicStatus(status)).toBe(false);
    }
  });
});

describe('fact-check state machine', () => {
  it('follows the documented happy path', () => {
    expect(canTransition('DRAFT', 'SUBMITTED_FOR_REVIEW')).toBe(true);
    expect(canTransition('SUBMITTED_FOR_REVIEW', 'REVIEWED')).toBe(true);
    expect(canTransition('REVIEWED', 'APPROVED')).toBe(true);
    expect(canTransition('APPROVED', 'PUBLISHED')).toBe(true);
  });

  it('lets a reviewer send work back to draft', () => {
    expect(canTransition('SUBMITTED_FOR_REVIEW', 'DRAFT')).toBe(true);
    expect(canTransition('REVIEWED', 'DRAFT')).toBe(true);
  });

  it('refuses skipping review to publish straight from draft', () => {
    expect(canTransition('DRAFT', 'PUBLISHED')).toBe(false);
    expect(canTransition('DRAFT', 'APPROVED')).toBe(false);
  });

  it('supports unpublishing and republishing', () => {
    expect(canTransition('PUBLISHED', 'UNPUBLISHED')).toBe(true);
    expect(canTransition('UNPUBLISHED', 'PUBLISHED')).toBe(true);
  });

  it('treats ARCHIVED as terminal', () => {
    expect(allowedTransitions('ARCHIVED')).toEqual([]);
    expect(canTransition('ARCHIVED', 'DRAFT')).toBe(false);
    expect(canTransition('ARCHIVED', 'PUBLISHED')).toBe(false);
  });

  it('refuses to move published content back into drafting', () => {
    // Published work is the public record; it gets unpublished or archived,
    // never quietly edited back into a draft.
    expect(canTransition('PUBLISHED', 'DRAFT')).toBe(false);
  });

  it('rejects unknown transitions rather than defaulting to allow', () => {
    expect(canTransition('DRAFT', 'REVIEWED')).toBe(false);
    expect(canTransition('APPROVED', 'SUBMITTED_FOR_REVIEW')).toBe(false);
  });
});
