"use client";

import { useGameStore } from "@/store/game-store";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

export function QuestionModal() {
    const { currentQuestion, categories, setCurrentQuestion, setQuestionAnswered, updateTeamScore, teams, currencySymbol } = useGameStore();
    const [showAnswer, setShowAnswer] = useState(false);
    const [scoreChanges, setScoreChanges] = useState<Record<string, number>>({});

    // Derive question data
    const category = categories.find(c => c.id === currentQuestion?.categoryId);
    const question = category?.questions.find(q => q.id === currentQuestion?.questionId);

    useEffect(() => {
        if (currentQuestion) {
            setShowAnswer(false);
            setScoreChanges({});
        }
    }, [currentQuestion]);

    // Clear score change indicators after animation
    useEffect(() => {
        if (Object.keys(scoreChanges).length > 0) {
            const timer = setTimeout(() => {
                setScoreChanges({});
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, [scoreChanges]);

    if (!currentQuestion || !question || !category) return null;

    const handleScore = (teamId: string, correct: boolean) => {
        const multiplier = correct ? 1 : -1;
        const change = question.points * multiplier;
        updateTeamScore(teamId, change);
        
        // Show the change indicator
        setScoreChanges(prev => ({ ...prev, [teamId]: change }));
        
        // Close after a short delay if correct, to let the animation play
        if (correct) {
            setTimeout(() => {
                handleClose();
            }, 1100);
        }
    };

    const handleClose = () => {
        setQuestionAnswered(category.id, question.id);
        setCurrentQuestion(null);
    };

    return (
        <Dialog open={!!currentQuestion} onOpenChange={(open) => !open && handleClose()}>
            <DialogContent className="max-w-5xl! min-h-[50vh] flex flex-col bg-blue-900 border-yellow-400 border-4 text-white">
                <DialogHeader>
                    <DialogTitle className="text-2xl text-yellow-400 font-display uppercase tracking-widest mb-[-15px]">
                        {category.title} - {currencySymbol}{question.points}
                    </DialogTitle>
                </DialogHeader>

                <div className="flex-1 flex items-center justify-center w-full py-8">
                    <div className="text-4xl md:text-6xl font-bold font-display text-center leading-tight shadow-black drop-shadow-md">
                        {showAnswer ? question.answer : question.question}
                    </div>
                </div>

                <DialogFooter className="w-full flex-col gap-4 mt-auto pb-4">
                    {!showAnswer ? (
                        <div className="flex justify-center">
                            <Button onClick={() => setShowAnswer(true)} className="bg-yellow-400 text-blue-900 hover:bg-yellow-500 font-bold text-xl px-8 py-6">
                                Show Answer
                            </Button>
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-3 gap-4 w-full">
                                {teams.map(team => (
                                    <div key={team.id} className="flex flex-col gap-2 p-2 bg-black/20 rounded-lg">
                                        <div className="text-center font-bold font-display">{team.name}</div>
                                        <div className="text-center text-xl text-yellow-400 font-bold relative">
                                            {currencySymbol}{team.score}
                                            {scoreChanges[team.id] && (
                                                <span className={cn(
                                                    "absolute left-full ml-2 text-2xl font-bold animate-in fade-in slide-in-from-right-2 duration-500",
                                                    scoreChanges[team.id] > 0 ? "text-green-400" : "text-red-400"
                                                )}>
                                                    {scoreChanges[team.id] > 0 ? '+' : ''}{currencySymbol}{Math.abs(scoreChanges[team.id])}
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex flex-col gap-2 justify-center">
                                            <Button className="bg-green-600 hover:bg-green-700" size="sm" onClick={() => handleScore(team.id, true)}>
                                                Correct
                                            </Button>
                                            <Button variant="destructive" size="sm" onClick={() => handleScore(team.id, false)}>
                                                Wrong
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-center">
                                <Button variant="secondary" onClick={handleClose}>
                                    Close Question
                                </Button>
                            </div>
                        </>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
