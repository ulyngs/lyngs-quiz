"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { GameBoard } from "@/components/game-board";
import { Scoreboard } from "@/components/scoreboard";
import { QuestionModal } from "@/components/question-modal";
import { EditPanel } from "@/components/edit-panel";
import { FinalRound } from "@/components/final-round";
import { useGameStore } from "@/store/game-store";
import { Button } from "@/components/ui/button";
import { Trophy, Edit2, Settings2, RotateCcw, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { t } from "@/lib/translations";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Home() {
  const {
    isEditMode, setEditMode,
    isScoreEditMode, setScoreEditMode,
    phase, setPhase,
    categories, resetGame, createNewGame,
    gameTitle,
    language, setLanguage,
    fontSize,
    currencySymbol, setCurrencySymbol,
    currentQuestion
  } = useGameStore();

  // Prevent hydration errors with simple mounted check
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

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
      <div className="flex-1 overflow-y-auto pb-32">
        {phase === 'intro' ? (
          <div className="flex flex-col items-center justify-center h-[60vh] gap-8">
            <h2 className="text-5xl md:text-7xl font-display text-primary font-bold text-center tracking-tight drop-shadow-md">{t(language, 'welcomeTo')} {gameTitle}</h2>
            <div className="flex gap-4">
              <Button size="lg" className="text-2xl px-12 py-8 bg-primary text-primary-foreground hover:scale-105 transition-transform hover:bg-primary/90 rounded-xl font-display tracking-wider border border-primary/20" onClick={() => setPhase('play')}>
                {t(language, 'start')} {gameTitle}
              </Button>
              <Button size="lg" className="text-2xl px-12 py-8 bg-secondary text-secondary-foreground hover:scale-105 transition-transform hover:bg-secondary/80 rounded-xl font-display tracking-wider border border-border" onClick={() => { createNewGame(); setEditMode(true); }}>
                {t(language, 'createGame')}
              </Button>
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
              <Label htmlFor="settings-currency-symbol" className="text-sm">{t(language, 'currencySymbol')}</Label>
              <Input
                id="settings-currency-symbol"
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                className="w-20 h-9"
                placeholder="$"
              />
            </div>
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
              "h-8 w-8 rounded transition-colors",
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
              "h-8 w-8 rounded transition-colors",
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
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded transition-colors text-foreground bg-transparent hover:bg-primary hover:text-primary-foreground"
            onClick={() => {
              if (window.confirm(t(language, 'resetGameWarning'))) {
                resetGame();
                setPhase('intro');
              }
            }}
            title={t(language, 'resetAll')}
          >
            <RotateCcw className="w-4 h-4" />
          </Button>
        </div>
      )}

      {/* Reset Button (Hidden usually, purely for debug or host) -> Maybe adding it near switch */}
      <div className="fixed top-4 left-4 opacity-0 hover:opacity-100 transition-opacity">
        <Button variant="ghost" size="sm" onClick={resetGame} className="text-red-500 text-xs">{t(language, 'resetAll')}</Button>
      </div>

    </main>
  );
}
