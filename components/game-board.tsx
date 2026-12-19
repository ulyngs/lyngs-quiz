"use client";

import { useGameStore } from "@/store/game-store";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { RotateCcw } from "lucide-react";
import { useLayoutEffect, useRef } from "react";

export function GameBoard() {
    const { categories, setCurrentQuestion, currencySymbol, isScoreEditMode, restoreQuestion } = useGameStore();
    const questionCount = Math.max(...categories.map((category) => category.questions.length), 0);
    const gridStyle = { gridTemplateColumns: `repeat(${categories.length}, minmax(0, 1fr))` };

    // Size the category titles to fill their tiles: find the largest size at which
    // each title fits (no overflowing words or lines).
    const headerGridRef = useRef<HTMLDivElement>(null);
    const titlesKey = categories.map((c) => c.title).join('\n');
    useLayoutEffect(() => {
        const grid = headerGridRef.current;
        if (!grid) return;
        const fit = () => {
            const spans = Array.from(grid.querySelectorAll<HTMLSpanElement>('[data-title]'));
            if (spans.length === 0) return;
            const fitsIn = (span: HTMLSpanElement, px: number) => {
                span.style.fontSize = `${px}px`;
                const card = span.parentElement!;
                const cs = getComputedStyle(card);
                const innerH = card.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
                return span.scrollWidth <= span.clientWidth + 1 && span.scrollHeight <= innerH + 1;
            };
            // Largest size each title fits at
            const best = spans.map((span) => {
                let lo = 12, hi = 64;
                while (hi - lo > 1) {
                    const mid = Math.floor((lo + hi) / 2);
                    if (fitsIn(span, mid)) lo = mid; else hi = mid;
                }
                return lo;
            });
            // Let short titles grow, but keep sizes within 40% of the smallest so the row stays even
            const cap = Math.round(Math.min(...best) * 1.4);
            spans.forEach((span, i) => { span.style.fontSize = `${Math.min(best[i], cap)}px`; });
        };
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(grid);
        document.fonts?.ready.then(fit);
        return () => ro.disconnect();
    }, [titlesKey]);

    return (
        <div className={cn("w-full max-w-[90vw] mx-auto px-4 pt-8 space-y-4", isScoreEditMode ? "pb-22" : "pb-13")}>
            {/* Category Headers */}
            <div ref={headerGridRef} className="grid gap-4 mb-4" style={gridStyle}>
                {categories.map((category) => (
                    <Card
                        key={category.id}
                        className="h-44 flex items-center justify-center bg-primary text-[#001229] font-display font-black text-center p-4 uppercase tracking-wider shadow-lg border-2 border-primary-foreground/20 leading-tight drop-shadow-sm"
                    >
                        <span
                            data-title
                            className="block w-full overflow-hidden"
                        >
                            {category.title.replace(/\//g, "/\u200B")}
                        </span>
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
