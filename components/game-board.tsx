"use client";

import { useGameStore } from "@/store/game-store";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { RotateCcw } from "lucide-react";

export function GameBoard() {
    const { categories, setCurrentQuestion, currencySymbol, isScoreEditMode, restoreQuestion } = useGameStore();

    return (
        <div className={cn("w-full max-w-7xl mx-auto px-4 pt-8 space-y-4", isScoreEditMode ? "pb-22" : "pb-13")}>
            {/* Category Headers */}
            <div className="grid grid-cols-5 gap-4 mb-4">
                {categories.map((category) => (
                    <Card
                        key={category.id}
                        className="h-32 flex items-center justify-center bg-primary text-primary-foreground font-display text-2xl md:text-3xl font-bold text-center p-6 uppercase tracking-wide shadow-lg border-2 border-black"
                    >
                        {category.title}
                    </Card>
                ))}
            </div>

            {/* Questions Grid */}
            <div className="grid grid-cols-5 gap-4">
                {Array.from({ length: 5 }).map((_, rowIndex) => (
                    categories.map((category) => {
                        const question = category.questions[rowIndex];
                        return (
                            <Card
                                key={question.id}
                                onClick={() => {
                                    if (question.isAnswered && isScoreEditMode) {
                                        restoreQuestion(category.id, question.id);
                                    } else if (!question.isAnswered) {
                                        setCurrentQuestion({ categoryId: category.id, questionId: question.id });
                                    }
                                }}
                                className={cn(
                                    "h-20 md:h-29 flex items-center justify-center text-3xl md:text-5xl font-bold font-display transition-all duration-200 border-2 border-black shadow-md px-6 py-2",
                                    question.isAnswered
                                        ? isScoreEditMode 
                                            ? "bg-background/50 cursor-pointer hover:bg-background/70" 
                                            : "bg-background invisible"
                                        : "bg-card text-card-foreground hover:bg-card/90 hover:scale-[1.02] cursor-pointer"
                                )}
                            >
                                {question.isAnswered && isScoreEditMode ? (
                                    <RotateCcw className="h-6 w-6 text-white/40 hover:text-white/70 transition-colors" />
                                ) : !question.isAnswered ? (
                                    <span>{currencySymbol}{question.points}</span>
                                ) : null}
                            </Card>
                        );
                    })
                ))}
            </div>
        </div>
    );
}
