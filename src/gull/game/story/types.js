/**
 * The story as data. Everything the campaign says lives under `src/gull/game/story/`: plain objects, no logic beyond
 * small look-ups, no DOM. What it all means is in `docs/story/bible.md`; the level briefs are in `docs/story/missions/`.
 *
 * Rules the content keeps (tests/gull/story.test.ts checks them):
 *  - A control is named by its action, `{flap}`, `{scout}` (ids in ../actions.ts). Never a key.
 *  - A radio line is 140 characters at most. A longer thought is two lines in the same beat.
 *  - Mother, the Committee, the Wing and the skipper never use an exclamation mark. The garrison may shout.
 *  - A name put into a line at play time is written `%who%` (never `{who}`, which would read as an action).
 */
export const FILE_IDS = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];
export const TIERS = ['calm', 'suspicious', 'alarmed', 'afterwards'];
/** A radio line, briefly: `say('mother', 'Noted.')`. Normal priority unless told otherwise. */
export function say(speaker, text, priority = 'normal') {
    return { speaker, priority, text };
}
/** A line said aloud in the scene, over the speaker's head. */
export function aloud(speaker, text, priority = 'normal') {
    return { speaker, priority, text, aloud: true };
}
