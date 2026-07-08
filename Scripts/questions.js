/**
 * questions.js — Timer helper for Dark Quiz
 *
 * The question bank has moved to data/questions.json and is loaded
 * at runtime via fetch() in game.js. This file now only exports
 * getTimerSeconds(), which game.js still imports as before.
 */

// ── Timer helper — called by game.js when showing each question ───────────────

/**
 * Returns the number of seconds the player gets to answer a question.
 * Scenario questions get extra time based on how long the question text is.
 */
export function getTimerSeconds(question) {
    if (question.type === 'mcq')      return 60;   // 1 minute for multiple choice
    if (question.type === 'complete') return 90;   // 1.5 minutes for fill-in-the-blank
    if (question.type === 'error')    return 60;   // 1 minute to find the bug
    if (question.type === 'scenario') {
        const base  = 120;                                          // 2 minutes base
        const extra = Math.floor(question.question.length / 100) * 30; // +30s per 100 chars
        return base + extra;
    }
    return 60; // fallback
}
