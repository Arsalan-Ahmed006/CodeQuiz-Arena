# 🎮 The Dark Quiz

A timed, multi-language coding quiz that turns debugging into a sport. Test yourself across **JavaScript, Python, C++, Java, C#, and HTML/CSS** — with a ticking clock, multiple question formats, and zero mercy for tab-switchers.

![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)
![Vanilla JS](https://img.shields.io/badge/built%20with-Vanilla%20JS-yellow.svg)
![No Dependencies](https://img.shields.io/badge/dependencies-none-brightgreen.svg)
![Offline First](https://img.shields.io/badge/works-offline-success.svg)

![Gameplay Preview](readme-content/Gif/game-gif.gif)

---

## 📑 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [How It Works — A Player's Journey](#-how-it-works--a-players-journey)
- [Question Types](#-question-types)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Known Limitations](#-known-limitations)
- [Contributing](#-contributing)
- [Support](#-support)
- [License](#-license)

---

## 🧩 Overview

The Dark Quiz is a browser-based coding trivia game built to sharpen real coding instincts — not just memorized trivia. Instead of plain multiple-choice questions, it throws real (broken) code at you and asks you to spot the bug, complete the missing piece, or reason through a scenario, all against the clock.

No sign-ups, no backend, no AI grading — just you, the code, and a timer.

---

## ✨ Features

- 🌐 **Multiple languages** — JavaScript, Python, C++, Java, C#, and HTML/CSS
- 🎯 **Four question formats** — MCQ, Find the Error, Complete the Code, and Scenario-based
- ⏱️ **Timed rounds** — every question is a race against the clock
- 📊 **Difficulty levels** — pick your challenge before you start
- 🛡️ **Session integrity checks** — tab-switching or dev-tools tampering ends your run
- 🏆 **Level clear celebration** — a proper payoff when you finish
- 🎨 **Clean dark-mode UI** — built for long play sessions

---

## 🕹️ How It Works — A Player's Journey

### 1. The Disclaimer
Before anything starts, a quick heads-up screen sets the ground rules — no cheating, no tab-switching, play fair.

![Disclaimer](readme-content/screenshots/disclaimer%20box.png)

### 2. Welcome to the Arena
The landing page — your gateway into the game.

![Main Page](readme-content/screenshots/Main-Page.png)

### 3. Choose Your Language
Pick your battleground: JavaScript, Python, C++, Java, C#, or HTML/CSS.

![Language Select](readme-content/screenshots/language-select.png)

### 4. Pick Your Level
Select a difficulty level that matches your confidence — or your courage.

![Levels](readme-content/screenshots/levels.png)

### 5. Enter the Game Arena
The timer starts ticking. This is where the pressure begins.

![Game Arena](readme-content/screenshots/Game-Arena.png)

### 6. Face the Question Board
Questions arrive in different flavors — multiple choice, broken code to debug, code to complete, or a scenario to reason through.

![Question Board](readme-content/screenshots/Question-Board.png)

### 7. Nail It
Get it right, and the game lets you know immediately.

![Correct Answer](readme-content/screenshots/Correct-answer.png)

### 8. Get It Wrong
Miss it, and instead of just a red "X," you get a model answer — turning every mistake into a mini lesson.

![Incorrect Answer](readme-content/screenshots/Incorrect-Anser.png)

### 9. Beat the Clock — or Don't
Run out of time, and it's game over.

![Time Up](readme-content/screenshots/Time-up.png)

### 10. Play Fair
Try to cheat — switch tabs, open dev tools — and the session terminates on the spot.

![Session Terminated](readme-content/screenshots/Session-terminated.png)

### 11. Clear the Level
Survive the gauntlet, answer everything, and the game rewards you with a proper level-cleared celebration.

![Level Cleared](readme-content/screenshots/level-cleared.png)

---

## 🧠 Question Types

| Type | What it tests | Example |
|---|---|---|
| **MCQ** | Concept recall | "Which keyword declares a block-scoped variable?" |
| **Complete the Code** | Syntax fluency | `const double = x ___ x * 2;` |
| **Find the Error** | Debugging instinct | Spot the bug in a broken snippet |
| **Scenario** | Applied problem-solving | Write/reason through a small piece of logic |

Answers are graded locally using keyword and pattern matching (no external AI model), so grading is instant and works fully offline.

---

## 🛠️ Tech Stack

- **HTML5** — structure
- **CSS3** — styling and animations
- **Vanilla JavaScript** — game logic, timers, and local answer-checking engine

No frameworks, no build step — just open and play.

---

## 📂 Project Structure

```
dark-quiz/
├── Scripts/              # Core game logic (game.js)
├── data/                 # Question bank (questions.json)
├── Styles/                # CSS styling
├── images/                # In-game assets
├── audios/
│   └── Background-Music/  # Game audio
├── pages/                 # HTML pages/screens
└── readme-content/
    ├── screenshots/        # README screenshots
    └── Gif/                 # Gameplay GIF
```

---

## 🚀 Getting Started

1. **Clone the repository**
   ```bash
   git clone https://github.com/<your-username>/dark-quiz.git
   cd dark-quiz
   ```

2. **Run it**
   - Simplest: open `index.html` directly in your browser, or
   - Recommended: serve it locally to avoid any browser file-access restrictions
     ```bash
     npx serve .
     ```

3. **Play**
   - Choose a language → pick a level → answer questions before the timer runs out.

---

## ⚠️ Known Limitations

- Answer grading is pattern/keyword-based, not AI-evaluated — so grading is instant and fully offline, but occasionally lenient or strict on edge-case phrasing.
- No persistent backend — progress and scores are session-based only.

---

## 🤝 Contributing

Contributions are welcome! Here's the quickest path in:

1. Fork the repo
2. Create a branch (`git checkout -b feature/new-questions`)
3. Make your changes — new questions, a new language pack, a UI tweak, whatever
4. Open a pull request with a short description of what changed and why

Adding questions? Keep the format consistent with `data/questions.json` — each entry needs a `type` (`mcq`, `complete`, `error`, or `scenario`), a `question`, and an `answer`.

---

## ⭐ Support

If this project helped you practice or was fun to play, consider giving it a star — it genuinely helps visibility.

---

## 📄 License

Licensed under the **Apache License, Version 2.0**. See [LICENSE](LICENSE) for the full text.

In short: you're free to use, modify, and distribute this project (including commercially), as long as you preserve the license and copyright notice and clearly state any changes you make to the code.
