"use client";

import { useEffect, useState } from "react";
import { GameBoard } from "@/components/game-board";
import { Scoreboard } from "@/components/scoreboard";
import { QuestionModal } from "@/components/question-modal";
import { EditPanel } from "@/components/edit-panel";
import { FinalJeopardy } from "@/components/final-jeopardy";
import { useGameStore } from "@/store/game-store";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Settings, Play, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { t } from "@/lib/translations";

export default function Home() {
  const { isEditMode, setEditMode, phase, setPhase, categories, resetGame, gameTitle, language } = useGameStore();

  // Prevent hydration errors with simple mounted check
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) return <div className="min-h-screen bg-blue-950 text-white flex items-center justify-center">{t(language, 'loading')}</div>;

  return (
    <main className={cn(
      "min-h-screen flex flex-col transition-colors duration-500 overflow-hidden relative",
      "bg-[linear-gradient(to_bottom,var(--background),#000033)]"
    )}>
      {/* Top Bar */}
      <header className="p-4 flex justify-between items-center z-10 border-b border-white/10 bg-gradient-to-r from-blue-900 to-blue-950 backdrop-blur-md">
        <h1 className="text-3xl md:text-4xl font-display font-bold text-yellow-400 tracking-tighter drop-shadow-md">
          {gameTitle.toUpperCase()}!
        </h1>

        <div className="flex items-center gap-4">
          {phase === 'play' && (
            <Button
              variant="outline"
              className="border-yellow-400 text-yellow-400 hover:bg-yellow-400 hover:text-blue-900"
              onClick={() => setPhase('final-wager')}
            >
              <Trophy className="mr-2 h-4 w-4" /> {t(language, 'goToFinal')} {gameTitle}
            </Button>
          )}
          {phase !== 'intro' && phase !== 'play' && (
            <Button variant="ghost" className="text-white/50" onClick={() => setPhase('play')}>
              {t(language, 'backToBoard')}
            </Button>
          )}
        </div>
      </header>

      {/* Main Game Area */}
      <div className="flex-1 overflow-y-auto pb-32 pt-4">
        {phase === 'intro' ? (
          <div className="flex flex-col items-center justify-center h-[60vh] gap-8">
            <h2 className="text-6xl font-display text-white font-bold animate-pulse text-center">{t(language, 'welcomeTo')} {gameTitle}</h2>
            <Button size="lg" className="text-2xl px-12 py-8 bg-yellow-400 text-blue-900 hover:scale-110 transition-transform" onClick={() => setPhase('play')}>
              {t(language, 'startGame')}
            </Button>
          </div>
        ) : phase === 'play' ? (
          <GameBoard />
        ) : (
          <FinalJeopardy />
        )}
      </div>

      {/* Components */}
      <QuestionModal />
      <Scoreboard />
      <EditPanel />

      {/* Mode Switch (Bottom Right, Fixed on top of editor) */}
      <div className="fixed bottom-4 right-4 z-[60] flex items-center gap-2 bg-black/60 p-2 rounded-full border border-white/10 backdrop-blur-sm hover:bg-black/80 transition-colors">
        <Switch
          checked={isEditMode}
          onCheckedChange={setEditMode}
          id="mode-switch"
          className="data-[state=checked]:bg-yellow-400 data-[state=unchecked]:bg-blue-600"
        />
        <Label htmlFor="mode-switch" className="text-white font-bold text-xs cursor-pointer select-none flex items-center gap-1 min-w-[60px]">
          {isEditMode ? <><Settings className="w-3 h-3" /> {t(language, 'edit')}</> : <><Play className="w-3 h-3" /> {t(language, 'play')}</>}
        </Label>
      </div>

      {/* Reset Button (Hidden usually, purely for debug or host) -> Maybe adding it near switch */}
      <div className="fixed top-4 left-4 opacity-0 hover:opacity-100 transition-opacity">
        <Button variant="ghost" size="sm" onClick={resetGame} className="text-red-500 text-xs">{t(language, 'resetAll')}</Button>
      </div>

    </main>
  );
}
