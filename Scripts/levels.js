/**
 * levels.js — Manages level progress and language selection
 *
 * This file is the single source of truth for:
 *   - How many levels the player has cleared (saved in localStorage so it
 *     persists even after closing the browser)
 *   - Which programming language the player chose for the current session
 *
 * Other files import the functions here instead of touching localStorage
 * directly, so all storage keys live in one place and are easy to change.
 */

// ── Storage keys ──────────────────────────────────────────────────────────────
// Using specific key names avoids conflicts if the player has other games open.
const STORAGE_KEY = 'darkquiz_progress';   // stores the highest level cleared
const LANG_KEY    = 'darkquiz_language';   // stores the chosen language name

// ── Progress helpers ──────────────────────────────────────────────────────────

/**
 * Returns how many levels the player has cleared.
 * Returns 0 if they have never played before.
 */
export function getProgress() {
    return parseInt(localStorage.getItem(STORAGE_KEY) || '0', 10);
}

/**
 * Saves a newly cleared level — but only if it is higher than the current
 * record. This prevents replaying level 3 from overwriting a level 8 record.
 */
export function setProgress(level) {
    const current = getProgress();
    if (level > current) {
        localStorage.setItem(STORAGE_KEY, level);
    }
}

/**
 * Wipes all saved progress and language from localStorage.
 * Called by the "Reset Progress" button on the level-select screen.
 */
export function resetProgress() {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LANG_KEY);
}

/**
 * Returns true if the player is allowed to enter a given level.
 * Level 1 is always open. Every other level requires the previous one
 * to have been cleared first.
 */
export function isLevelUnlocked(level) {
    if (level === 1) return true;
    return getProgress() >= level - 1;
}

// ── Language helpers ──────────────────────────────────────────────────────────

/**
 * Returns the language the player chose on the language-select screen,
 * or null if none has been chosen yet.
 */
export function getLanguage() {
    return localStorage.getItem(LANG_KEY) || null;
}

/**
 * Saves the chosen language so the game screen can read it.
 * Called when the player clicks a language card.
 */
export function setLanguage(lang) {
    localStorage.setItem(LANG_KEY, lang);
}
