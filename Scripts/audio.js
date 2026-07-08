/**
 * audio.js — Sound effect pool for the home / disclaimer screen
 *
 * Exports a list of short sound effects and a helper that picks one at random.
 * These are used on the home page when the player clicks anywhere before
 * pressing "Play Game" — the disclaimer box shakes and plays a random sound.
 *
 * The game screen has its own audio elements defined directly in game.html
 * and controlled by game.js, so this file is only needed on index.html.
 */

// Pool of short sound effects — all loaded up front so playback is instant
export let audios = [
    new Audio('audios/fah.mp3'),        // rejection / wrong buzzer
    new Audio('audios/fart.mp3'),       // comedic wrong answer
    new Audio('audios/wet.mp3'),        // splash hit
    new Audio('audios/veryWet.mp3'),    // louder splash
    new Audio('audios/reverb.mp3'),     // level-clear chime
    new Audio('audios/wow.mp3'),        // correct answer cheer
    new Audio('audios/metal.mp3'),      // door-hit clank
    new Audio('audios/huh.mp3'),        // confused reaction
];

/**
 * Picks a random sound from the pool and plays it immediately.
 * Resets currentTime first so it plays from the start even if
 * the same sound was playing a moment ago.
 */
export function randomAudios() {
    const audio = audios[Math.floor(Math.random() * audios.length)];
    audio.currentTime = 0;
    audio.play();
}
