"use client";

import { useGameStore } from "@/store/game-store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function FinalJeopardy() {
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
        resetGame
    } = useGameStore();

    const [revealedAnswers, setRevealedAnswers] = useState<string[]>([]);
    const [revealedWagers, setRevealedWagers] = useState<string[]>([]);

    // Phase logic
    // final-wager: Show category. Teams enter wagers (hidden). Button to proceed to question.
    // final-question: Show question. Teams enter answers (hidden). Button to proceed to scoring.
    // final-scoring: Show answer. Reveal team answers one by one? Or just show all? 
    // For simplicity, we just facilitate the manual reveal process.

    const handleWagerSubmit = () => {
        setPhase('final-question');
    };

    const handleAnswerSubmit = () => {
        setPhase('final-scoring');
    };

    const handleScoreUpdate = (teamId: string, correct: boolean) => {
        const team = teams.find(t => t.id === teamId);
        if (!team) return;
        const amount = team.wager || 0;
        updateTeamScore(teamId, correct ? amount : -amount);
    };

    if (phase === 'final-wager') {
        return (
            <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-8 text-white pt-16">
                <h2 className="text-4xl text-yellow-400 font-display uppercase tracking-widest animate-pulse">Final Category</h2>
                <Card className="p-8 text-5xl font-bold bg-blue-900 border-white text-center shadow-2xl">
                    {finalCategory}
                </Card>

                <div className="w-full max-w-4xl grid grid-cols-3 gap-8 mt-10 bg-black/40 pt-8 px-12 pb-12 mb-8 rounded-xl">
                    {teams.map(team => (
                        <div key={team.id} className="space-y-2">
                            <Label className="text-xl text-yellow-400">{team.name} Wager</Label>
                            <Input
                                type="number"
                                placeholder="Enter Wager"
                                className="bg-white/10 text-white border-white/20 text-center text-xl"
                                onChange={(e) => updateTeamWager(team.id, parseInt(e.target.value) || 0)}
                            // In a real game on same screen, this should be hidden, but for now we show input.
                            // Ideally they write on paper as per prompt "secretly type down (on real paper)".
                            // Wait, prompt says: "they secretly type down (on real paper) what their answer is".
                            // BUT prompt says: "teams are given the category, then they decide how many points... to put on the line".
                            // Then "answer is shown and then mark whether or not they got it right".
                            // So the inputs here are mainly for the HOST to record getting the logical score.
                            />
                        </div>
                    ))}
                </div>

                <Button onClick={handleWagerSubmit} size="lg" className="bg-yellow-400 text-blue-900 font-bold text-xl px-12 mt-8">
                    Reveal Question
                </Button>
            </div>
        );
    }

    if (phase === 'final-question') {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-8 text-white px-4">
                <div className="text-2xl text-yellow-400 font-display uppercase tracking-widest mb-4">Final Jeopardy Question</div>
                <div className="text-4xl md:text-6xl font-bold font-display text-center leading-snug max-w-5xl">
                    {finalQuestion}
                </div>

                <div className="text-white/50 animate-bounce mt-12">
                    (Teams writing answers on paper...)
                </div>

                <Button onClick={handleAnswerSubmit} size="lg" className="bg-yellow-400 text-blue-900 font-bold text-xl px-12">
                    Reveal Correct Answer
                </Button>
            </div>
        );
    }

    if (phase === 'final-scoring') {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-8 text-white w-full max-w-6xl mx-auto">
                <div className="text-2xl text-yellow-400 font-display uppercase tracking-widest mb-4">Correct Answer</div>
                <div className="text-4xl md:text-5xl font-bold bg-green-900/50 p-6 rounded-xl border border-green-400">
                    {finalAnswer}
                </div>

                <div className="grid grid-cols-3 gap-8 w-full mt-8">
                    {teams.map(team => (
                        <Card key={team.id} className="bg-blue-900 border-white/20 p-6 flex flex-col gap-4 items-center">
                            <h3 className="text-2xl font-bold text-yellow-400">{team.name}</h3>
                            <div className="text-xl">Wager: ${team.wager}</div>

                            <div className="flex gap-4 w-full justify-center">
                                <Button variant="destructive" className="flex-1" onClick={() => handleScoreUpdate(team.id, false)}>
                                    Incorrect
                                </Button>
                                <Button className="bg-green-600 hover:bg-green-700 flex-1" onClick={() => handleScoreUpdate(team.id, true)}>
                                    Correct
                                </Button>
                            </div>
                        </Card>
                    ))}
                </div>

                <Button variant="outline" className="mt-12" onClick={resetGame}>
                    Reset Game
                </Button>
            </div>
        );
    }

    return null;
}
