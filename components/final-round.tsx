"use client";

import { useGameStore } from "@/store/game-store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { t } from "@/lib/translations";

export function FinalRound() {
    const {
        phase,
        setPhase,
        teams,
        finalCategory,
        finalQuestion,
        finalAnswer,
        updateTeamWager,
        updateTeamFinalAnswer,
        updateTeamScore,
        resetGame,
        currencySymbol,
        language
    } = useGameStore();

    const [revealedAnswers, setRevealedAnswers] = useState<string[]>([]);
    const [revealedWagers, setRevealedWagers] = useState<string[]>([]);
    const [wagerInputs, setWagerInputs] = useState<Record<string, string>>({});
    const [scoreChanges, setScoreChanges] = useState<Record<string, number>>({});
    const [showWinner, setShowWinner] = useState(false);
    const [showNewGameButton, setShowNewGameButton] = useState(false);

    // Phase logic
    // final-wager: Show category. Teams enter wagers (hidden). Button to proceed to question.
    // final-question: Show question. Teams enter answers (hidden). Button to proceed to scoring.
    // final-scoring: Show answer. Reveal team answers one by one? Or just show all? 
    // For simplicity, we just facilitate the manual reveal process.

    const handleWagerSubmit = () => {
        setPhase('final-question');
    };

    const handleAnswerSubmit = () => {
        setScoreChanges({});
        setPhase('final-scoring');
    };

    // Clear score change indicators after animation
    useEffect(() => {
        if (Object.keys(scoreChanges).length > 0) {
            const timer = setTimeout(() => {
                setScoreChanges({});
            }, 1500);
            return () => clearTimeout(timer);
        }
    }, [scoreChanges]);

    const handleScoreUpdate = (teamId: string, correct: boolean) => {
        const team = teams.find(t => t.id === teamId);
        if (!team) return;
        const amount = team.wager || 0;
        const change = correct ? amount : -amount;
        updateTeamScore(teamId, change);

        // Show the change indicator
        setScoreChanges(prev => ({ ...prev, [teamId]: change }));
    };

    const handleShowWinner = () => {
        setShowWinner(true);
        // Show new game button after celebration animation
        setTimeout(() => {
            setShowNewGameButton(true);
        }, 3000);
    };

    const handleNewGame = () => {
        resetGame();
        setPhase('intro');
        setShowWinner(false);
        setShowNewGameButton(false);
    };

    // Calculate winner
    const winner = teams.length > 0 ? teams.reduce((prev, current) =>
        (current.score > prev.score) ? current : prev
    ) : null;

    // Check for winner celebration first (takes priority over phase)
    if (showWinner && winner) {
        return (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 overflow-hidden">
                {/* Confetti */}
                <div className="absolute inset-0 pointer-events-none">
                    {Array.from({ length: 100 }).map((_, i) => (
                        <div
                            key={i}
                            className="absolute w-2 h-2 rounded-full animate-confetti"
                            style={{
                                left: `${Math.random() * 100}%`,
                                backgroundColor: ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8'][Math.floor(Math.random() * 6)],
                                animationDelay: `${Math.random() * 2}s`,
                                animationDuration: `${3 + Math.random() * 2}s`,
                                transform: `rotate(${Math.random() * 360}deg)`,
                            }}
                        />
                    ))}
                </div>

                {/* Champagne bubbles */}
                <div className="absolute inset-0 pointer-events-none">
                    {Array.from({ length: 30 }).map((_, i) => (
                        <div
                            key={i}
                            className="absolute w-3 h-3 rounded-full bg-yellow-200/60 animate-bubble"
                            style={{
                                left: `${20 + Math.random() * 60}%`,
                                bottom: '-10px',
                                animationDelay: `${Math.random() * 2}s`,
                                animationDuration: `${2 + Math.random() * 2}s`,
                            }}
                        />
                    ))}
                </div>

                {/* Winner Display */}
                <div className="relative z-10 flex flex-col items-center justify-center text-center space-y-8 animate-in zoom-in-95 fade-in duration-1000">
                    <div className="text-6xl md:text-8xl font-display font-bold text-primary animate-bounce mb-4">
                        🏆
                    </div>
                    <h1 className="text-5xl md:text-7xl font-display font-bold text-primary uppercase tracking-widest animate-pulse">
                        {t(language, 'winner')}
                    </h1>
                    <div className="text-4xl md:text-6xl font-display font-bold text-foreground mt-8">
                        {winner.name}
                    </div>
                    <div className="text-3xl md:text-5xl font-display font-bold text-primary mt-4">
                        {currencySymbol}{winner.score.toLocaleString()}
                    </div>

                    {/* Buttons */}
                    {showNewGameButton && (
                        <div className="flex gap-4 items-center mt-12 animate-in fade-in slide-in-from-bottom-4 duration-1000">
                            <Button
                                size="lg"
                                variant="outline"
                                className="font-bold text-2xl px-12 py-6"
                                onClick={() => { setShowWinner(false); setShowNewGameButton(false); }}
                            >
                                {t(language, 'back')}
                            </Button>
                            <Button
                                size="lg"
                                className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-2xl px-12 py-6"
                                onClick={handleNewGame}
                            >
                                {t(language, 'newGame')}
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    if (phase === 'final-wager') {
        return (
            <div className="flex flex-col items-center min-h-screen text-foreground pt-16 pb-48">
                <div className="flex-1 flex items-center justify-center">
                    <div className="flex flex-col items-center">
                        <h2 className="text-5xl text-primary font-display uppercase tracking-widest animate-pulse mb-8">{t(language, 'finalCategory')}</h2>
                        <Card className="p-8 text-7xl font-bold bg-card border-border text-center shadow-2xl text-card-foreground">
                            {finalCategory}
                        </Card>
                    </div>
                </div>

                <div className="mt-auto flex flex-col items-center space-y-4">
                    <div className="text-2xl text-muted-foreground">
                        {t(language, 'teamsWritingWagers')}
                    </div>

                    <Button onClick={handleWagerSubmit} size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xl px-12">
                        {t(language, 'revealQuestion')}
                    </Button>
                </div>
            </div>
        );
    }

    if (phase === 'final-question') {
        return (
            <div className="flex flex-col items-center min-h-screen text-foreground pt-16 pb-48 px-4">
                <div className="flex-1 flex items-center justify-center">
                    <div className="flex flex-col items-center">
                        <div className="text-3xl text-primary font-display uppercase tracking-widest mb-8">{t(language, 'finalRoundQuestion')}</div>
                        <div className="text-4xl md:text-6xl font-bold font-display text-center leading-snug max-w-5xl">
                            {finalQuestion}
                        </div>
                    </div>
                </div>

                <div className="mt-auto flex flex-col items-center space-y-4">
                    <div className="text-2xl text-muted-foreground">
                        {t(language, 'teamsWritingAnswers')}
                    </div>

                    <div className="flex gap-4 items-center">
                        <Button onClick={() => setPhase('final-wager')} size="lg" variant="outline" className="font-bold text-xl px-12">
                            {t(language, 'back')}
                        </Button>
                        <Button onClick={handleAnswerSubmit} size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xl px-12">
                            {t(language, 'revealAnswer')}
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    if (phase === 'final-scoring') {
        return (
            <div className="flex flex-col items-center min-h-screen text-foreground pt-16 pb-48 px-4">
                <div className="flex-1 flex items-center justify-center w-full max-w-6xl">
                    <div className="flex flex-col items-center w-full">
                        <div className="text-3xl text-primary font-display uppercase tracking-widest mb-8">{t(language, 'correctAnswer')}</div>
                        <div className="text-4xl md:text-5xl font-bold bg-secondary text-secondary-foreground p-6 rounded-xl border border-border">
                            {finalAnswer}
                        </div>
                    </div>
                </div>

                <div className="mt-auto flex flex-col items-center space-y-8 w-full max-w-7xl mx-auto">
                    <div className="flex justify-around gap-4 w-full">
                        {teams.map(team => (
                            <Card key={team.id} className="flex-1 max-w-md bg-card border-border p-6 flex flex-col gap-4 items-center shadow-lg relative overflow-visible">
                                {scoreChanges[team.id] !== undefined && (
                                    <div
                                        className={cn(
                                            "absolute -top-4 left-1/2 -translate-x-1/2 text-5xl font-bold font-display pointer-events-none z-10 animate-score-float",
                                            scoreChanges[team.id] > 0 ? "text-green-400" : "text-red-400"
                                        )}
                                    >
                                        {scoreChanges[team.id] > 0 ? "+" : ""}{currencySymbol}{scoreChanges[team.id]}
                                    </div>
                                )}

                                <div className="w-full space-y-2">
                                    {(() => {
                                        const maxWager = Math.max(0, team.score);
                                        return (
                                            <>
                                                <Label className="text-sm text-muted-foreground">{t(language, 'wager')} (Max: {maxWager})</Label>
                                                <Input
                                                    type="number"
                                                    placeholder={t(language, 'wager')}
                                                    value={wagerInputs[team.id] !== undefined ? wagerInputs[team.id] : (team.wager !== undefined ? team.wager.toString() : '')}
                                                    min={0}
                                                    max={maxWager}
                                                    className="bg-black/20 text-foreground border-border/50 text-center text-4xl md:text-4xl h-auto py-3"
                                                    onChange={(e) => {
                                                        const inputValue = e.target.value;
                                                        setWagerInputs(prev => ({ ...prev, [team.id]: inputValue }));

                                                        if (inputValue === '') {
                                                            updateTeamWager(team.id, 0);
                                                        } else {
                                                            const value = parseInt(inputValue);
                                                            if (!isNaN(value)) {
                                                                const clampedValue = Math.max(0, Math.min(value, maxWager));
                                                                updateTeamWager(team.id, clampedValue);
                                                            }
                                                        }
                                                    }}
                                                    onBlur={(e) => {
                                                        const currentWager = team.wager !== undefined ? team.wager.toString() : '';
                                                        if (e.target.value === '' || e.target.value !== currentWager) {
                                                            setWagerInputs(prev => {
                                                                const newState = { ...prev };
                                                                delete newState[team.id];
                                                                return newState;
                                                            });
                                                        }
                                                    }}
                                                />
                                            </>
                                        );
                                    })()}
                                </div>

                                <div className="flex gap-4 w-full justify-center">
                                    <Button variant="destructive" className="flex-1" onClick={() => handleScoreUpdate(team.id, false)}>
                                        {t(language, 'incorrect')}
                                    </Button>
                                    <Button className="bg-green-600 hover:bg-green-700 flex-1" onClick={() => handleScoreUpdate(team.id, true)}>
                                        {t(language, 'correct')}
                                    </Button>
                                </div>
                            </Card>
                        ))}
                    </div>

                    <div className="flex gap-4 items-center">
                        <Button size="lg" variant="outline" className="font-bold text-xl px-12" onClick={() => setPhase('final-question')}>
                            {t(language, 'back')}
                        </Button>
                        <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xl px-12" onClick={handleShowWinner}>
                            {t(language, 'showWinner')}
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    return null;
}
