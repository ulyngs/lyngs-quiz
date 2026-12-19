"use client";

import { useGameStore } from "@/store/game-store";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { RotateCcw } from "lucide-react";

export function GameBoard() {
    const { categories, setCurrentQuestion, currencySymbol, isScoreEditMode, restoreQuestion } = useGameStore();
    const questionCount = Math.max(...categories.map((category) => category.questions.length), 0);
    const gridStyle = { gridTemplateColumns: `repeat(${categories.length}, minmax(0, 1fr))` };

    return (
        <div className={cn("w-full max-w-[90vw] mx-auto px-4 pt-8 space-y-4", isScoreEditMode ? "pb-22" : "pb-13")}>
            {/* Category Headers */}
            <div className="grid gap-4 mb-4" style={gridStyle}>
                {categories.map((category) => (
                    <Card
                        key={category.id}
                        className={cn("h-44 flex items-center justify-center bg-primary text-[#001229] font-display font-black", category.title.length > 22 ? "text-lg md:text-2xl" : "text-xl md:text-3xl", " text-center p-4 uppercase tracking-wider shadow-lg border-2 border-primary-foreground/20 leading-tight break-words drop-shadow-sm")}
                    >
                        {category.title.replace(/\//g, "/\u200B")}
                    </Card>
                ))}
            </div>

            {/* Questions Grid */}
            <div className="grid gap-4" style={gridStyle}>
                {Array.from({ length: questionCount }).map((_, rowIndex) => (
                    categories.map((category) => {
                        const question = category.questions[rowIndex];
                        if (!question) {
                            return <div key={`${category.id}-${rowIndex}`} aria-hidden className="h-16 md:h-28" />;
                        }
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
                                    "h-16 md:h-28 flex items-center justify-center text-3xl md:text-5xl font-bold font-display transition-all duration-200 border-2 border-border/50 shadow-lg px-6 py-2",
                                    question.isAnswered
                                        ? isScoreEditMode
                                            ? "bg-background/20 cursor-pointer hover:bg-background/40"
                                            : "bg-transparent invisible"
                                        : "bg-card text-card-foreground hover:bg-card/90 hover:scale-[1.02] cursor-pointer hover:border-primary"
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
