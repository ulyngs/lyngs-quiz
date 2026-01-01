# Oxfordy Quiz 🎓

A sophisticated, academic-style quiz board application built with Next.js. Perfect for classrooms, team building, or game nights where you want a refined, "University Challenge" atmosphere.

## Features

- **🎓 Academic Theme**: A prestigious Oxford Blue and Gold aesthetic with serif typography (`Libre Baskerville`).
- **✏️ Fully Editable**: Click on any text (categories, questions, answers, scores) to edit it instantly.
- **📸 Image Support**: Easily toggle questions between text and image modes.
- **🏆 Scoreboard**: Track scores for up to 3 teams with a clean, readable display.
- **💾 Save & Load**:
  - Auto-saves your progress locally.
  - Export games to JSON to share or backup.
  - Import existing games to play instantly.
- **🏁 Final Round**: A dedicated "Final Wager" round to decide the winner.
- **📱 Responsive**: Works beautifully on large screens and projectors.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to start the quiz.

## How to Play

1.  **Create a Game**: Click "Create New Game" to start fresh or use the Edit Panel to customize categories.
2.  **Edit Content**:
    *   Click the **Edit Icon** (pencil) in the bottom right to open the side panel.
    *   Customize category titles, questions, answers, and point values.
    *   Set the "Final Round" question and answer.
3.  **Play**:
    *   Teams choose a category and point value.
    *   Click the card to reveal the question.
    *   Click "Reveal Answer" to show the correct response.
    *   Award points to the correct team (or deduct for incorrect answers).
    *   When all questions are done, proceed to the **Final Round**.

## Customization

- **Language**: Toggle between English (🇬🇧) and Danish (🇩🇰) in the settings.
- **Currency**: Customize the currency symbol (e.g., $, £, €, points).

## Tech Stack

- **Framework**: [Next.js](https://nextjs.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Fonts**: [Geist](https://vercel.com/font) & [Libre Baskerville](https://fonts.google.com/specimen/Libre+Baskerville)

## License

This project is open source and available for personal and educational use. Based on the classic grid-based quiz show format.
