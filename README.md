# Oxfordy Quiz 🎓

A sophisticated, academic-style quiz board application built with Next.js. Perfect for classrooms, team building, or game nights where you want a refined, "University Challenge" atmosphere. Fully bilingual in English and Danish.

## Features

- **🎓 Academic Theme**: A prestigious Oxford Blue and Gold aesthetic with serif typography (`Libre Baskerville`).
- **✏️ Fully Editable**: Customise categories, questions, answers, and team names through the built-in editor panel.
- **📸 Multiple Question Types**:
  - **Text**: Classic text-based questions and answers.
  - **Image**: Questions with image reveals, including a gradual slider reveal mode.
  - **Progressive Clues**: Questions with 5 clues revealed one at a time — fewer clues means more points.
  - **Phrase**: Hidden words behind numbered boxes for a song-guessing game.
- **🏆 Scoreboard**: Track scores for up to 3 teams with editable team names (click to rename, Tab to cycle between teams).
- **💾 Save & Load**:
  - Auto-saves your progress locally.
  - Export games to JSON to share or backup.
  - Import existing games to play instantly.
- **🏁 Final Round**: A dedicated "Final Wager" round where teams bet their points on a final question.
- **🌐 Bilingual**: Full English and Danish language support, switchable in settings.
- **💰 Custom Currency**: Configurable currency symbol (e.g., $, £, €, or any text).
- **📱 PWA**: Installable as a Progressive Web App with offline support.
- **🖥️ Optimised for Projectors**: Designed for landscape displays and large screens.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to start the quiz.

## How to Play

1.  **Set Up**: Click "Create Game" on the welcome screen, or load a saved game from the editor.
2.  **Edit Content**:
    *   Click the **pencil icon** (✏️) in the bottom-right corner to open the editor panel.
    *   Customise category titles, questions, answers, and point values.
    *   Choose question types: text, image, progressive clues, or phrase.
    *   Set the Final Round category, question, and answer.
3.  **Play**:
    *   Teams choose a category and point value from the board.
    *   Click a tile to reveal the question.
    *   Click "Show Answer" to reveal the correct response.
    *   Award or deduct points using the team score buttons.
4.  **Final Round**:
    *   The final category is revealed and teams write their wagers on paper.
    *   The final question is shown and teams write their answers.
    *   Enter each team's wager, then mark correct or incorrect to update scores.
    *   Reveal the winner with a celebration animation.

## Tech Stack

- **Framework**: [Next.js](https://nextjs.org/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **UI Components**: [Radix UI](https://www.radix-ui.com/) + [shadcn/ui](https://ui.shadcn.com/)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Fonts**: [Geist](https://vercel.com/font) & [Libre Baskerville](https://fonts.google.com/specimen/Libre+Baskerville)

## License

[![License: CC BY-NC 4.0](https://img.shields.io/badge/License-CC%20BY--NC%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc/4.0/)

This work is licensed under a [Creative Commons Attribution-NonCommercial 4.0 International License](https://creativecommons.org/licenses/by-nc/4.0/).
