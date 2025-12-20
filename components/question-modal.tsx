"use client";

import { useGameStore } from "@/store/game-store";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

export function QuestionModal() {
    const { currentQuestion, categories, setCurrentQuestion, setQuestionAnswered, updateTeamScore, teams, currencySymbol } = useGameStore();
    const [showAnswer, setShowAnswer] = useState(false);

    // Derive question data
    const category = categories.find(c => c.id === currentQuestion?.categoryId);
    const question = category?.questions.find(q => q.id === currentQuestion?.questionId);

    useEffect(() => {
        if (currentQuestion) {
            setShowAnswer(false);
        }
    }, [currentQuestion]);

    if (!currentQuestion || !question || !category) return null;

    const handleScore = (teamId: string, correct: boolean) => {
        const multiplier = correct ? 1 : -1;
        updateTeamScore(teamId, question.points * multiplier);
        // In Jeopardy, game continues until someone gets it right or all wrong. 
        // For simplicity, if correct, we close. If wrong, we keep open? 
        // User request: "add or subtract points accordingly".
        // We will just update score. User can manually close or we close on "Correct".
        if (correct) {
            handleClose();
        }
    };

    const handleClose = () => {
        setQuestionAnswered(category.id, question.id);
        setCurrentQuestion(null);
    };

    return (
        <Dialog open={!!currentQuestion} onOpenChange={(open) => !open && handleClose()}>
            <DialogContent className="max-w-4xl min-h-[50vh] flex flex-col items-center justify-center bg-blue-900 border-yellow-400 border-4 text-white">
                <DialogHeader>
                    <DialogTitle className="text-2xl text-yellow-400 font-display uppercase tracking-widest mb-8">
                        {category.title} - {currencySymbol}{question.points}
                    </DialogTitle>
                </DialogHeader>

                <div className="flex-1 flex items-center justify-center w-full p-8">
                    <div className="text-4xl md:text-6xl font-bold font-display text-center uppercase leading-tight shadow-black drop-shadow-md">
                        {showAnswer ? question.answer : question.question}
                    </div>
                </div>

                <DialogFooter className="w-full flex-col gap-4">
                    <div className="flex justify-center mb-4">
                        {!showAnswer ? (
                            <Button onClick={() => setShowAnswer(true)} className="bg-yellow-400 text-blue-900 hover:bg-yellow-500 font-bold text-xl px-8 py-6">
                                Show Answer
                            </Button>
                        ) : (
                            <div className="grid grid-cols-3 gap-4 w-full">
                                {teams.map(team => (
                                    <div key={team.id} className="flex flex-col gap-2 p-2 bg-black/20 rounded-lg">
                                        <div className="text-center font-bold font-display">{team.name}</div>
                                        <div className="flex gap-2 justify-center">
                                            <Button variant="destructive" size="sm" onClick={() => handleScore(team.id, false)}>
                                                Wrong
                                            </Button>
                                            <Button className="bg-green-600 hover:bg-green-700" size="sm" onClick={() => handleScore(team.id, true)}>
                                                Correct
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex justify-center">
                        {showAnswer && (
                            <Button variant="secondary" onClick={handleClose}>
                                Close Question
                            </Button>
                        )}
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
