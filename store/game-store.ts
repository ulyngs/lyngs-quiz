import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Language } from '@/lib/translations';
import sampleGame from '@/data/sample-oxfordy-game.json';

export type GamePhase = 'intro' | 'play' | 'final-wager' | 'final-question' | 'final-scoring';

export type QuestionType = 'text' | 'image';

export interface Question {
  id: string;
  points: number;
  question: string;
  answer: string;
  isAnswered: boolean;
  dailyDouble?: boolean;
  questionType?: QuestionType;
  imageUrl?: string;
}

export interface Category {
  id: string;
  title: string;
  questions: Question[];
}

export interface Team {
  id: string;
  name: string;
  score: number;
  wager: number;
  finalAnswer: string;
}

export interface GameConfig {
  name: string;
  categories: Category[];
  currencySymbol: string;
  finalCategory: string;
  finalQuestion: string;
  finalAnswer: string;
  savedAt?: number;
}

interface GameState {
  isEditMode: boolean;
  isScoreEditMode: boolean;
  currencySymbol: string;
  phase: GamePhase;
  categories: Category[];
  teams: Team[];
  currentQuestion: { categoryId: string; questionId: string } | null;
  finalCategory: string;
  finalQuestion: string;
  finalAnswer: string;
  savedGames: GameConfig[];
  lastSavedHash: string;
  gameTitle: string;
  language: Language;
  fontSize: 'small' | 'medium' | 'large' | 'extraLarge';

  // Actions
  setEditMode: (isEdit: boolean) => void;
  setScoreEditMode: (isEdit: boolean) => void;
  setCurrencySymbol: (symbol: string) => void;
  setGameTitle: (title: string) => void;
  setLanguage: (language: Language) => void;
  setFontSize: (size: 'small' | 'medium' | 'large' | 'extraLarge') => void;
  setPhase: (phase: GamePhase) => void;
  updateCategoryTitle: (categoryId: string, title: string) => void;
  updateQuestion: (categoryId: string, questionId: string, data: Partial<Question>) => void;
  setQuestionAnswered: (categoryId: string, questionId: string) => void;
  restoreQuestion: (categoryId: string, questionId: string) => void;
  setCurrentQuestion: (question: { categoryId: string; questionId: string } | null) => void;
  updateTeamScore: (teamId: string, delta: number) => void;
  updateTeamName: (teamId: string, name: string) => void;
  updateTeamWager: (teamId: string, wager: number) => void;
  updateTeamFinalAnswer: (teamId: string, answer: string) => void;
  setFinalJeopardyData: (category: string, question: string, answer: string) => void;
  resetGame: () => void;

  // Storage Actions
  saveGame: (name: string) => void;
  loadGame: (config: GameConfig) => void;
  deleteGame: (name: string) => void;
  importGame: (config: GameConfig) => void;
}

const initialCategories: Category[] = Array.from({ length: 5 }, (_, i) => ({
  id: `cat-${i}`,
  title: `Category ${i + 1}`,
  questions: [100, 200, 300, 400, 500].map((points, j) => ({
    id: `q-${i}-${j}`,
    points,
    question: `Question for ${points}`,
    answer: `Answer for ${points}`,
    isAnswered: false,
  })),
}));

const initialTeams: Team[] = [
  { id: 'team-1', name: 'Team 1', score: 0, wager: 0, finalAnswer: '' },
  { id: 'team-2', name: 'Team 2', score: 0, wager: 0, finalAnswer: '' },
  { id: 'team-3', name: 'Team 3', score: 0, wager: 0, finalAnswer: '' },
];

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      isEditMode: false,
      isScoreEditMode: false,
      currencySymbol: '$',
      phase: 'intro',
      categories: initialCategories,
      teams: initialTeams,
      currentQuestion: null,
      finalCategory: 'Final Jeopardy',
      finalQuestion: 'The final question text.',
      finalAnswer: 'The final answer.',
      savedGames: [sampleGame],
      lastSavedHash: '',
      gameTitle: 'Oxfordy',
      language: 'en',
      fontSize: 'medium',

      setEditMode: (isEdit) => set({ isEditMode: isEdit }),
      setScoreEditMode: (isEdit) => set({ isScoreEditMode: isEdit }),
      setCurrencySymbol: (symbol) => set({ currencySymbol: symbol }),
      setGameTitle: (title) => set({ gameTitle: title }),
      setLanguage: (language) => set({ language }),
      setFontSize: (size) => set({ fontSize: size }),
      setPhase: (phase) => set({ phase }),

      updateCategoryTitle: (id, title) =>
        set((state) => ({
          categories: state.categories.map((c) =>
            c.id === id ? { ...c, title } : c
          ),
        })),

      updateQuestion: (catId, qId, data) =>
        set((state) => ({
          categories: state.categories.map((c) =>
            c.id === catId
              ? {
                ...c,
                questions: c.questions.map((q) =>
                  q.id === qId ? { ...q, ...data } : q
                ),
              }
              : c
          ),
        })),

      setQuestionAnswered: (catId, qId) =>
        set((state) => ({
          categories: state.categories.map((c) =>
            c.id === catId
              ? {
                ...c,
                questions: c.questions.map((q) =>
                  q.id === qId ? { ...q, isAnswered: true } : q
                ),
              }
              : c
          ),
        })),

      restoreQuestion: (catId, qId) =>
        set((state) => ({
          categories: state.categories.map((c) =>
            c.id === catId
              ? {
                ...c,
                questions: c.questions.map((q) =>
                  q.id === qId ? { ...q, isAnswered: false } : q
                ),
              }
              : c
          ),
        })),

      setCurrentQuestion: (currentQuestion) => set({ currentQuestion }),

      updateTeamScore: (teamId, delta) =>
        set((state) => ({
          teams: state.teams.map((t) =>
            t.id === teamId ? { ...t, score: t.score + delta } : t
          ),
        })),

      updateTeamName: (teamId, name) =>
        set((state) => ({
          teams: state.teams.map((t) =>
            t.id === teamId ? { ...t, name } : t
          ),
        })),

      updateTeamWager: (teamId, wager) =>
        set((state) => ({
          teams: state.teams.map((t) =>
            t.id === teamId ? { ...t, wager } : t
          ),
        })),

      updateTeamFinalAnswer: (teamId, answer) =>
        set((state) => ({
          teams: state.teams.map((t) =>
            t.id === teamId ? { ...t, finalAnswer: answer } : t
          ),
        })),

      setFinalJeopardyData: (category, question, answer) =>
        set({ finalCategory: category, finalQuestion: question, finalAnswer: answer }),

      resetGame: () =>
        set({
          phase: 'intro',
          categories: get().categories.map(c => ({
            ...c,
            questions: c.questions.map(q => ({ ...q, isAnswered: false }))
          })),
          teams: get().teams.map(t => ({ ...t, score: 0, wager: 0, finalAnswer: '' })),
          currentQuestion: null,
        }),

      saveGame: (name) => {
        const state = get();
        const newGame: GameConfig = {
          name,
          categories: state.categories,
          currencySymbol: state.currencySymbol,
          finalCategory: state.finalCategory,
          finalQuestion: state.finalQuestion,
          finalAnswer: state.finalAnswer,
          savedAt: Date.now(),
        };
        const newHash = JSON.stringify({
          categories: state.categories,
          currencySymbol: state.currencySymbol,
          finalCategory: state.finalCategory,
          finalQuestion: state.finalQuestion,
          finalAnswer: state.finalAnswer,
        });
        set((state) => ({
          savedGames: [...state.savedGames.filter(g => g.name !== name), newGame],
          lastSavedHash: newHash
        }));
      },

      loadGame: (config) => {
        set({
          categories: config.categories,
          currencySymbol: config.currencySymbol,
          finalCategory: config.finalCategory,
          finalQuestion: config.finalQuestion,
          finalAnswer: config.finalAnswer,
          gameTitle: config.name,
          phase: 'intro',
          teams: get().teams.map(t => ({ ...t, score: 0, wager: 0, finalAnswer: '' })),
          currentQuestion: null,
          lastSavedHash: JSON.stringify({
            categories: config.categories,
            currencySymbol: config.currencySymbol,
            finalCategory: config.finalCategory,
            finalQuestion: config.finalQuestion,
            finalAnswer: config.finalAnswer,
          })
        });
      },

      deleteGame: (name) => {
        set((state) => ({
          savedGames: state.savedGames.filter(g => g.name !== name)
        }));
      },

      importGame: (config) => {
        // Basic validation could be added here
        set((state) => ({
          savedGames: [
            ...state.savedGames.filter(g => g.name !== config.name),
            { ...config, savedAt: config.savedAt || Date.now() }
          ]
        }));
      }
    }),
    {
      name: 'jeopardy-storage',
    }
  )
);
