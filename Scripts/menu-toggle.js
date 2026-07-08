/**
 * menu-toggle.js — Sidebar slide menu controller
 *
 * Handles opening and closing the side-panel that shows the level list.
 * There are TWO hamburger icons that both control the same panel:
 *   - one on the main nav bar (outside the panel)
 *   - one inside the panel itself (so the player can close it from inside)
 *
 * A dark overlay behind the panel closes it when clicked — same pattern
 * as a typical mobile drawer menu.
 */

document.addEventListener('DOMContentLoaded', () => {
    const sidebar = document.getElementById('levels-head');   // the sliding panel
    const overlay = document.getElementById('back-overlay');  // dark backdrop

    // If these elements are not on this page, stop here (other pages reuse this script)
    if (!sidebar || !overlay) return;

    // Hook up BOTH hamburger buttons to the same open/close toggle
    ['menu-toggle', 'menu-toggle-inner'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) {
            btn.addEventListener('click', () => {
                sidebar.classList.toggle('active');   // slides panel in/out
                overlay.classList.toggle('active');   // shows/hides the backdrop
            });
        }
    });

    // Clicking the dark backdrop closes the panel
    overlay.addEventListener('click', () => {
        sidebar.classList.remove('active');
        overlay.classList.remove('active');
    });
});
