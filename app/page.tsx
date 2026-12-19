"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { GameBoard } from "@/components/game-board";
import { Scoreboard } from "@/components/scoreboard";
import { QuestionModal } from "@/components/question-modal";
import { EditPanel } from "@/components/edit-panel";
import { FinalRound } from "@/components/final-round";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useGameStore, hasUnsavedChanges } from "@/store/game-store";
import { Button } from "@/components/ui/button";
import { Trophy, Edit2, Settings2, RotateCcw, ArrowLeft, ChevronDown, Upload } from "lucide-react";
import { saveImage, generateImageKey } from "@/lib/image-store";
import type { GameConfig } from "@/store/game-store";
import { cn } from "@/lib/utils";
import { t } from "@/lib/translations";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Home() {
  const {
    isEditMode, setEditMode,
    isScoreEditMode, setScoreEditMode,
    phase, setPhase,
    resetGame, createNewGame,
    gameTitle,
    language, setLanguage,
    fontSize,
    currentQuestion,
    savedGames,
    loadGame,
    importGame,
  } = useGameStore();

  const hasActiveGame = !!gameTitle;
  const sortedSavedGames = [...savedGames].sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));

  // Prevent hydration errors with simple mounted check
  const [mounted, setMounted] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showGameMenu, setShowGameMenu] = useState(false);
  // Action waiting for the user to confirm discarding unsaved changes
  const [pendingDiscard, setPendingDiscard] = useState<{ action: () => void; message: string } | null>(null);
  const confirmDiscard = (action: () => void, message: string) => {
    if (hasUnsavedChanges(useGameStore.getState())) {
      setPendingDiscard({ action, message });
    } else {
      action();
    }
  };
  const gameMenuRef = useRef<HTMLDivElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState('');

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError('');
    const reader = new FileReader();
    reader.onload = async (event) => {
      let config: GameConfig;
      try {
        config = JSON.parse(event.target?.result as string);
      } catch {
        setImportError(t(language, 'importFailed'));
        return;
      }
      if (!config || !Array.isArray(config.categories)) {
        setImportError(t(language, 'importFailed'));
        return;
      }
      confirmDiscard(async () => {
        // Move embedded images/sounds into IndexedDB, as the editor's import does
        for (const cat of config.categories) {
          for (const q of cat.questions) {
            if (q.imageUrl?.startsWith('data:')) {
              const key = generateImageKey();
              await saveImage(key, q.imageUrl);
              q.imageUrl = key;
            }
            if (q.soundUrl?.startsWith('data:')) {
              const key = generateImageKey();
              await saveImage(key, q.soundUrl);
              q.soundUrl = key;
            }
          }
        }
        if (!config.name) config.name = file.name.replace(/\.json$/i, '');
        loadGame(config);
        importGame(config);
        setEditMode(false);
      }, t(language, 'unsavedChangesWarning'));
    };
    reader.readAsText(file);
  };
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const closeGameMenu = (event: PointerEvent) => {
      if (!gameMenuRef.current?.contains(event.target as Node)) {
        setShowGameMenu(false);
      }
    };
    document.addEventListener('pointerdown', closeGameMenu);
    return () => document.removeEventListener('pointerdown', closeGameMenu);
  }, []);

  // Track if the phase change was triggered by browser navigation (to avoid pushing duplicate states)
  const isNavigatingRef = useRef(false);
  const lastPushedPhaseRef = useRef<string | null>(null);

  // Handle browser back/forward button navigation
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (event.state?.phase) {
        isNavigatingRef.current = true;
        setPhase(event.state.phase);
        // Reset the flag after a short delay to allow the state to update
        setTimeout(() => {
          isNavigatingRef.current = false;
        }, 100);
      }
    };

    window.addEventListener('popstate', handlePopState);

    // Set initial state if not already set
    if (!window.history.state?.phase) {
      window.history.replaceState({ phase }, '', window.location.href);
      lastPushedPhaseRef.current = phase;
    }

    return () => window.removeEventListener('popstate', handlePopState);
  }, [setPhase, phase]);

  // Push history state when phase changes (but not when navigating via back/forward)
  useEffect(() => {
    if (!mounted) return;

    // Don't push state if this change was triggered by browser navigation
    if (isNavigatingRef.current) return;

    // Don't push duplicate states
    if (lastPushedPhaseRef.current === phase) return;

    // Push new state for phase changes
    window.history.pushState({ phase }, '', window.location.href);
    lastPushedPhaseRef.current = phase;
  }, [phase, mounted]);

  // Apply font size globally
  useEffect(() => {
    const fontSizes = {
      small: '0.875rem',    // 14px
      medium: '1rem',       // 16px
      large: '1.125rem',    // 18px
      extraLarge: '1.25rem' // 20px
    };
    document.documentElement.style.setProperty('--app-font-size', fontSizes[fontSize]);
    document.documentElement.style.fontSize = fontSizes[fontSize];
  }, [fontSize]);

  if (!mounted) return <div className="min-h-screen bg-background text-foreground flex items-center justify-center">{t(language, 'loading')}</div>;

  return (
    <main className={cn(
      "min-h-screen flex flex-col transition-colors duration-500 overflow-hidden relative",
      "bg-background"
    )}>
      {/* Main Game Area */}
      <div className={cn("flex-1 overflow-y-auto", phase === 'intro' ? "flex flex-col pb-44" : "pb-32")}>
        {phase === 'intro' ? (
          <div className="flex flex-col items-center justify-center flex-1 gap-8 px-4">
            <div className="text-center space-y-3">
              <h2 className="text-5xl md:text-7xl font-display text-primary font-bold tracking-tight drop-shadow-md">
                {t(language, 'welcomeTo')} {hasActiveGame ? gameTitle : t(language, 'appName')}
              </h2>
            </div>

            <div className="flex flex-col items-center gap-4 w-full max-w-2xl">
              {hasActiveGame && (
                <Button
                  size="lg"
                  className="h-16 w-full mb-2 px-12 text-3xl font-bold bg-primary text-primary-foreground hover:scale-[1.02] transition-transform hover:bg-primary/90 rounded-xl font-display tracking-wider border border-primary/20"
                  onClick={() => setPhase('play')}
                >
                  {t(language, 'startGame')}
                </Button>
              )}

              <div className="grid grid-cols-2 items-start gap-4 w-full">
                <Button
                  size="lg"
                  className="h-16 w-full min-w-0 px-10 text-2xl bg-secondary text-secondary-foreground hover:scale-105 transition-transform hover:bg-secondary/80 rounded-xl font-display tracking-wider border border-border"
                  onClick={() => confirmDiscard(() => { createNewGame(); setEditMode(true); }, t(language, 'unsavedChangesNewGameWarning'))}
                >
                  {t(language, 'createGame')}
                </Button>

                <div ref={gameMenuRef} className="relative w-full min-w-0">
                  <button
                    type="button"
                    id="load-game"
                    aria-label={t(language, 'loadGame')}
                    aria-haspopup="listbox"
                    aria-expanded={showGameMenu}
                    className={cn(
                      "relative h-16 w-full px-10 text-2xl",
                      "bg-secondary text-secondary-foreground hover:scale-105 transition-transform hover:bg-secondary/80",
                      "rounded-xl font-display tracking-wider border border-border",
                      "focus:outline-none focus:ring-2 focus:ring-primary/40"
                    )}
                    onClick={() => setShowGameMenu((open) => !open)}
                  >
                    {t(language, 'loadGame')}
                    <ChevronDown className={cn(
                      "absolute right-5 top-1/2 size-5 -translate-y-1/2 transition-transform",
                      showGameMenu && "rotate-180"
                    )} />
                  </button>

                  {showGameMenu && (
                    <div
                      role="listbox"
                      aria-label={t(language, 'loadGame')}
                      className="absolute left-0 right-0 top-full z-50 mt-2 max-h-72 overflow-y-auto rounded-xl border border-border bg-card p-2 shadow-2xl"
                    >
                      {sortedSavedGames.map((game) => (
                        <button
                          key={game.name}
                          type="button"
                          role="option"
                          aria-selected={game.name === gameTitle}
                          className={cn(
                            "w-full rounded-lg px-4 py-3 text-left font-display text-lg transition-colors",
                            game.name === gameTitle
                              ? "bg-primary text-primary-foreground"
                              : "text-card-foreground hover:bg-muted"
                          )}
                          onClick={() => {
                            setShowGameMenu(false);
                            if (game.name === gameTitle) {
                              loadGame(game);
                              setEditMode(false);
                              return;
                            }
                            confirmDiscard(() => {
                              loadGame(game);
                              setEditMode(false);
                            }, t(language, 'unsavedChangesWarning'));
                          }}
                        >
                          {game.name}
                        </button>
                      ))}
                      {sortedSavedGames.length > 0 && <div className="my-2 border-t border-border" />}
                      <button
                        type="button"
                        className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left font-display text-lg text-primary transition-colors hover:bg-muted"
                        onClick={() => {
                          setShowGameMenu(false);
                          importInputRef.current?.click();
                        }}
                      >
                        <Upload className="size-5" />
                        {t(language, 'importFromFile')}
                      </button>
                    </div>
                  )}
                  <input
                    ref={importInputRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={handleImportFile}
                  />
                  {importError && (
                    <p className="absolute left-0 right-0 top-full mt-2 text-center text-destructive">{importError}</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : phase === 'play' ? (
          <GameBoard />
        ) : (
          <FinalRound />
        )}
      </div>

      {/* Components */}
      <QuestionModal />
      <Scoreboard />
      <EditPanel />

      {/* Settings Panel (Top Right) */}
      {isScoreEditMode && (
        <div className="fixed top-4 right-4 z-50 bg-card border border-border rounded-lg shadow-xl p-4 w-72 animate-in fade-in slide-in-from-top-2 duration-200">
          <h3 className="font-bold text-lg mb-4 text-primary">{t(language, 'settings')}</h3>
          <div className="space-y-4">
            <div className="grid w-full items-center gap-1.5">
              <Label className="text-sm">{t(language, 'language')}</Label>
              <div className="flex gap-2">
                <button
                  onClick={() => setLanguage('en')}
                  className={cn(
                    "flex-1 px-3 py-2 text-sm rounded-md border transition-colors",
                    language === 'en'
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background border-border hover:bg-muted hover:text-foreground"
                  )}
                >
                  🇬🇧 {t(language, 'english')}
                </button>
                <button
                  onClick={() => setLanguage('da')}
                  className={cn(
                    "flex-1 px-3 py-2 text-sm rounded-md border transition-colors",
                    language === 'da'
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background border-border hover:bg-muted hover:text-foreground"
                  )}
                >
                  🇩🇰 {t(language, 'danish')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Right Button - Go to Final (during gameplay) */}
      {phase === 'play' && !currentQuestion && (
        <div className="fixed bottom-16 right-4 z-[60]">
          <Button
            variant="outline"
            className="h-16 border-primary text-primary hover:bg-primary hover:text-primary-foreground bg-black/60 backdrop-blur-sm flex flex-col items-center gap-1"
            onClick={() => setPhase('final-wager')}
          >
            <Trophy className="h-4 w-4" />
            <span>Final Round</span>
          </Button>
        </div>
      )}
      {phase !== 'intro' && phase !== 'play' && !currentQuestion && (
        <div className="fixed bottom-16 right-4 z-[60]">
          <Button
            variant="outline"
            className="h-16 border-primary text-primary hover:bg-primary hover:text-primary-foreground bg-black/60 backdrop-blur-sm flex flex-col items-center gap-1"
            onClick={() => setPhase('play')}
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="text-lg">{t(language, 'board')}</span>
          </Button>
        </div>
      )}

      {/* Toggle Buttons (Bottom Right) */}
      {!currentQuestion && (
        <div className="fixed bottom-4 right-4 z-[60] flex items-center gap-1 bg-black/60 p-1 rounded-lg border border-white/10 backdrop-blur-sm">
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "h-8 w-8 rounded-md transition-colors",
              isScoreEditMode
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "text-foreground hover:bg-primary hover:text-primary-foreground"
            )}
            onClick={() => {
              const next = !isScoreEditMode;
              setScoreEditMode(next);
              if (next) setEditMode(false);
            }}
            title="Toggle Score Editing"
          >
            <Settings2 className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "h-8 w-8 rounded-md transition-colors",
              isEditMode
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "text-foreground hover:bg-primary hover:text-primary-foreground"
            )}
            onClick={() => {
              const next = !isEditMode;
              setEditMode(next);
              if (next) setScoreEditMode(false);
            }}
            title={isEditMode ? "Close Editor" : "Open Editor"}
          >
            <Edit2 className="w-4 h-4" />
          </Button>
          {phase !== 'intro' && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-md transition-colors text-foreground bg-transparent hover:bg-primary hover:text-primary-foreground"
              onClick={() => setShowResetConfirm(true)}
              title={t(language, 'resetAll')}
            >
              <RotateCcw className="w-4 h-4" />
            </Button>
          )}
        </div>
      )}

      <ConfirmDialog
        open={pendingDiscard !== null}
        onOpenChange={(open) => { if (!open) setPendingDiscard(null); }}
        title={t(language, 'unsavedChangesTitle')}
        description={pendingDiscard?.message ?? ''}
        confirmLabel={t(language, 'discardChanges')}
        cancelLabel={t(language, 'cancel')}
        destructive
        onConfirm={() => {
          const action = pendingDiscard?.action;
          setPendingDiscard(null);
          action?.();
        }}
      />

      <ConfirmDialog
        open={showResetConfirm}
        onOpenChange={setShowResetConfirm}
        title={t(language, 'resetAll')}
        description={t(language, 'resetGameWarning')}
        confirmLabel={t(language, 'resetAll')}
        cancelLabel={t(language, 'cancel')}
        destructive
        onConfirm={() => {
          resetGame();
          setPhase('intro');
        }}
      />

      {/* Reset Button (Hidden usually, purely for debug or host) -> Maybe adding it near switch */}
      <div className="fixed top-4 left-4 opacity-0 hover:opacity-100 transition-opacity">
        <Button variant="ghost" size="sm" onClick={resetGame} className="text-red-500 text-xs">{t(language, 'resetAll')}</Button>
      </div>

    </main>
  );
}
