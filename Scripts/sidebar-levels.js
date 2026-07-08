/**
 * sidebar-levels.js — Populates the level list inside the home-page sidebar
 *
 * Runs only on index.html. It reads the player's current progress and builds
 * 10 clickable level entries inside the sidebar panel.
 *
 * Unlocked levels are clickable and take the player to the level-select page.
 * Locked levels are shown at reduced opacity with a lock icon and cannot be clicked.
 */

import { getProgress } from './levels.js';

const container = document.getElementById('sidebar-levels');

// Only run if the sidebar exists on this page
if (container) {
    const progress = getProgress(); // number of levels cleared so far

    for (let i = 1; i <= 10; i++) {
        const div = document.createElement('div');
        div.className = 'steps';

        // A level is accessible if the player has cleared the one before it.
        // Level 1 is always accessible (progress 0 → 0 + 1 = 1, so i=1 passes).
        if (i <= progress + 1) {
            // Unlocked — show as a normal clickable link
            div.textContent = `LEVEL ${i}`;
            div.addEventListener('click', () => {
                location.href = 'pages/level-select.html';
            });
        } else {
            // Locked — show a padlock and disable interaction
            div.innerHTML = `🔒 LEVEL ${i}`;
            div.style.opacity = '0.4';
            div.style.cursor  = 'not-allowed';
        }

        container.appendChild(div);
    }
}
