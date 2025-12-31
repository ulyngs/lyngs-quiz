"use client";

import { useGameStore } from "@/store/game-store";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { t } from "@/lib/translations";
import { Image, ArrowLeft } from "lucide-react";

export function QuestionModal() {
    const { currentQuestion, categories, setCurrentQuestion, setQuestionAnswered, updateTeamScore, teams, currencySymbol, language } = useGameStore();
    const [showAnswer, setShowAnswer] = useState(false);
    const [scoreChanges, setScoreChanges] = useState<Record<string, number>>({});
    const [showImageReveal, setShowImageReveal] = useState(false);
    const [revealPercent, setRevealPercent] = useState(0);

    // Derive question data
    const category = categories.find(c => c.id === currentQuestion?.categoryId);
    const question = category?.questions.find(q => q.id === currentQuestion?.questionId);

    const isImageQuestion = question?.questionType === 'image' && question?.imageUrl;

    // Track history states we've pushed
    const historyStackRef = useRef<string[]>([]);

    useEffect(() => {
        if (currentQuestion) {
            setShowAnswer(false);
            setScoreChanges({});
            setShowImageReveal(false);
            setRevealPercent(0);
            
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

    // Push history when showing answer (in image mode)
    useEffect(() => {
        if (showAnswer && showImageReveal && historyStackRef.current.length === 2) {
            window.history.pushState({ modal: 'answer' }, '', window.location.href);
            historyStackRef.current.push('answer');
        }
    }, [showAnswer, showImageReveal]);

    // Handle browser back button
    useEffect(() => {
        const handlePopState = () => {
            const stack = historyStackRef.current;
            
            if (stack.length === 0) return;
            
            const currentState = stack[stack.length - 1];
            
            if (currentState === 'answer') {
                // Go back from answer to image reveal
                setShowAnswer(false);
                historyStackRef.current.pop();
            } else if (currentState === 'imageReveal') {
                // Go back from image reveal to question
                setShowImageReveal(false);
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
        // Go back in history to remove the states we pushed
        const stepsBack = historyStackRef.current.length;
        if (stepsBack > 0) {
            window.history.go(-stepsBack);
            historyStackRef.current = [];
        }
    };

    // Image reveal view
    if (showImageReveal && isImageQuestion) {
        return (
            <Dialog open={!!currentQuestion} onOpenChange={(open) => !open && handleClose()}>
                <DialogContent className="max-w-5xl! min-h-[80vh] flex flex-col bg-blue-900 border-yellow-400 border-4 text-white">
                    {/* Back arrow button - top right, next to close X */}
                    <button
                        onClick={() => window.history.back()}
                        className="absolute top-4 right-12 rounded-sm opacity-70 transition-opacity hover:opacity-100 text-white"
                        title={t(language, 'back')}
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </button>
                    <DialogHeader>
                        <DialogTitle className="text-2xl text-yellow-400 font-display uppercase tracking-widest mb-[-15px]">
                            {category.title} - {currencySymbol}{question.points}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="flex-1 flex flex-col items-center justify-center w-full py-4 gap-6">
                        {!showAnswer ? (
                            <>
                                {/* Image container with reveal effect */}
                                <div className="relative w-full max-w-2xl flex items-center justify-center">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img 
                                        src={question.imageUrl} 
                                        alt="Question" 
                                        className="max-w-full max-h-[55vh] w-auto h-auto object-contain"
                                        style={{
                                            clipPath: `inset(${100 - revealPercent}% 0 0 0)`,
                                        }}
                                    />
                                    
                                    {/* Reveal percentage indicator */}
                                    <div className="absolute top-4 right-4 bg-black/70 text-white px-3 py-1 rounded-full text-sm font-bold">
                                        {revealPercent}%
                                    </div>
                                </div>

                                {/* Slider */}
                                <div className="w-full max-w-2xl px-4">
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        value={revealPercent}
                                        onChange={(e) => setRevealPercent(Number(e.target.value))}
                                        className="w-full h-4 bg-blue-800 rounded-lg appearance-none cursor-pointer slider-thumb"
                                        style={{
                                            background: `linear-gradient(to right, #facc15 0%, #facc15 ${revealPercent}%, #1e40af ${revealPercent}%, #1e40af 100%)`
                                        }}
                                    />
                                </div>
                            </>
                        ) : (
                            /* Answer section - replaces the image */
                            <div className="text-4xl md:text-6xl font-bold font-display text-center leading-tight shadow-black drop-shadow-md">
                                {question.answer}
                            </div>
                        )}
                    </div>

                    <DialogFooter className="w-full flex-col gap-4 mt-auto pb-4">
                        {!showAnswer ? (
                            <div className="flex justify-center">
                                <Button 
                                    onClick={() => setShowAnswer(true)} 
                                    className="bg-yellow-400 text-blue-900 hover:bg-yellow-500 font-bold text-xl px-8 py-6"
                                >
                                    {t(language, 'revealAnswer')}
                                </Button>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-3 gap-4 w-full">
                                    {teams.map(team => (
                                        <div key={team.id} className="flex flex-col gap-2 p-3 bg-black/20 rounded-lg">
                                            <div className="text-center text-2xl font-bold font-display">{team.name}</div>
                                            <div className="text-center text-3xl text-yellow-400 font-bold relative">
                                                {currencySymbol}{team.score}
                                                {scoreChanges[team.id] && (
                                                    <span className={cn(
                                                        "absolute left-full ml-2 text-4xl font-bold animate-in fade-in slide-in-from-right-2 duration-500",
                                                        scoreChanges[team.id] > 0 ? "text-green-400" : "text-red-400"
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
                                <div className="flex justify-center">
                                    <Button variant="secondary" onClick={handleClose}>
                                        {t(language, 'closeQuestion')}
                                    </Button>
                                </div>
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
                        <div className="flex justify-center gap-4">
                            {isImageQuestion ? (
                                <Button 
                                    onClick={() => setShowImageReveal(true)} 
                                    className="bg-yellow-400 text-blue-900 hover:bg-yellow-500 font-bold text-xl px-8 py-6"
                                >
                                    <Image className="w-6 h-6 mr-2" /> {t(language, 'goToImage')}
                                </Button>
                            ) : (
                                <Button onClick={() => setShowAnswer(true)} className="bg-yellow-400 text-blue-900 hover:bg-yellow-500 font-bold text-xl px-8 py-6">
                                    {t(language, 'showAnswer')}
                                </Button>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-3 gap-4 w-full">
                                {teams.map(team => (
                                    <div key={team.id} className="flex flex-col gap-2 p-3 bg-black/20 rounded-lg">
                                        <div className="text-center text-2xl font-bold font-display">{team.name}</div>
                                        <div className="text-center text-3xl text-yellow-400 font-bold relative">
                                            {currencySymbol}{team.score}
                                            {scoreChanges[team.id] && (
                                                <span className={cn(
                                                    "absolute left-full ml-2 text-4xl font-bold animate-in fade-in slide-in-from-right-2 duration-500",
                                                    scoreChanges[team.id] > 0 ? "text-green-400" : "text-red-400"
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
                            <div className="flex justify-center">
                                <Button variant="secondary" onClick={handleClose}>
                                    {t(language, 'closeQuestion')}
                                </Button>
                            </div>
                        </>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
