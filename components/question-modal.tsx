"use client";

import { useGameStore } from "@/store/game-store";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { t } from "@/lib/translations";
import { Image, Music, Play, RotateCcw, Volume2 } from "lucide-react";
import { useResolvedImageUrl } from "@/hooks/use-resolved-image-url";

export function QuestionModal() {
    const { currentQuestion, categories, setCurrentQuestion, setQuestionAnswered, updateTeamScore, teams, currencySymbol, language } = useGameStore();
    const [showAnswer, setShowAnswer] = useState(false);
    const [scoreChanges, setScoreChanges] = useState<Record<string, number>>({});
    const [showImageReveal, setShowImageReveal] = useState(false);
    const [revealPercent, setRevealPercent] = useState(0);
    const [showClueReveal, setShowClueReveal] = useState(false);
    const [cluesRevealed, setCluesRevealed] = useState(1);
    const [showPhraseGame, setShowPhraseGame] = useState(false);
    const [revealedWords, setRevealedWords] = useState<Set<number>>(new Set());
    const [showSoundReveal, setShowSoundReveal] = useState(false);
    const [isHoldingPlay, setIsHoldingPlay] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [showLyrics, setShowLyrics] = useState(false);
    const [linesRevealed, setLinesRevealed] = useState(0);
    const latestLineRef = useRef<HTMLDivElement | null>(null);
    const lyricsScrollRef = useRef<HTMLDivElement | null>(null);

    // Derive question data
    const category = categories.find(c => c.id === currentQuestion?.categoryId);
    const question = category?.questions.find(q => q.id === currentQuestion?.questionId);

    const isImageQuestion = question?.questionType === 'image' && question?.imageUrl;
    const isProgressiveClues = question?.progressiveClues && question?.clues && question.clues.length > 0;
    const isPhraseQuestion = question?.questionType === 'phrase' && question?.phraseWords && question.phraseWords.length > 0;
    const isSoundQuestion = question?.questionType === 'sound' && question?.soundUrl;
    const lyricLines = question?.questionType === 'lyrics'
        ? (question.lyrics ?? '').split('\n').map(l => l.trim()).filter(Boolean)
        : [];
    const isLyricsQuestion = lyricLines.length > 0;
    const resolvedImageUrl = useResolvedImageUrl(question?.imageUrl);
    const resolvedSoundUrl = useResolvedImageUrl(question?.soundUrl);

    // Track history states we've pushed
    const historyStackRef = useRef<string[]>([]);

    useEffect(() => {
        if (currentQuestion) {
            setShowAnswer(false);
            setScoreChanges({});
            setShowImageReveal(false);
            setRevealPercent(0);
            setShowClueReveal(false);
            setCluesRevealed(1);
            setShowPhraseGame(false);
            setRevealedWords(new Set());
            setShowSoundReveal(false);
            setIsHoldingPlay(false);
            setShowLyrics(false);
            setLinesRevealed(0);

            // Push history state when question opens
            window.history.pushState({ modal: 'question' }, '', window.location.href);
            historyStackRef.current = ['question'];
        } else {
            historyStackRef.current = [];
        }
    }, [currentQuestion]);


    // Push history when entering image reveal mode
    useEffect(() => {
        if (showImageReveal && historyStackRef.current.length === 1) {
            window.history.pushState({ modal: 'imageReveal' }, '', window.location.href);
            historyStackRef.current.push('imageReveal');
        }
    }, [showImageReveal]);

    // Push history when entering clue reveal mode
    useEffect(() => {
        if (showClueReveal && historyStackRef.current.length === 1) {
            window.history.pushState({ modal: 'clueReveal' }, '', window.location.href);
            historyStackRef.current.push('clueReveal');
        }
    }, [showClueReveal]);

    // Push history when entering phrase game mode
    useEffect(() => {
        if (showPhraseGame && historyStackRef.current.length === 1) {
            window.history.pushState({ modal: 'phraseGame' }, '', window.location.href);
            historyStackRef.current.push('phraseGame');
        }
    }, [showPhraseGame]);

    // Push history when entering sound reveal mode
    useEffect(() => {
        if (showSoundReveal && historyStackRef.current.length === 1) {
            window.history.pushState({ modal: 'soundReveal' }, '', window.location.href);
            historyStackRef.current.push('soundReveal');
        }
    }, [showSoundReveal]);

    // Push history when entering lyrics mode
    useEffect(() => {
        if (showLyrics && historyStackRef.current.length === 1) {
            window.history.pushState({ modal: 'lyrics' }, '', window.location.href);
            historyStackRef.current.push('lyrics');
        }
    }, [showLyrics]);

    // Keep the newest lyric line in view as lines are revealed
    useEffect(() => {
        if (!showLyrics || showAnswer) return;
        // Glide the newest line to the centre, re-aiming every frame while the
        // previous line shrinks, so the stack drifts up smoothly instead of jumping.
        let frame = 0;
        const start = performance.now();
        const step = (now: number) => {
            const box = lyricsScrollRef.current;
            const el = latestLineRef.current;
            if (box && el) {
                const target = el.offsetTop + el.offsetHeight / 2 - box.clientHeight / 2;
                box.scrollTop += (target - box.scrollTop) * 0.12;
            }
            if (now - start < 1100) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frame);
    }, [showLyrics, showAnswer, linesRevealed]);

    // Keyboard control for lyrics: Space/→/↓ next line, ←/↑ hide last line
    useEffect(() => {
        if (!showLyrics || showAnswer) return;
        const total = lyricLines.length;
        const onKey = (e: KeyboardEvent) => {
            if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
            if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                e.preventDefault();
                setLinesRevealed(n => Math.min(n + 1, total));
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                e.preventDefault();
                setLinesRevealed(n => Math.max(n - 1, 0));
            }
        };
        // A focused button (e.g. the dialog's close button) activates on Space keyup,
        // so swallow that too or Space would close the question.
        const onKeyUp = (e: KeyboardEvent) => {
            if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
            if (e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
            }
        };
        window.addEventListener('keydown', onKey, true);
        window.addEventListener('keyup', onKeyUp, true);
        return () => {
            window.removeEventListener('keydown', onKey, true);
            window.removeEventListener('keyup', onKeyUp, true);
        };
    }, [showLyrics, showAnswer, lyricLines.length]);

    // Push history when showing answer (in image, clue, phrase, sound or lyrics mode)
    useEffect(() => {
        if (showAnswer && (showImageReveal || showClueReveal || showPhraseGame || showSoundReveal || showLyrics) && historyStackRef.current.length === 2) {
            window.history.pushState({ modal: 'answer' }, '', window.location.href);
            historyStackRef.current.push('answer');
        }
    }, [showAnswer, showImageReveal, showClueReveal, showPhraseGame, showSoundReveal, showLyrics]);

    // Handle browser back button
    useEffect(() => {
        const handlePopState = () => {
            const stack = historyStackRef.current;

            if (stack.length === 0) return;

            const currentState = stack[stack.length - 1];

            if (currentState === 'answer') {
                // Go back from answer to image/clue reveal
                setShowAnswer(false);
                historyStackRef.current.pop();
            } else if (currentState === 'imageReveal') {
                // Go back from image reveal to question
                setShowImageReveal(false);
                historyStackRef.current.pop();
            } else if (currentState === 'clueReveal') {
                // Go back from clue reveal to question
                setShowClueReveal(false);
                historyStackRef.current.pop();
            } else if (currentState === 'phraseGame') {
                // Go back from phrase game to question
                setShowPhraseGame(false);
                historyStackRef.current.pop();
            } else if (currentState === 'soundReveal') {
                // Go back from sound reveal to question
                setShowSoundReveal(false);
                historyStackRef.current.pop();
            } else if (currentState === 'lyrics') {
                // Go back from lyrics to question
                setShowLyrics(false);
                historyStackRef.current.pop();
            } else if (currentState === 'question') {
                // Close the question modal
                setCurrentQuestion(null);
                historyStackRef.current = [];
            }
        };

        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, [setCurrentQuestion]);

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

    // Calculate points for progressive clues: 500 for 1 clue, 400 for 2, etc.
    const cluePoints = isProgressiveClues ? (6 - cluesRevealed) * 100 : question.points;

    const handleScore = (teamId: string, correct: boolean) => {
        const points = isProgressiveClues ? cluePoints : question.points;
        const multiplier = correct ? 1 : -1;
        const change = points * multiplier;
        updateTeamScore(teamId, change);

        // Show the change indicator
        setScoreChanges(prev => ({ ...prev, [teamId]: change }));
    };

    const handleClose = () => {
        setQuestionAnswered(category.id, question.id);
        setCurrentQuestion(null);
        // Go back in history to remove the states we pushed
        const stepsBack = historyStackRef.current.length;
        if (stepsBack > 0) {
            window.history.go(-stepsBack);
            historyStackRef.current = [];
        }
    };

    // Team scoring grid (reused across views)
    const teamScoringGrid = (
        <div className="grid grid-cols-3 gap-4 w-full">
            {teams.map(team => (
                <div key={team.id} className="flex flex-col gap-2 p-3 bg-black/20 rounded-lg">
                    <div className="text-center text-2xl font-bold font-display">{team.name}</div>
                    <div className="text-center text-3xl text-primary font-bold relative">
                        {currencySymbol}{team.score}
                        {scoreChanges[team.id] && (
                            <span className={cn(
                                "absolute left-full ml-2 text-4xl font-bold animate-in fade-in slide-in-from-right-2 duration-500",
                                scoreChanges[team.id] > 0 ? "text-green-500" : "text-destructive"
                            )}>
                                {scoreChanges[team.id] > 0 ? '+' : ''}{currencySymbol}{Math.abs(scoreChanges[team.id])}
                            </span>
                        )}
                    </div>
                    <div className="flex flex-col gap-2 justify-center">
                        <Button className="bg-green-600 hover:bg-green-700" size="sm" onClick={() => handleScore(team.id, true)}>
                            {t(language, 'correct')}
                        </Button>
                        <Button variant="destructive" size="sm" onClick={() => handleScore(team.id, false)}>
                            {t(language, 'incorrect')}
                        </Button>
                    </div>
                </div>
            ))}
        </div>
    );

    // Close + Back footer buttons (reused across views)
    const footerButtons = (backAction: () => void) => (
        <div className="w-full flex items-center justify-end gap-2 px-4">
            <Button variant="ghost" onClick={backAction}>
                {t(language, 'back')}
            </Button>
            <Button variant="secondary" onClick={handleClose}>
                {t(language, 'closeQuestion')}
            </Button>
        </div>
    );

    // Progressive clue reveal view
    if (showClueReveal && isProgressiveClues) {
        const clues = question.clues!;
        const totalClues = clues.filter(c => c.trim()).length || 5;

        return (
            <Dialog open={!!currentQuestion} onOpenChange={(open) => !open && handleClose()}>
                <DialogContent className="w-screen! h-screen! max-w-none! max-h-none! rounded-none! flex flex-col bg-card border-border border-2 text-foreground">
                    <DialogHeader>
                        <DialogTitle className="text-2xl text-primary font-display uppercase tracking-widest mb-[-15px] text-center">
                            {category.title} - {currencySymbol}{question.points}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="flex-1 flex flex-col items-center justify-center w-full py-4 gap-6">
                        {!showAnswer ? (
                            <>
                                {/* Revealed clues */}
                                <div className="w-full space-y-4 px-16">
                                    {clues.slice(0, cluesRevealed).map((clue, i) => {
                                        const isLatest = i === cluesRevealed - 1;
                                        return (
                                            <div
                                                key={i}
                                                className={cn("flex gap-3 items-baseline leading-[1.25]", isLatest && "animate-in fade-in slide-in-from-bottom-2 duration-300")}
                                            >
                                                <span className={cn("font-bold text-2xl shrink-0", isLatest ? "text-primary" : "text-primary/40")}>{i + 1}.</span>
                                                <span className={cn("font-display", isLatest ? "text-[2.5rem] md:text-[4rem]" : "text-[2rem] md:text-[3rem] text-muted-foreground/60")}>{clue}</span>
                                            </div>
                                        );
                                    })}
                                    <div className="text-2xl font-bold text-primary font-display mt-2">({currencySymbol}{cluePoints})</div>
                                </div>
                            </>
                        ) : (
                            /* Answer section */
                            <div className="text-6xl md:text-8xl font-bold font-display text-center leading-tight shadow-black drop-shadow-md">
                                {question.answer}
                            </div>
                        )}
                    </div>

                    <DialogFooter className="w-full flex-col! gap-4 mt-auto pb-4">
                        {!showAnswer ? (
                            <div className="w-full flex items-center px-4">
                                <div className="flex-1" />
                                {cluesRevealed === 1 && (
                                    <Button
                                        onClick={() => setShowClueReveal(false)}
                                        variant="ghost"
                                        className="font-bold text-lg px-6 py-4 mr-2"
                                    >
                                        {t(language, 'back')}
                                    </Button>
                                )}
                                {cluesRevealed > 1 && (
                                    <Button
                                        onClick={() => setCluesRevealed(prev => prev - 1)}
                                        variant="ghost"
                                        className="font-bold text-lg px-6 py-4 mr-2"
                                    >
                                        {t(language, 'hideClue')}
                                    </Button>
                                )}
                                {cluesRevealed < totalClues && (
                                    <Button
                                        onClick={() => setCluesRevealed(prev => prev + 1)}
                                        variant="outline"
                                        className="font-bold text-lg px-6 py-4"
                                    >
                                        {t(language, 'revealNextClue')}
                                    </Button>
                                )}
                                <div className="flex-1 flex justify-end">
                                    <Button
                                        onClick={() => setShowAnswer(true)}
                                        className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-lg px-6 py-4 shrink-0"
                                    >
                                        {t(language, 'revealAnswer')}
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <>
                                {teamScoringGrid}
                                {footerButtons(() => setShowAnswer(false))}
                            </>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        );
    }

    // Lyrics view: lines revealed one at a time, older lines fade into the background
    if (showLyrics && isLyricsQuestion) {
        const total = lyricLines.length;
        return (
            <Dialog open={!!currentQuestion} onOpenChange={(open) => !open && handleClose()}>
                <DialogContent className="w-screen! h-screen! max-w-none! max-h-none! rounded-none! flex flex-col bg-card border-border border-2 text-foreground">
                    <DialogHeader>
                        <DialogTitle className="text-2xl text-primary font-display uppercase tracking-widest mb-[-15px] text-center">
                            {category.title} - {currencySymbol}{question.points}
                        </DialogTitle>
                    </DialogHeader>

                    {!showAnswer ? (
                        <div
                            ref={lyricsScrollRef}
                            className="relative flex-1 min-h-0 overflow-hidden w-full"
                            style={{
                                maskImage: 'linear-gradient(to bottom, transparent 0%, black 25%, black 75%, transparent 100%)',
                                WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 25%, black 75%, transparent 100%)',
                            }}
                        >
                            <div className="flex flex-col items-center gap-5 px-8 md:px-16 py-[40vh]">
                                {lyricLines.slice(0, linesRevealed).map((line, i) => {
                                    const distance = linesRevealed - 1 - i;
                                    const isLatest = distance === 0;
                                    return (
                                        <div
                                            key={i}
                                            ref={isLatest ? latestLineRef : undefined}
                                            className={cn(
                                                "font-display font-bold text-center leading-tight max-w-6xl transition-[font-size,color,opacity] duration-700 ease-out",
                                                isLatest
                                                    ? "text-5xl md:text-7xl text-primary animate-in fade-in duration-700"
                                                    : "text-3xl md:text-4xl text-foreground"
                                            )}
                                            style={isLatest ? undefined : { opacity: Math.max(0.12, 0.6 - (distance - 1) * 0.12) }}
                                        >
                                            {line}
                                        </div>
                                    );
                                })}
                                {/* Placeholder for the line the next team has to sing */}
                                {linesRevealed < total && (
                                    <div
                                        ref={linesRevealed === 0 ? latestLineRef : undefined}
                                        className="flex items-center gap-4 text-5xl md:text-6xl text-primary/40 animate-pulse"
                                    >
                                        <Music className="size-12 md:size-14" />
                                        <span className="font-display">. . .</span>
                                        <Music className="size-12 md:size-14" />
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="flex-1 flex items-center justify-center">
                            <div className="text-6xl md:text-8xl font-bold font-display text-center leading-tight shadow-black drop-shadow-md">
                                {question.answer}
                            </div>
                        </div>
                    )}

                    <DialogFooter className="w-full flex-col! gap-4 mt-auto pb-4">
                        {!showAnswer ? (
                            <div className="w-full flex items-center px-4">
                                <div className="flex-1 flex items-center gap-4">
                                    {linesRevealed === 0 ? (
                                        <Button onClick={() => setShowLyrics(false)} variant="ghost" className="font-bold text-lg px-6 py-4">
                                            {t(language, 'back')}
                                        </Button>
                                    ) : (
                                        <Button onClick={() => setLinesRevealed(n => Math.max(n - 1, 0))} variant="ghost" className="font-bold text-lg px-6 py-4">
                                            {t(language, 'hideLine')}
                                        </Button>
                                    )}
                                    <span className="text-muted-foreground font-display text-lg tabular-nums">
                                        {t(language, 'lyricsLine')} {linesRevealed} / {total}
                                    </span>
                                </div>
                                {linesRevealed < total && (
                                    <Button
                                        onClick={() => setLinesRevealed(n => Math.min(n + 1, total))}
                                        className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-lg px-8 py-4"
                                    >
                                        {t(language, 'revealNextLine')}
                                    </Button>
                                )}
                                <div className="flex-1 flex justify-end">
                                    <Button
                                        onClick={() => setShowAnswer(true)}
                                        variant={linesRevealed < total ? "outline" : "default"}
                                        className={cn(
                                            "font-bold text-lg px-6 py-4 shrink-0",
                                            linesRevealed >= total && "bg-primary text-primary-foreground hover:bg-primary/90"
                                        )}
                                    >
                                        {t(language, 'revealAnswer')}
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <>
                                {teamScoringGrid}
                                {footerButtons(() => setShowAnswer(false))}
                            </>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        );
    }

    // Phrase game view
    if (showPhraseGame && isPhraseQuestion) {
        const words = question.phraseWords!;
        const toggleWord = (index: number) => {
            setRevealedWords(prev => {
                const next = new Set(prev);
                if (next.has(index)) {
                    next.delete(index);
                } else {
                    next.add(index);
                }
                return next;
            });
        };

        return (
            <Dialog open={!!currentQuestion} onOpenChange={(open) => !open && handleClose()}>
                <DialogContent className="w-screen! h-screen! max-w-none! max-h-none! rounded-none! flex flex-col bg-card border-border border-2 text-foreground">
                    <DialogHeader>
                        <DialogTitle className="text-2xl text-primary font-display uppercase tracking-widest mb-[-15px] text-center">
                            {category.title} - {currencySymbol}{question.points}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="flex-1 flex flex-col items-center justify-center w-full py-4 gap-6">
                        {!showAnswer ? (
                            <>
                                {/* Word boxes */}
                                <div
                                    className="grid gap-4 w-full px-8"
                                    style={{ gridTemplateColumns: `repeat(${words.length}, minmax(0, 1fr))` }}
                                >
                                    {words.map((word, i) => (
                                        <button
                                            key={i}
                                            onClick={() => toggleWord(i)}
                                            className={cn(
                                                "relative min-w-0 aspect-square rounded-xl font-display text-center transition-all duration-300 cursor-pointer select-none flex items-center justify-center",
                                                "border-2 hover:scale-105 active:scale-95",
                                                revealedWords.has(i)
                                                    ? "bg-primary/20 border-primary text-foreground"
                                                    : "bg-muted/30 border-border text-primary hover:border-primary/50"
                                            )}
                                        >
                                            {revealedWords.has(i) ? (
                                                <span className={cn(
                                                    "font-bold px-2 break-words animate-in fade-in duration-300 max-w-full",
                                                    words.length > 5 ? "text-2xl md:text-4xl" : "text-4xl md:text-5xl"
                                                )}>
                                                    {word}
                                                </span>
                                            ) : (
                                                <span className={cn(
                                                    "font-bold",
                                                    words.length > 5 ? "text-4xl md:text-5xl" : "text-5xl md:text-6xl"
                                                )}>
                                                    {i + 1}
                                                </span>
                                            )}
                                        </button>
                                    ))}
                                </div>
                            </>
                        ) : (
                            /* Answer section */
                            <div className="text-6xl md:text-8xl font-bold font-display text-center leading-tight shadow-black drop-shadow-md">
                                {question.answer}
                            </div>
                        )}
                    </div>

                    <DialogFooter className="w-full flex-col! gap-4 mt-auto pb-4">
                        {!showAnswer ? (
                            <div className="w-full flex items-center px-4">
                                <div className="flex-1">
                                    <Button
                                        onClick={() => setShowPhraseGame(false)}
                                        variant="ghost"
                                        className="font-bold text-lg px-6 py-4"
                                    >
                                        {t(language, 'back')}
                                    </Button>
                                </div>
                                <div className="flex-1 flex justify-end">
                                    <Button
                                        onClick={() => setShowAnswer(true)}
                                        className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-lg px-6 py-4 shrink-0"
                                    >
                                        {t(language, 'revealAnswer')}
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <>
                                {teamScoringGrid}
                                {footerButtons(() => setShowAnswer(false))}
                            </>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        );
    }

    // Sound reveal view
    if (showSoundReveal && isSoundQuestion) {
        const startHoldPlay = (e: React.PointerEvent<HTMLButtonElement>) => {
            // Capture the pointer so we still get pointerup even if it moves off the button
            e.currentTarget.setPointerCapture(e.pointerId);
            audioRef.current?.play().catch((err) => console.error('Audio playback failed:', err));
            setIsHoldingPlay(true);
        };
        const stopHoldPlay = () => {
            audioRef.current?.pause();
            setIsHoldingPlay(false);
        };
        const restartSound = () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.currentTime = 0;
            }
            setIsHoldingPlay(false);
        };

        return (
            <Dialog open={!!currentQuestion} onOpenChange={(open) => !open && handleClose()}>
                <DialogContent className="w-screen! h-screen! max-w-none! max-h-none! rounded-none! flex flex-col bg-card border-border border-2 text-foreground">
                    <DialogHeader>
                        <DialogTitle className="text-2xl text-primary font-display uppercase tracking-widest mb-[-15px] text-center">
                            {category.title} - {currencySymbol}{question.points}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="flex-1 flex flex-col items-center justify-center w-full py-4 gap-6">
                        {!showAnswer ? (
                            <>
                                <audio
                                    ref={audioRef}
                                    src={resolvedSoundUrl}
                                    preload="auto"
                                    onEnded={() => setIsHoldingPlay(false)}
                                />
                                {resolvedSoundUrl ? (
                                    <>
                                        <button
                                            onPointerDown={startHoldPlay}
                                            onPointerUp={stopHoldPlay}
                                            onPointerCancel={stopHoldPlay}
                                            onContextMenu={(e) => e.preventDefault()}
                                            className={cn(
                                                "size-56 md:size-72 rounded-full flex items-center justify-center transition-all duration-150 select-none touch-none cursor-pointer",
                                                "border-4 shadow-2xl",
                                                isHoldingPlay
                                                    ? "bg-primary border-primary-foreground/40 scale-95 shadow-primary/40"
                                                    : "bg-primary/90 border-primary-foreground/20 hover:bg-primary hover:scale-105"
                                            )}
                                        >
                                            {isHoldingPlay ? (
                                                <Volume2 className="size-24 md:size-32 text-primary-foreground animate-pulse" />
                                            ) : (
                                                <Play className="size-24 md:size-32 text-primary-foreground ml-4" />
                                            )}
                                        </button>
                                        <div className="text-2xl md:text-3xl font-display text-muted-foreground">
                                            {t(language, 'holdToPlay')}
                                        </div>
                                        <Button
                                            variant="ghost"
                                            onClick={restartSound}
                                            className="text-muted-foreground"
                                        >
                                            <RotateCcw className="size-4 mr-1" />
                                            {t(language, 'restartSound')}
                                        </Button>
                                    </>
                                ) : (
                                    <div className="text-muted-foreground text-lg animate-pulse">Loading sound...</div>
                                )}

                                {/* Reveal Answer button row */}
                                <div className="w-full flex items-center px-4 pb-4">
                                    <div className="flex-1" />
                                    <div className="flex-1 flex justify-end">
                                        <Button
                                            onClick={() => setShowAnswer(true)}
                                            className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-lg px-6 py-4 shrink-0"
                                        >
                                            {t(language, 'revealAnswer')}
                                        </Button>
                                    </div>
                                </div>
                            </>
                        ) : (
                            /* Answer section - replaces the play button */
                            <div className="text-6xl md:text-8xl font-bold font-display text-center leading-tight shadow-black drop-shadow-md">
                                {question.answer}
                            </div>
                        )}
                    </div>

                    <DialogFooter className="w-full flex-col! gap-4 mt-auto pb-4">
                        {showAnswer && (
                            <>
                                {teamScoringGrid}
                                {footerButtons(() => setShowAnswer(false))}
                            </>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        );
    }

    // Image reveal view
    if (showImageReveal && isImageQuestion) {
        return (
            <Dialog open={!!currentQuestion} onOpenChange={(open) => !open && handleClose()}>
                <DialogContent className="w-screen! h-screen! max-w-none! max-h-none! rounded-none! flex flex-col bg-card border-border border-2 text-foreground">
                    <DialogHeader>
                        <DialogTitle className="text-2xl text-primary font-display uppercase tracking-widest mb-[-15px] text-center">
                            {category.title} - {currencySymbol}{question.points}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="flex-1 flex flex-col items-center justify-center w-full py-4 gap-6">
                        {!showAnswer ? (
                            <>
                                {/* Image container with optional reveal effect */}
                                <div className="relative w-full flex-1 flex items-center justify-center">
                                    {resolvedImageUrl ? (
                                        <>
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={resolvedImageUrl}
                                                alt="Question"
                                                className="max-w-full max-h-[85vh] w-auto h-auto object-contain"
                                                style={question.gradualReveal ? (() => {
                                                    const p = 100 - revealPercent;
                                                    const dir = question.revealDirection ?? 'left-to-right';
                                                    const clip = dir === 'bottom-to-top' ? `inset(${p}% 0 0 0)`
                                                        : dir === 'top-to-bottom' ? `inset(0 0 ${p}% 0)`
                                                            : dir === 'left-to-right' ? `inset(0 ${p}% 0 0)`
                                                                : `inset(0 0 0 ${p}%)`;
                                                    return { clipPath: clip };
                                                })() : undefined}
                                            />
                                        </>
                                    ) : (
                                        <div className="text-muted-foreground text-lg animate-pulse">Loading image...</div>
                                    )}

                                </div>

                                {/* Slider + Reveal Answer button row */}
                                <div className="w-full flex items-center px-4 pb-4">
                                    <div className="flex-1" />
                                    {question.gradualReveal && (
                                        <input
                                            type="range"
                                            min="0"
                                            max="100"
                                            value={revealPercent}
                                            onChange={(e) => setRevealPercent(Number(e.target.value))}
                                            className="w-full max-w-lg h-4 bg-secondary rounded-lg appearance-none cursor-pointer slider-thumb"
                                            style={{
                                                background: `linear-gradient(to right, var(--primary) 0%, var(--primary) ${revealPercent}%, var(--muted) ${revealPercent}%, var(--muted) 100%)`
                                            }}
                                        />
                                    )}
                                    <div className="flex-1 flex justify-end">
                                        <Button
                                            onClick={() => setShowAnswer(true)}
                                            className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-lg px-6 py-4 shrink-0"
                                        >
                                            {t(language, 'revealAnswer')}
                                        </Button>
                                    </div>
                                </div>
                            </>
                        ) : (
                            /* Answer section - replaces the image */
                            <div className="text-6xl md:text-8xl font-bold font-display text-center leading-tight shadow-black drop-shadow-md">
                                {question.answer}
                            </div>
                        )}
                    </div>

                    <DialogFooter className="w-full flex-col! gap-4 mt-auto pb-4">
                        {showAnswer && (
                            <>
                                {teamScoringGrid}
                                {footerButtons(() => setShowAnswer(false))}
                            </>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        );
    }

    // Standard question view
    return (
        <Dialog open={!!currentQuestion} onOpenChange={(open) => !open && handleClose()}>
            <DialogContent className="w-screen! h-screen! max-w-none! max-h-none! rounded-none! flex flex-col bg-card border-border border-2 text-foreground">
                <DialogHeader>
                    <DialogTitle className="text-2xl text-primary font-display uppercase tracking-widest mb-[-15px] text-center">
                        {category.title} - {currencySymbol}{question.points}
                    </DialogTitle>
                </DialogHeader>

                <div className="flex-1 flex flex-col items-center justify-center w-full py-8 gap-6">
                    {showAnswer && (
                        <div className="text-3xl md:text-5xl font-display text-center leading-tight text-muted-foreground/60">
                            {question.question}
                        </div>
                    )}
                    <div className="text-6xl md:text-8xl font-bold font-display text-center leading-tight shadow-black drop-shadow-md">
                        {showAnswer ? question.answer : (isProgressiveClues || isPhraseQuestion) ? '' : question.question}
                    </div>
                    {!showAnswer && isProgressiveClues && (
                        <div className="text-4xl md:text-5xl font-display text-center leading-relaxed max-w-5xl px-8 whitespace-pre-line">
                            {question.question?.trim()
                                ? question.question.trim()
                                : <>{t(language, 'progressiveCluesIntro1')}<br />{t(language, 'progressiveCluesIntro2')}</>}
                            <br />
                            <span className="text-primary font-bold">
                                ({Array.from({ length: Math.min(question.clues!.filter(c => c.trim()).length || 5, 5) }, (_, i) => `${currencySymbol}${(5 - i) * 100}`).join(' → ')})
                            </span>
                        </div>
                    )}
                    {!showAnswer && isPhraseQuestion && (
                        <div className="text-4xl md:text-5xl font-display text-center leading-relaxed max-w-5xl px-8 whitespace-pre-line">
                            {question.phraseIntro?.trim()
                                ? question.phraseIntro.trim()
                                : <>{t(language, 'phraseIntro1')}<br />{t(language, 'phraseIntro2')}</>}
                            <br />
                            <span className="text-primary font-bold">
                                ({currencySymbol}500)
                            </span>
                        </div>
                    )}
                </div>

                <DialogFooter className="w-full flex-col! gap-4 mt-auto pb-4">
                    {!showAnswer ? (
                        isProgressiveClues ? (
                            <div className="w-full flex justify-center px-4">
                                <Button
                                    onClick={() => setShowClueReveal(true)}
                                    className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-lg px-6 py-4"
                                >
                                    {t(language, 'showFirstClue')}
                                </Button>
                            </div>
                        ) : isLyricsQuestion ? (
                            <div className="w-full flex justify-center px-4">
                                <Button
                                    onClick={() => setShowLyrics(true)}
                                    className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xl px-8 py-6"
                                >
                                    <Music className="w-6 h-6 mr-2" /> {t(language, 'startLyrics')}
                                </Button>
                            </div>
                        ) : isPhraseQuestion ? (
                            <div className="w-full flex justify-center px-4">
                                <Button
                                    onClick={() => setShowPhraseGame(true)}
                                    className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-lg px-6 py-4"
                                >
                                    {t(language, 'startPhrase')}
                                </Button>
                            </div>
                        ) : (
                            <div className="w-full flex items-center px-4">
                                <div className="flex-1" />
                                {isImageQuestion ? (
                                    <Button
                                        onClick={() => setShowImageReveal(true)}
                                        className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xl px-8 py-6"
                                    >
                                        <Image className="w-6 h-6 mr-2" /> {t(language, 'goToImage')}
                                    </Button>
                                ) : isSoundQuestion ? (
                                    <Button
                                        onClick={() => setShowSoundReveal(true)}
                                        className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xl px-8 py-6"
                                    >
                                        <Volume2 className="w-6 h-6 mr-2" /> {t(language, 'goToSound')}
                                    </Button>
                                ) : (
                                    <Button onClick={() => setShowAnswer(true)} className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-lg px-6 py-4">
                                        {t(language, 'showAnswer')}
                                    </Button>
                                )}
                            </div>
                        )
                    ) : (
                        <>
                            {teamScoringGrid}
                            {footerButtons(() => setShowAnswer(false))}
                        </>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog >
    );
}
