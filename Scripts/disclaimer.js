/**
 * disclaimer.js — Home page disclaimer box and game-start logic
 *
 * This file controls everything that happens on index.html before the player
 * clicks "Play Game":
 *
 *   1. The disclaimer box is shown on top of the home screen.
 *   2. If the player clicks ANYWHERE except "Play Game", the disclaimer box
 *      shakes, a random sound plays, and a tooltip appears near their cursor
 *      reminding them to click the button.
 *   3. Clicking "Play Game" fades out the disclaimer and reveals the home page,
 *      also starting the background music.
 *   4. The music icon in the nav bar toggles mute on/off.
 */

import { randomAudios } from "./audio.js";

// ── Element references ────────────────────────────────────────────────────────
const gameBtn        = document.getElementById('start');       // "Play Game" button
const disclaimer     = document.getElementById('disc');        // the full disclaimer overlay
const fahSound       = new Audio('audios/fah.mp3');            // rejection sound
const instructionText = document.getElementById('text');       // "Click Play-Game" tooltip

// Background music that starts when the player presses Play Game
const bgMusic  = new Audio('audios/Background-Music/game-sound.mp3');
bgMusic.loop   = true;
bgMusic.volume = 0.3;

// ── State ─────────────────────────────────────────────────────────────────────
let isMuted     = false;   // tracks whether the player has muted the music
let gameStarted = false;   // true once "Play Game" has been clicked
let textTimeout;           // timer used to auto-hide the tooltip

// ── Start game ────────────────────────────────────────────────────────────────
/**
 * Called when the player clicks "Play Game".
 * Fades out the disclaimer, reveals the home page, and starts background music.
 */
function startGame() {
    gameStarted = true;

    // Start music — browsers block autoplay until user interaction, so this
    // is wrapped in a catch in case it still fails
    bgMusic.play().catch(err => console.log("Audio blocked:", err));

    // Fade out the disclaimer overlay
    disclaimer.style.opacity      = '0';
    disclaimer.style.pointerEvents = 'none';

    // Hide the tooltip if it is still visible
    if (instructionText) instructionText.style.display = 'none';

    // After the fade animation finishes, remove the disclaimer from the DOM
    // and trigger the home-page entrance animation
    setTimeout(() => {
        disclaimer.style.display = 'none';
        document.getElementById('home').classList.add('page-enter');
    }, 500);
}

// ── Music toggle ──────────────────────────────────────────────────────────────
const musicIcon  = document.querySelector('.music');
const muteTooltip = document.querySelector('.mute');

if (musicIcon) {
    musicIcon.addEventListener('click', () => {
        isMuted       = !isMuted;
        bgMusic.muted = isMuted;

        // Update the icon opacity and label text to reflect the new state
        muteTooltip.innerText     = isMuted ? "Unmute the Sound" : "Mute the Sound";
        musicIcon.style.opacity   = isMuted ? "0.5" : "1";
    });
}

// ── Click-anywhere guard ──────────────────────────────────────────────────────
/**
 * If the player clicks anywhere before pressing "Play Game", intercept the
 * click, shake the disclaimer box, and show the tooltip near their cursor.
 * This uses the capture phase (third arg = true) to intercept before the
 * click reaches any button.
 */
document.addEventListener('click', (e) => {
    // Once the game has started, remove this guard entirely
    if (gameStarted) return;

    // Let the "Play Game" button click pass through normally
    if (e.target.closest('#start')) return;

    // Block the click from reaching anything else
    e.stopPropagation();
    e.preventDefault();

    // Show and position the tooltip near the cursor
    if (instructionText) {
        clearTimeout(textTimeout);
        instructionText.classList.remove('fade-out');
        instructionText.style.display = 'block';
        instructionText.style.opacity = '1';
        instructionText.style.left    = `${e.pageX + 10}px`;
        instructionText.style.top     = `${e.pageY + 10}px`;

        // Auto-hide the tooltip after 0.5 s with a 2 s fade-out
        textTimeout = setTimeout(() => {
            instructionText.classList.add('fade-out');
            setTimeout(() => {
                if (instructionText.classList.contains('fade-out')) {
                    instructionText.style.display = 'none';
                }
            }, 2000);
        }, 500);
    }

    // Play the rejection sound and shake the disclaimer box
    fahSound.currentTime = 0;
    fahSound.play().catch(() => {});

    disclaimer.firstElementChild.classList.add('shake');
    setTimeout(() => {
        disclaimer.firstElementChild.classList.remove('shake');
    }, 500);

}, true); // true = capture phase so this fires before other listeners

// ── Wire up the Play Game button ──────────────────────────────────────────────
gameBtn.addEventListener('click', startGame);

// ── bfcache restore — re-trigger entrance animation ───────────────────────────
// When the browser restores this page from the back/forward cache instead of
// doing a full reload, DOMContentLoaded does NOT fire again.
// We listen for pageshow with event.persisted to re-add .page-enter so the
// animation replays reliably on back-navigation.
window.addEventListener('pageshow', (e) => {
    if (e.persisted && gameStarted) {
        const home = document.getElementById('home');
        home.classList.remove('page-enter');
        // Force a reflow so removing and re-adding the class restarts the animation
        void home.offsetWidth;
        home.classList.add('page-enter');
    }
});
