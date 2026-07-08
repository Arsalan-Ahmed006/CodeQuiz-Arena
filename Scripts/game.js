/**
 * game.js — Main game engine
 *
 * HOW THE GAME WORKS:
 *   - The player controls a small box in the game arena using arrow keys,
 *     WASD, or by tapping/clicking.
 *   - In the centre of the arena is a glowing "DOOR" line.
 *   - When the player's box touches the door, a question pops up.
 *   - Each level has 5 questions. The player must attempt ALL 5.
 *   - Passing requires getting 3 or more correct out of 5.
 *   - The player has 5 lives. A wrong answer costs one life.
 *   - Running out of lives before all 5 questions are attempted ends the level early.
 *   - After the level ends (all questions done OR lives exhausted), a score
 *     screen shows the percentage and a grade.
 *
 * FILE DEPENDENCIES:
 *   - levels.js   → reads current level & language, saves cleared progress
 *   - questions.js → provides the question bank and per-type timer lengths
 */

import { setProgress, getLanguage } from './levels.js';
import { getTimerSeconds } from './questions.js';

// ── Load question bank from JSON (data/logic separation) ──────────────────────
// Fetch once at startup; the game loop only starts after data arrives.
// A loading message is shown in the arena hint while the fetch is in flight.
let QUESTIONS = null;

async function loadQuestions() {
    const res = await fetch('../data/questions.json');
    QUESTIONS  = await res.json();
}


// ══════════════════════════════════════════════════════════════════════════════
// CONSTANTS — change these numbers to tweak the game rules
// ══════════════════════════════════════════════════════════════════════════════

const TOTAL_QUESTIONS  = 5;   // questions shown per level (pool must have at least this many)
const PASS_THRESHOLD   = 3;   // correct answers needed to pass the level
const TOTAL_LIVES      = 5;   // lives per level (one lost per wrong answer)
const INITIAL_SPEED    = 4;   // starting player movement speed in px/frame
const MAX_SPEED        = 13;  // speed cap — gets faster after each correct answer
const SPEED_BOOST      = 1.2; // speed added per correct answer
const COLLISION_BUFFER = 16;  // how close (px) the player centre must be to the door line
const COOLDOWN_FRAMES  = 90;  // frames to wait after modal closes before checking collision again
                               // (~1.5 seconds at 60fps — gives player time to move away)

// ══════════════════════════════════════════════════════════════════════════════
// SESSION DATA — read from storage set by level-select and language-select pages
// ══════════════════════════════════════════════════════════════════════════════

// Which level is being played right now (set by the level-select page)
const level = parseInt(sessionStorage.getItem('darkquiz_current_level') || '1', 10);

// Which language the player chose (set by the language-select page)
const lang  = getLanguage() || 'Python';

// ══════════════════════════════════════════════════════════════════════════════
// GAME STATE — all mutable variables that change as the game runs
// ══════════════════════════════════════════════════════════════════════════════

let lives               = TOTAL_LIVES;   // lives remaining this level
let questionsAnswered   = 0;             // total attempts so far (correct + wrong)
let correctCount        = 0;             // correct answers so far (used for score %)
let speed               = INITIAL_SPEED; // current player speed
let playerX             = 60;            // player's horizontal position in px
let playerVel           = 0;             // current velocity (positive = right)
let isQuestionOpen      = false;         // true while the question modal is visible
let timerInterval       = null;          // reference to the countdown setInterval
let currentQuestion     = null;          // the question object currently being shown
let gameOver            = false;         // true when the level has been failed
let levelDone           = false;         // true when the level has been completed
let keysDown            = {};            // tracks which keyboard keys are held down
let collisionCooldown   = 0;             // frames remaining before collision is checked again
let usedQuestionIndices = [];            // indices of questions already shown this level
                                         // (prevents any question from appearing twice)

// ══════════════════════════════════════════════════════════════════════════════
// DOM REFERENCES — grabbed once at startup for performance
// ══════════════════════════════════════════════════════════════════════════════

// Game arena elements
const arena         = document.getElementById('game-arena');      // the play field
const player        = document.getElementById('player-box');      // the moving player box
const centerLine    = document.getElementById('center-line');     // the glowing door line
const hint          = document.getElementById('arena-hint');      // bottom hint text

// Question modal elements
const qOverlay      = document.getElementById('question-overlay'); // dark backdrop
const qTypeBadge    = document.getElementById('q-type-badge');     // MCQ / SCENARIO / etc.
const qTimer        = document.getElementById('q-timer');          // countdown number
const ringFill      = document.getElementById('ring-fill');        // SVG timer ring
const qText         = document.getElementById('q-text');           // question body text
const qOptions      = document.getElementById('q-options');        // MCQ button container
const qInputWrap    = document.getElementById('q-input-wrap');     // text input container
const qInput        = document.getElementById('q-input');          // answer textarea
const qSubmitBtn    = document.getElementById('q-submit-btn');     // submit button
const qResult       = document.getElementById('q-result');         // correct/wrong banner
const qAnswerReveal = document.getElementById('q-answer-reveal'); // model answer box

// End-screen elements
const lcOverlay     = document.getElementById('level-complete-overlay'); // win screen
const lcNextBtn     = document.getElementById('lc-next-btn');            // next level button
const goOverlay     = document.getElementById('game-over-overlay');      // loss screen

// Audio elements (defined in game.html)
const bgMusic    = document.getElementById('bg-music');     // looping background track
const sfxHit     = document.getElementById('sfx-hit');      // played when touching the door
const sfxCorrect = document.getElementById('sfx-correct');  // played on correct answer
const sfxWrong   = document.getElementById('sfx-wrong');    // played on wrong answer
const sfxGameOver= document.getElementById('sfx-gameover'); // played on level failure
const sfxWin     = document.getElementById('sfx-win');      // played on level clear

// ══════════════════════════════════════════════════════════════════════════════
// INITIALISATION — runs once when the page loads
// ══════════════════════════════════════════════════════════════════════════════

// Fill in the HUD labels with the current level and language
document.getElementById('nav-level').textContent  = level;
document.getElementById('nav-lang').textContent   = lang;
document.getElementById('hud-level').textContent  = level;
document.getElementById('hud-lang').textContent   = lang;
updateLivesHUD();
updateProgressHUD();

// Start background music (browsers may block this until the first user interaction)
bgMusic.volume = 0.25;
bgMusic.play().catch(() => {});

// Music mute toggle — clicking the music icon in the nav bar toggles mute
const musicIcon = document.getElementById('music-icon');
const muteLabel = document.getElementById('mute-label');
let muted = false;
musicIcon.addEventListener('click', () => {
    muted         = !muted;
    bgMusic.muted = muted;
    musicIcon.style.opacity = muted ? '0.5' : '1';
    muteLabel.textContent   = muted ? 'Unmute the Sound' : 'Mute the Sound';
});

/**
 * Keeps the door line perfectly centred even when the window is resized.
 * The line is positioned at half the arena width minus half its own width (3px).
 */
function positionLine() {
    centerLine.style.left = (arena.offsetWidth / 2 - 3) + 'px';
}
positionLine();
window.addEventListener('resize', positionLine);

// Place the player at the starting position
player.style.left = playerX + 'px';
player.style.top  = '50%';   // vertically centred via CSS transform

// ══════════════════════════════════════════════════════════════════════════════
// INPUT HANDLING
// ══════════════════════════════════════════════════════════════════════════════

// Track which keys are currently held — the game loop reads this every frame
document.addEventListener('keydown', e => { keysDown[e.key] = true; });
document.addEventListener('keyup',   e => { keysDown[e.key] = false; });

// Touch controls — swiping left or right moves the player
let touchStartX = null;
arena.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
}, { passive: true });

arena.addEventListener('touchmove', e => {
    if (isQuestionOpen || gameOver || levelDone) return;
    const dx = e.touches[0].clientX - touchStartX;
    playerVel = dx > 0 ? speed : -speed;   // positive dx → move right
    touchStartX = e.touches[0].clientX;    // update start point for next move event
}, { passive: true });

arena.addEventListener('touchend', () => {
    playerVel *= 0.3;   // slow down when finger is lifted
});

// Click controls — clicking the right half moves right, left half moves left
arena.addEventListener('click', e => {
    if (isQuestionOpen || gameOver || levelDone) return;
    const mid = arena.offsetWidth / 2;
    playerVel = e.clientX > mid ? speed : -speed;
    setTimeout(() => { playerVel = 0; }, 250);   // stop after a short burst
});

// ══════════════════════════════════════════════════════════════════════════════
// GAME LOOP — runs every animation frame (~60 times per second)
// ══════════════════════════════════════════════════════════════════════════════

function gameLoop() {
    // Stop the loop entirely when the level has ended
    if (gameOver || levelDone) return;

    if (!isQuestionOpen) {
        // ── Apply keyboard input ──
        if      (keysDown['ArrowRight'] || keysDown['d'] || keysDown['D']) playerVel =  speed;
        else if (keysDown['ArrowLeft']  || keysDown['a'] || keysDown['A']) playerVel = -speed;
        else playerVel *= 0.85;   // friction — player slows down when no key is held

        // ── Move player and clamp to arena boundaries ──
        playerX += playerVel;
        const arenaW  = arena.offsetWidth;
        const playerW = player.offsetWidth;
        playerX = Math.max(0, Math.min(arenaW - playerW, playerX));
        player.style.left = playerX + 'px';

        // ── Check for collision with the door line ──
        if (collisionCooldown > 0) {
            // Still in cooldown period after last modal close — skip collision check
            collisionCooldown--;
        } else {
            const lineX        = arenaW / 2;
            const playerCenter = playerX + playerW / 2;
            // Trigger a question if the player's centre is close enough to the line
            if (Math.abs(playerCenter - lineX) < COLLISION_BUFFER) {
                triggerQuestion();
            }
        }
    }

    requestAnimationFrame(gameLoop);
}

// ── Async init — fetch question data then start the loop ─────────────────────
// Show a brief loading message in the arena while the JSON is fetching.
// Once data arrives the hint is replaced and the game loop begins.
async function init() {
    hint.innerHTML = 'Loading questions…';
    hint.style.display = 'block';

    await loadQuestions();

    // Data ready — restore the standard movement hint and start the game
    hint.innerHTML = 'Press <kbd>←</kbd> <kbd>→</kbd> or tap to move.<br>'
                   + 'Reach the <span class="hl">DOOR</span> to unlock a question!';

    requestAnimationFrame(gameLoop);
}

init();

// ══════════════════════════════════════════════════════════════════════════════
// QUESTION TRIGGER — called when the player touches the door
// ══════════════════════════════════════════════════════════════════════════════

function triggerQuestion() {
    // Guard: never open two modals at once
    if (isQuestionOpen) return;

    // If all 5 questions have already been shown, the level should end.
    // (This is a safety check — normally endLevel is called from closeQuestion.)
    if (usedQuestionIndices.length >= TOTAL_QUESTIONS) {
        endLevel(correctCount >= PASS_THRESHOLD);
        return;
    }

    isQuestionOpen = true;
    playSfx(sfxHit);
    hint.style.display = 'none';   // hide the movement hint while the modal is open

    // Pick the next question — never repeating one already shown
    currentQuestion = getNextQuestion(lang, level);
    if (!currentQuestion) {
        // No questions left in the pool (shouldn't normally happen)
        isQuestionOpen = false;
        endLevel(correctCount >= PASS_THRESHOLD);
        return;
    }

    showQuestionModal(currentQuestion);
}

/**
 * Picks the next question that has NOT been shown yet this level.
 * The chosen index is added to usedQuestionIndices immediately — whether the
 * player answers correctly or not — so the same question never appears twice.
 */
function getNextQuestion(language, lvl) {
    const pool = QUESTIONS[language]?.[lvl - 1];   // 0-indexed array of questions
    if (!pool || pool.length === 0) return null;

    // Find question indices that have not been used yet
    const available = pool
        .map((_, i) => i)
        .filter(i => !usedQuestionIndices.includes(i));

    if (available.length === 0) return null;   // all questions exhausted

    // Pick randomly from the remaining unused questions
    const idx = available[Math.floor(Math.random() * available.length)];
    usedQuestionIndices.push(idx);   // mark as used BEFORE showing (correct OR wrong)
    return { ...pool[idx] };          // return a shallow copy to avoid mutating the bank
}

// ══════════════════════════════════════════════════════════════════════════════
// QUESTION MODAL — builds and displays the question UI
// ══════════════════════════════════════════════════════════════════════════════

function showQuestionModal(q) {
    // ── Reset all modal elements to a clean state ──
    // This is crucial because the same DOM elements are reused for every question.
    qOptions.innerHTML          = '';       // clear any previous MCQ buttons
    qInput.value                = '';       // clear previous typed answer
    qInput.disabled             = false;    // re-enable textarea (disabled after submit)
    qSubmitBtn.disabled         = false;    // re-enable submit button
    qInputWrap.style.display    = 'none';   // hide text input (shown only for non-MCQ)
    qResult.style.display       = 'none';   // hide result banner
    qResult.className           = 'q-result';
    qResult.innerHTML           = '';
    qAnswerReveal.style.display = 'none';   // hide model answer box
    qAnswerReveal.innerHTML     = '';

    // Show the modal backdrop
    qOverlay.classList.add('active');

    // ── Set the question type badge colour and label ──
    const typeMap  = { mcq: 'MCQ', complete: 'COMPLETE CODE', error: 'FIND THE ERROR', scenario: 'SCENARIO' };
    const colorMap = { mcq: '#4ade80', complete: '#facc15', error: '#f87171', scenario: '#818cf8' };
    qTypeBadge.textContent      = typeMap[q.type]  || q.type.toUpperCase();
    qTypeBadge.style.background = colorMap[q.type] || '#888';
    qTypeBadge.style.color      = '#000';

    // ── Render question text (newlines in the question string become <br> tags) ──
    qText.innerHTML = q.question.replace(/\n/g, '<br>');

    if (q.type === 'mcq') {
        // ── Multiple Choice — create one button per option ──
        q.options.forEach((opt, i) => {
            const btn = document.createElement('button');
            btn.className   = 'q-option-btn';
            // Label each option A, B, C, D using character codes (65 = 'A')
            btn.textContent = `${String.fromCharCode(65 + i)}. ${opt}`;

            btn.addEventListener('click', () => {
                if (btn.disabled) return;   // ignore clicks after one option is chosen
                stopTimer();
                disableAllOptions();        // lock all buttons so only one can be picked

                if (i === q.answer) {
                    // Correct answer chosen
                    btn.classList.add('correct');
                    showResult(true);
                } else {
                    // Wrong answer — highlight chosen red, correct one green, reveal answer
                    btn.classList.add('wrong');
                    qOptions.children[q.answer]?.classList.add('correct');
                    // Show the same answer-reveal box that text questions already get
                    qAnswerReveal.style.display = 'block';
                    qAnswerReveal.innerHTML = `<strong>Correct Answer:</strong><br><code>${q.options[q.answer]}</code>`;
                    showResult(false);
                }
            });
            qOptions.appendChild(btn);
        });

    } else {
        // ── Text answer (complete / error / scenario) — show the textarea ──
        qInputWrap.style.display = 'flex';

        // Reset onclick to avoid stale closures from previous questions
        qSubmitBtn.onclick = null;
        qSubmitBtn.onclick = () => {
            const val = qInput.value.trim();
            if (!val) return;   // do nothing if the textarea is empty

            stopTimer();
            qSubmitBtn.disabled = true;   // prevent double-submit
            qInput.disabled     = true;   // lock the textarea
            showTextResult(val, q);       // judge the answer locally
        };
    }

    // Start the countdown timer for this question type
    startTimer(getTimerSeconds(q));
}

// ══════════════════════════════════════════════════════════════════════════════
// COUNTDOWN TIMER — the circular ring that counts down from the time limit
// ══════════════════════════════════════════════════════════════════════════════

// Circumference of the timer ring SVG circle (r = 18)
const RING_CIRC = 2 * Math.PI * 18;

/**
 * Starts a countdown from the given number of seconds.
 * Always clears any existing timer first to prevent multiple timers running.
 */
function startTimer(seconds) {
    stopTimer();   // safety: clear any timer left over from a previous question
    let total     = seconds;
    let remaining = seconds;
    updateTimerDisplay(remaining, total);

    timerInterval = setInterval(() => {
        remaining--;
        updateTimerDisplay(remaining, total);
        if (remaining <= 0) {
            stopTimer();
            onTimerExpire();   // time ran out — count as wrong
        }
    }, 1000);
}

/** Clears the active timer interval. Safe to call even if no timer is running. */
function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

/**
 * Updates the visible countdown number and the SVG ring arc.
 * The ring colour shifts: green → yellow → red as time runs low.
 */
function updateTimerDisplay(remaining, total) {
    qTimer.textContent = remaining;

    const pct    = remaining / total;                   // 1.0 = full, 0.0 = empty
    const offset = RING_CIRC * (1 - pct);               // how much of the ring to hide

    ringFill.style.strokeDasharray  = RING_CIRC;
    ringFill.style.strokeDashoffset = offset;

    // Colour: green above 50%, yellow above 25%, red below 25%
    ringFill.style.stroke = pct > 0.5 ? '#4ade80' : pct > 0.25 ? '#facc15' : '#f87171';
}

/**
 * Called when the timer hits zero.
 * Locks all inputs, reveals the correct answer, then counts the attempt as wrong.
 */
function onTimerExpire() {
    disableAllOptions();
    qInput.disabled     = true;
    qSubmitBtn.disabled = true;

    // For MCQ, highlight which option was correct
    if (currentQuestion.type === 'mcq') {
        qOptions.children[currentQuestion.answer]?.classList.add('correct');
    }

    // Show the model answer so the player can learn
    // For MCQ the answer field is the correct option index — display the option text
    qAnswerReveal.style.display = 'block';
    if (currentQuestion.type === 'mcq') {
        qAnswerReveal.innerHTML = `<strong>Correct Answer:</strong><br><code>${currentQuestion.options[currentQuestion.answer]}</code>`;
    } else {
        qAnswerReveal.innerHTML = `<strong>Correct Answer:</strong><br><code>${currentQuestion.answer}</code>`;
    }

    showResult(false, true);   // false = wrong, true = timed out
}

// ══════════════════════════════════════════════════════════════════════════════
// RESULT DISPLAY — shows the correct/wrong banner and schedules modal close
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Shows the result banner inside the modal.
 * After a short delay the modal closes and the game loop resumes.
 *
 * @param {boolean} correct  - true if the player answered correctly
 * @param {boolean} timeout  - true if the timer expired (changes the message)
 */
function showResult(correct, timeout = false) {
    qResult.style.display = 'block';

    if (correct) {
        playSfx(sfxCorrect);
        qResult.className   = 'q-result correct-result';
        qResult.textContent = '✅ CORRECT! Firewall bypassed.';
        setTimeout(() => closeQuestion(true), 1800);
    } else {
        playSfx(sfxWrong);
        qResult.className   = 'q-result wrong-result';
        qResult.textContent = timeout
            ? "⏰ TIME'S UP! Clearance denied."
            : '❌ WRONG! System lockout initiated.';
        // Longer delay on wrong/timeout so the player can read the answer reveal
        setTimeout(() => closeQuestion(false), 4000);
    }
}

// ══════════════════════════════════════════════════════════════════════════════
// LOCAL ANSWER JUDGE — checks typed answers without any external API
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Called after the player submits a typed answer (non-MCQ questions).
 * Judges the answer locally using keyword matching, then shows the result.
 * Always reveals the model answer so the player can see what was expected.
 */
function showTextResult(userAnswer, q) {
    const correct = judgeLocally(userAnswer, q);

    // Always show the model answer for learning purposes
    qAnswerReveal.style.display = 'block';
    qAnswerReveal.innerHTML = `<strong>Model Answer:</strong><br><code>${q.answer}</code>`;
    qResult.style.display = 'block';

    if (correct) {
        playSfx(sfxCorrect);
        qResult.className   = 'q-result correct-result';
        qResult.textContent = '✅ CORRECT! Firewall bypassed.';
        setTimeout(() => closeQuestion(true), 2000);
    } else {
        playSfx(sfxWrong);
        qResult.className   = 'q-result wrong-result';
        qResult.textContent = '❌ INCORRECT. Study the model answer above.';
        // Longer delay so the player has time to read the model answer
        setTimeout(() => closeQuestion(false), 4500);
    }
}

/**
 * Judges a typed answer by comparing it to the stored model answer.
 * Uses different strategies per question type:
 *
 *   complete  → checks if the user's answer CONTAINS the expected fill-in
 *               (handles slash-separated alternatives like "async / await")
 *
 *   error     → extracts meaningful keywords from the model answer (ignoring
 *               common stopwords like "the", "is", "a") and requires the
 *               user's answer to contain at least 50% of them
 *
 *   scenario  → extracts code identifiers (variable names, function names)
 *               from the model answer and requires 35% to appear in the
 *               user's answer — allows different valid approaches
 */
function judgeLocally(userAnswer, q) {
    /**
     * Normalises a string for comparison:
     * lowercase, strip punctuation (but KEEP code symbols that can legitimately
     * be a whole answer, e.g. "=>", "?.", "&&", "::", "**", "++", "@"),
     * collapse whitespace.
     *
     * BUGFIX: the previous version only kept / - _ . : and stripped every
     * other symbol (=, >, <, *, &, +, ?, %, @, !, (), {}, [], ;, ,). Several
     * "complete the code" answers in questions.json are made ENTIRELY of
     * those symbols (e.g. answer "=>"). After stripping, the normalised
     * answer became an empty string, so the "complete" branch below produced
     * zero alternatives to match against and the question was marked wrong
     * even when the player typed the exact correct answer.
     */
    function norm(s) {
        return s.toLowerCase()
                .replace(/[^a-z0-9\s\/\-_.:=<>*&+?%@!(){}\[\];,]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
    }

    const ua = norm(userAnswer);   // normalised user answer
    const sa = norm(q.answer);     // normalised stored answer

    // ── Complete the Code ──────────────────────────────────────────────────────
    if (q.type === 'complete') {
        // Some answers have multiple valid forms separated by /
        // e.g. "async / await" means both words must be present, checked separately
        const alternatives = sa.split('/').map(s => s.trim()).filter(Boolean);

        // Safety net: if normalisation ever strips an answer down to nothing
        // (so there are no alternatives to check), fall back to a direct
        // case-insensitive, whitespace-trimmed comparison instead of always
        // failing the player.
        if (alternatives.length === 0) {
            return userAnswer.toLowerCase().trim().includes(q.answer.toLowerCase().trim());
        }

        return alternatives.some(alt => ua.includes(alt));
    }

    // ── Find the Error ─────────────────────────────────────────────────────────
    if (q.type === 'error') {
        // Common words that carry no meaning and should be ignored
        const stopwords = new Set([
            'the','a','an','is','are','was','were','it','in','of','to','and','or',
            'not','this','that','be','have','has','with','for','on','at','by','as',
            'from','but','so','if','its','you','we','should','could','would',
            'does','do','can','use','used','using'
        ]);

        // Extract meaningful keywords from the model answer
        const keywords = sa.split(' ').filter(w => w.length > 2 && !stopwords.has(w));
        if (keywords.length === 0) return ua.includes(sa);   // fallback to exact match

        // Require at least 50% of keywords to appear in the user's answer
        const threshold  = Math.max(1, Math.ceil(keywords.length * 0.5));
        const matchCount = keywords.filter(kw => ua.includes(kw)).length;
        return matchCount >= threshold;
    }

    // ── Scenario ───────────────────────────────────────────────────────────────
    if (q.type === 'scenario') {
        // Extract code identifiers (words starting with a letter/underscore)
        // Filters out very short tokens (under 4 chars) to ignore keywords like "for"
        const tokens  = sa.match(/[a-z_][a-z0-9_]*/g) || [];
        const unique  = [...new Set(tokens)].filter(t => t.length > 3);
        if (unique.length === 0) return ua.length > 10;   // fallback: non-empty answer

        // Require at least 35% of identifiers to appear — allows alternative solutions
        const threshold  = Math.max(1, Math.ceil(unique.length * 0.35));
        const matchCount = unique.filter(t => ua.includes(t)).length;
        return matchCount >= threshold;
    }

    return false;
}

// ══════════════════════════════════════════════════════════════════════════════
// MODAL CLOSE — hides the question modal and resumes the game
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Called after every question result (correct, wrong, or timed out).
 * Updates score tracking, repositions the player, starts a collision cooldown,
 * then either ends the level or continues to the next question.
 *
 * @param {boolean} correct - whether the player answered this question correctly
 */
function closeQuestion(correct) {
    stopTimer();
    qOverlay.classList.remove('active');   // hide the modal

    // ── Reposition player to the left side ──
    // This gives the player a moment to deliberately move back to the door
    // for the next question, rather than triggering it instantly.
    playerX   = 50;
    playerVel = 0;
    player.style.left = playerX + 'px';

    // ── Set collision cooldown ──
    // Prevents the collision from firing again on the very next frame
    // while the player is still near the door line.
    collisionCooldown = COOLDOWN_FRAMES;

    // Allow the game loop to run again
    isQuestionOpen = false;

    // ── Update score counters ──
    questionsAnswered++;
    if (correct) correctCount++;

    updateProgressHUD();

    // ── Deduct a life on wrong answer ──
    if (!correct) {
        lives--;
        updateLivesHUD();
    }

    // ── Check end conditions ──

    // If all 5 questions have been answered, the level is done regardless of lives
    if (questionsAnswered >= TOTAL_QUESTIONS) {
        endLevel(correctCount >= PASS_THRESHOLD);
        return;
    }

    // If lives ran out before all questions were answered, the level fails early
    if (lives <= 0) {
        endLevel(false);
        return;
    }

    // ── Level still going — show feedback and continue ──
    if (correct) {
        speed = Math.min(speed + SPEED_BOOST, MAX_SPEED);   // reward: player gets faster
        showArenaMessage(`✅ ${correctCount}/${TOTAL_QUESTIONS} correct — keep going!`);
    } else {
        showArenaMessage(`❌ ${lives} life${lives !== 1 ? 's' : ''} remaining — keep going!`);
    }

    requestAnimationFrame(gameLoop);   // resume the loop
}

// ══════════════════════════════════════════════════════════════════════════════
// LEVEL END — shows the win or game-over screen with score breakdown
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Ends the current level. Shows either the level-complete screen (if won)
 * or the game-over screen (if lost), each with a score percentage and grade.
 *
 * @param {boolean} won - true if the player passed (correctCount >= PASS_THRESHOLD)
 */
function endLevel(won) {
    // Set flags FIRST so the game loop exits on its next tick
    if (won) levelDone = true;
    else     gameOver  = true;

    bgMusic.pause();

    // ── Calculate score ──
    const percentage = Math.round((correctCount / TOTAL_QUESTIONS) * 100);
    const grade = percentage === 100 ? '🏆 PERFECT'
                : percentage >= 60   ? '✅ PASSED'
                : percentage >= 40   ? '⚠️ BARELY'
                :                      '❌ FAILED';

    // ── Score card HTML (reused in both win and loss screens) ──
    const scoreHTML = `
        <div class="score-display">
            <span class="score-pct">${percentage}%</span>
            <span class="score-grade">${grade}</span>
            <span class="score-detail">${correctCount} / ${TOTAL_QUESTIONS} correct</span>
        </div>`;

    if (won) {
        playSfx(sfxWin);

        // Save cleared level to localStorage so the next level unlocks
        setProgress(level);

        // Populate the win screen subtitle with the score card
        document.getElementById('lc-sub').innerHTML =
            `You bypassed the firewall.${scoreHTML}`;

        // "Next Level" button behaviour
        lcNextBtn.onclick = () => {
            if (level < 10) {
                // Store the next level number and go to language select
                sessionStorage.setItem('darkquiz_current_level', level + 1);
                location.href = 'language-select.html';
            } else {
                // All levels cleared — go back to level select
                location.href = 'level-select.html';
            }
        };

        // Special message if this was the final level
        if (level >= 10) {
            document.getElementById('lc-sub').innerHTML +=
                '<br><br>🎉 You cleared all 10 levels — you are the Dark Quiz Master!';
            lcNextBtn.textContent = 'FINISH';
        }

        setTimeout(() => { lcOverlay.style.display = 'flex'; }, 600);

    } else {
        playSfx(sfxGameOver);

        // Populate the game-over screen with the score card
        document.querySelector('#game-over-overlay .lc-sub').innerHTML =
            `You failed to provide correct clearance.${scoreHTML}`;

        setTimeout(() => { goOverlay.style.display = 'flex'; }, 600);
    }
}

// ══════════════════════════════════════════════════════════════════════════════
// HUD HELPERS — keep the heads-up display in sync with game state
// ══════════════════════════════════════════════════════════════════════════════

/** Redraws the lives row — filled hearts for lives remaining, dark hearts for lost lives */
function updateLivesHUD() {
    let s = '';
    for (let i = 0; i < TOTAL_LIVES; i++) {
        s += i < lives ? '❤️' : '🖤';
    }
    document.getElementById('hud-lives').textContent = s;
}

/** Updates the question progress counter e.g. "2/5" */
function updateProgressHUD() {
    const el = document.getElementById('hud-progress');
    if (el) el.textContent = `${questionsAnswered}/${TOTAL_QUESTIONS}`;
}

// ══════════════════════════════════════════════════════════════════════════════
// UTILITY HELPERS
// ══════════════════════════════════════════════════════════════════════════════

/** Disables all MCQ option buttons so only one answer can be chosen */
function disableAllOptions() {
    Array.from(qOptions.children).forEach(btn => { btn.disabled = true; });
}

/**
 * Shows a temporary message in the arena hint area then reverts to the
 * standard movement instruction after 2.5 seconds.
 */
function showArenaMessage(msg) {
    hint.style.display = 'block';
    hint.innerHTML     = msg;
    setTimeout(() => {
        hint.innerHTML = 'Press <kbd>←</kbd> <kbd>→</kbd> or tap to move. '
                       + 'Reach the <span class="hl">DOOR</span>!';
    }, 2500);
}

/**
 * Plays a sound effect safely — resets to the start so it plays even if
 * the same sound was already playing, and catches any browser play() errors.
 */
function playSfx(el) {
    if (!el) return;
    el.currentTime = 0;
    el.play().catch(() => {});
}