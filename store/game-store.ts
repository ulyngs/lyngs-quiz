import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Language } from '@/lib/translations';
import sampleGame from '@/data/sample-lyngs-game.json';
import newYeardyGame from '@/data/new-yeardy-2025.json';
import { saveImage, generateImageKey } from '@/lib/image-store';

export type GamePhase = 'intro' | 'play' | 'final-wager' | 'final-question' | 'final-scoring';

export type QuestionType = 'text' | 'image' | 'phrase' | 'sound' | 'lyrics';
export type RevealDirection = 'bottom-to-top' | 'top-to-bottom' | 'left-to-right' | 'right-to-left';

export interface Question {
  id: string;
  points: number;
  question: string;
  answer: string;
  isAnswered: boolean;
  dailyDouble?: boolean;
  questionType?: QuestionType;
  imageUrl?: string;
  soundUrl?: string;
  gradualReveal?: boolean;
  revealDirection?: RevealDirection;
  progressiveClues?: boolean;
  clues?: string[];
  phraseWordCount?: number;
  phraseWords?: string[];
  /** Custom intro shown before a phrase question starts; falls back to the default text */
  phraseIntro?: string;
  /** Song lyrics, one line per row, revealed line by line */
  lyrics?: string;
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

type BoardContent = Pick<GameConfig, 'categories' | 'currencySymbol' | 'finalCategory' | 'finalQuestion' | 'finalAnswer'>;

/** Fingerprint of the board content, used to detect unsaved changes. */
export function boardHash(s: BoardContent): string {
  return JSON.stringify({
    categories: s.categories,
    currencySymbol: s.currencySymbol,
    finalCategory: s.finalCategory,
    finalQuestion: s.finalQuestion,
    finalAnswer: s.finalAnswer,
  });
}

function questionHasContent(q: Question): boolean {
  return !!(
    q.question?.trim() || q.answer?.trim() || q.imageUrl || q.soundUrl ||
    q.clues?.some(c => c?.trim()) || q.phraseWords?.some(w => w?.trim()) || q.phraseIntro?.trim() || q.lyrics?.trim()
  );
}

/**
 * True when the current board would be lost by replacing it. A game that has
 * never been saved counts as unsaved as soon as anything has been typed into it.
 */
export function hasUnsavedChanges(s: BoardContent & { lastSavedHash: string }): boolean {
  if (s.lastSavedHash) return boardHash(s) !== s.lastSavedHash;
  return (
    s.categories.some(c => c.title?.trim() || c.questions.some(questionHasContent)) ||
    !!(s.finalCategory?.trim() || s.finalQuestion?.trim() || s.finalAnswer?.trim())
  );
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
  setFinalRoundData: (category: string, question: string, answer: string) => void;
  reorderQuestion: (categoryId: string, fromIndex: number, toIndex: number) => void;
  reorderCategory: (fromIndex: number, toIndex: number) => void;
  addCategory: () => void;
  removeCategory: (categoryId: string) => void;
  resetGame: () => void;
  createNewGame: () => void;

  // Storage Actions
  saveGame: (name: string) => void;
  loadGame: (config: GameConfig) => void;
  deleteGame: (name: string) => void;
  importGame: (config: GameConfig) => void;
}

const initialTeams: Team[] = [
  { id: 'team-1', name: 'Team 1', score: 0, wager: 0, finalAnswer: '' },
  { id: 'team-2', name: 'Team 2', score: 0, wager: 0, finalAnswer: '' },
  { id: 'team-3', name: 'Team 3', score: 0, wager: 0, finalAnswer: '' },
];

const MIN_CATEGORIES = 1;
const MAX_CATEGORIES = 8;
const DEFAULT_QUESTION_COUNT = 5;

function createBlankQuestions(count: number, categoryId: string): Question[] {
  return Array.from({ length: count }, (_, j) => ({
    id: `q-${categoryId}-${j}`,
    points: (j + 1) * 100,
    question: '',
    answer: '',
    isAnswered: false,
  }));
}

function createBlankCategory(questionCount = DEFAULT_QUESTION_COUNT): Category {
  const id = `cat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    id,
    title: '',
    questions: createBlankQuestions(questionCount, id),
  };
}

// Blank template for creating new games
const blankCategories: Category[] = Array.from({ length: 5 }, (_, i) => ({
  ...createBlankCategory(DEFAULT_QUESTION_COUNT),
  id: `cat-${i}`,
  questions: createBlankQuestions(DEFAULT_QUESTION_COUNT, `cat-${i}`),
}));

// Sample games available in the Load list (not auto-loaded)
const preloadedGames: GameConfig[] = [newYeardyGame, sampleGame].sort(
  (a, b) => (b.savedAt || 0) - (a.savedAt || 0)
);

const emptyCategories: Category[] = blankCategories.map((c) => ({
  ...c,
  questions: c.questions.map((q) => ({ ...q })),
}));

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      isEditMode: false,
      isScoreEditMode: false,
      currencySymbol: '$',
      phase: 'intro',
      categories: emptyCategories,
      teams: initialTeams,
      currentQuestion: null,
      finalCategory: '',
      finalQuestion: '',
      finalAnswer: '',
      savedGames: preloadedGames,
      lastSavedHash: '',
      gameTitle: '',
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

      reorderQuestion: (catId, fromIndex, toIndex) =>
        set((state) => ({
          categories: state.categories.map((c) => {
            if (c.id !== catId) return c;
            const pointSlots = c.questions.map((q) => q.points);
            const newQuestions = [...c.questions];
            const [moved] = newQuestions.splice(fromIndex, 1);
            newQuestions.splice(toIndex, 0, moved);
            return {
              ...c,
              questions: newQuestions.map((q, i) => ({ ...q, points: pointSlots[i] })),
            };
          }),
        })),

      reorderCategory: (fromIndex, toIndex) =>
        set((state) => {
          const newCategories = [...state.categories];
          const [moved] = newCategories.splice(fromIndex, 1);
          newCategories.splice(toIndex, 0, moved);
          return { categories: newCategories };
        }),

      addCategory: () =>
        set((state) => {
          if (state.categories.length >= MAX_CATEGORIES) return state;
          const questionCount = state.categories[0]?.questions.length || DEFAULT_QUESTION_COUNT;
          return { categories: [...state.categories, createBlankCategory(questionCount)] };
        }),

      removeCategory: (categoryId) =>
        set((state) => {
          if (state.categories.length <= MIN_CATEGORIES) return state;
          return {
            categories: state.categories.filter((c) => c.id !== categoryId),
            currentQuestion:
              state.currentQuestion?.categoryId === categoryId ? null : state.currentQuestion,
          };
        }),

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

      setFinalRoundData: (category, question, answer) =>
        set(() => ({ finalCategory: category, finalQuestion: question, finalAnswer: answer })),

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

      createNewGame: () =>
        set({
          gameTitle: 'New game',
          categories: blankCategories.map(c => ({
            ...c,
            questions: c.questions.map(q => ({ ...q }))
          })),
          currencySymbol: '$',
          finalCategory: '',
          finalQuestion: '',
          finalAnswer: '',
          phase: 'intro',
          teams: get().teams.map(t => ({ ...t, score: 0, wager: 0, finalAnswer: '' })),
          currentQuestion: null,
          lastSavedHash: '',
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
      name: 'lyngs-quiz-storage',
      storage: {
        getItem: (name) => {
          const str = localStorage.getItem(name);
          return str ? JSON.parse(str) : null;
        },
        setItem: (name, value) => {
          try {
            localStorage.setItem(name, JSON.stringify(value));
          } catch (e) {
            if (e instanceof DOMException && e.name === 'QuotaExceededError') {
              console.warn('localStorage quota exceeded — some data may not be saved. Consider removing old saved games or using external URLs for images.');
            } else {
              throw e;
            }
          }
        },
        removeItem: (name) => localStorage.removeItem(name),
      },
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<GameState> | undefined;

        // Ensure sample games are always present in savedGames
        const existingSavedGames = persisted?.savedGames || [];
        const mergedSavedGames = [...preloadedGames];

        // Add any user-saved games that aren't samples
        for (const game of existingSavedGames) {
          if (!preloadedGames.some(p => p.name === game.name)) {
            mergedSavedGames.push(game);
          }
        }

        // Sort by savedAt (most recent first)
        mergedSavedGames.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));

        // Keep whatever game was active (loaded or newly created), even if not yet saved
        const hasActiveGame = !!persisted?.gameTitle;

        if (hasActiveGame && persisted) {
          return {
            ...currentState,
            ...persisted,
            savedGames: mergedSavedGames,
          };
        }

        // First launch (or no active game): stay empty — don't auto-load a sample
        return {
          ...currentState,
          ...persisted,
          categories: emptyCategories,
          currencySymbol: '$',
          finalCategory: '',
          finalQuestion: '',
          finalAnswer: '',
          gameTitle: '',
          savedGames: mergedSavedGames,
          phase: 'intro' as GamePhase,
          teams: initialTeams,
          currentQuestion: null,
          lastSavedHash: '',
        };
      },
      onRehydrateStorage: () => {
        // After hydration, migrate any data: URLs to IndexedDB
        return (state) => {
          if (!state) return;
          let needsUpdate = false;

          const migrateCategories = async (categories: Category[]) => {
            const updated = [...categories];
            for (let ci = 0; ci < updated.length; ci++) {
              const cat = { ...updated[ci], questions: [...updated[ci].questions] };
              for (let qi = 0; qi < cat.questions.length; qi++) {
                const q = cat.questions[qi];
                if (q.imageUrl && q.imageUrl.startsWith('data:')) {
                  const key = generateImageKey();
                  await saveImage(key, q.imageUrl);
                  cat.questions[qi] = { ...cat.questions[qi], imageUrl: key };
                  needsUpdate = true;
                }
                if (q.soundUrl && q.soundUrl.startsWith('data:')) {
                  const key = generateImageKey();
                  await saveImage(key, q.soundUrl);
                  cat.questions[qi] = { ...cat.questions[qi], soundUrl: key };
                  needsUpdate = true;
                }
              }
              updated[ci] = cat;
            }
            return updated;
          };

          (async () => {
            // Migrate current categories
            const migratedCategories = await migrateCategories(state.categories);

            // Migrate saved games
            const migratedGames = [...state.savedGames];
            for (let i = 0; i < migratedGames.length; i++) {
              migratedGames[i] = {
                ...migratedGames[i],
                categories: await migrateCategories(migratedGames[i].categories),
              };
            }

            if (needsUpdate) {
              useGameStore.setState({
                categories: migratedCategories,
                savedGames: migratedGames,
              });
            }
          })();
        };
      },
    }
  )
);
