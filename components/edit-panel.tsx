"use client";

import { useGameStore, hasUnsavedChanges } from "@/store/game-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { Language, t } from "@/lib/translations";
import { saveImage, deleteImage, generateImageKey, isIdbUrl, getImage } from "@/lib/image-store";
import { useResolvedImageUrl } from "@/hooks/use-resolved-image-url";
import { fileToDataUrl } from "@/lib/image-convert";
import { Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import type { GameConfig } from "@/store/game-store";

/** Small subcomponent so we can use the useResolvedImageUrl hook inside a .map() */
function SoundPreview({ soundUrl, onRemove }: { soundUrl: string; onRemove: () => void }) {
    const resolvedUrl = useResolvedImageUrl(soundUrl);
    if (!resolvedUrl) return null;
    return (
        <div className="relative flex items-center gap-2 pr-6">
            <audio src={resolvedUrl} controls className="w-full h-9" />
            <button
                onClick={onRemove}
                className="absolute top-1/2 -translate-y-1/2 right-0 bg-destructive text-destructive-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-destructive/80 transition-colors"
            >
                ×
            </button>
        </div>
    );
}

/** Small subcomponent so we can use the useResolvedImageUrl hook inside a .map() */
function ImagePreview({ imageUrl, onRemove }: { imageUrl: string; onRemove: () => void }) {
    const resolvedUrl = useResolvedImageUrl(imageUrl);
    if (!resolvedUrl) return null;
    return (
        <div className="relative inline-block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={resolvedUrl}
                alt="Preview"
                className="max-h-32 max-w-full rounded-md border border-border object-contain"
            />
            <button
                onClick={onRemove}
                className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-destructive/80 transition-colors"
            >
                ×
            </button>
        </div>
    );
}

export function EditPanel() {
    const {
        categories,
        updateCategoryTitle,
        updateQuestion,
        reorderQuestion,
        reorderCategory,
        addCategory,
        removeCategory,
        isEditMode,
        setEditMode,
        currencySymbol,
        setCurrencySymbol,
        finalCategory,
        finalQuestion,
        finalAnswer,
        setFinalRoundData,
        savedGames,
        saveGame,
        loadGame,
        deleteGame,
        importGame,
        lastSavedHash,
        language,
        gameTitle,
        setGameTitle
    } = useGameStore();

    const [width, setWidth] = useState(384);
    const [isResizing, setIsResizing] = useState(false);
    const [saveName, setSaveName] = useState("");
    const [feedback, setFeedback] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [recentlySaved, setRecentlySaved] = useState<string | null>(null);
    const [deletingGame, setDeletingGame] = useState<string | null>(null);
    const [sortBy, setSortBy] = useState<'date' | 'name'>('date');
    const [dragOverQuestionId, setDragOverQuestionId] = useState<string | null>(null);
    const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({
        'save-restore': false,
        'categories': false,
        'questions': false,
        'final': false
    });
    const fileInputRef = useRef<HTMLInputElement>(null);
    const sidebarRef = useRef<HTMLDivElement>(null);
    const [dragFromIndex, setDragFromIndex] = useState<number | null>(null);
    const [dragCategoryId, setDragCategoryId] = useState<string | null>(null);
    const [dragCatFromIndex, setDragCatFromIndex] = useState<number | null>(null);
    const [pendingConfirm, setPendingConfirm] = useState<(() => void) | null>(null);

    const confirmIfUnsaved = (action: () => void) => {
        if (hasUnsavedChanges({ categories, currencySymbol, finalCategory, finalQuestion, finalAnswer, lastSavedHash })) {
            setPendingConfirm(() => action);
            return;
        }
        action();
    };

    const toggleSection = (id: string) => {
        setCollapsedSections(prev => ({ ...prev, [id]: !prev[id] }));
    };

    // Sync saveName with gameTitle
    useEffect(() => {
        setSaveName(gameTitle);
    }, [gameTitle]);

    const sortedGames = [...savedGames].sort((a, b) => {
        if (sortBy === 'date') {
            return (b.savedAt || 0) - (a.savedAt || 0);
        }
        return a.name.localeCompare(b.name);
    });

    const showFeedback = (message: string, type: 'success' | 'error' = 'success') => {
        setFeedback({ message, type });
        setTimeout(() => setFeedback(null), 3000);
    };

    const exportGame = async (game: any) => {
        try {
            const safeName = game.name.replace(/[\\/:*?"<>|]/g, '_').trim();
            const suggestedName = safeName.endsWith('.json') ? safeName : `${safeName}.json`;

            // Deep clone and resolve idb:// image URLs to embedded base64
            const exportData = JSON.parse(JSON.stringify(game));
            if (exportData.categories) {
                for (const cat of exportData.categories) {
                    for (const q of cat.questions) {
                        if (q.imageUrl && isIdbUrl(q.imageUrl)) {
                            const dataUrl = await getImage(q.imageUrl);
                            if (dataUrl) {
                                q.imageUrl = dataUrl;
                            }
                        }
                        if (q.soundUrl && isIdbUrl(q.soundUrl)) {
                            const dataUrl = await getImage(q.soundUrl);
                            if (dataUrl) {
                                q.soundUrl = dataUrl;
                            }
                        }
                    }
                }
            }

            const jsonString = JSON.stringify(exportData, null, 2);

            // Use blob download method (avoids File System Access API security warnings)
            const blob = new Blob([jsonString], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = suggestedName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            showFeedback(`Exported ${game.name}`);
        } catch (err) {
            console.error("Export failed", err);
            showFeedback("Failed to export game", "error");
        }
    };

    const applyImportedGame = async (config: GameConfig, fileName: string) => {
        // Extract embedded base64 images/sounds into IndexedDB
        for (const cat of config.categories) {
            for (const q of cat.questions) {
                if (q.imageUrl && q.imageUrl.startsWith('data:')) {
                    const key = generateImageKey();
                    await saveImage(key, q.imageUrl);
                    q.imageUrl = key;
                }
                if (q.soundUrl && q.soundUrl.startsWith('data:')) {
                    const key = generateImageKey();
                    await saveImage(key, q.soundUrl);
                    q.soundUrl = key;
                }
            }
        }

        loadGame(config);
        importGame(config);
        const nameFromFile = fileName.replace(/\.json$/i, '');
        setSaveName(nameFromFile);
        showFeedback("Game imported and loaded successfully!");
    };

    const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const config = JSON.parse(event.target?.result as string);
                if (config && config.categories && Array.isArray(config.categories)) {
                    confirmIfUnsaved(() => {
                        void applyImportedGame(config, file.name);
                    });
                } else {
                    showFeedback("Invalid game file format", "error");
                }
            } catch (err) {
                console.error("Failed to parse game file", err);
                showFeedback("Failed to parse game file", "error");
            }
        };
        reader.readAsText(file);
        e.target.value = "";
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!isResizing) return;
            const newWidth = window.innerWidth - e.clientX;
            // Allow any width above minimum, but ensure it doesn't go negative or too small
            if (newWidth >= 200) {
                setWidth(newWidth);
            }
        };

        const handleMouseUp = () => {
            setIsResizing(false);
        };

        if (isResizing) {
            document.addEventListener("mousemove", handleMouseMove);
            document.addEventListener("mouseup", handleMouseUp);
        } else {
            document.removeEventListener("mousemove", handleMouseMove);
            document.removeEventListener("mouseup", handleMouseUp);
        }

        return () => {
            document.removeEventListener("mousemove", handleMouseMove);
            document.removeEventListener("mouseup", handleMouseUp);
        };
    }, [isResizing]);

    if (!isEditMode) return null;

    return (
        <>
            {/* Backdrop overlay - click to close */}
            <div
                className="fixed inset-0 bg-black/20 z-40"
                onClick={() => setEditMode(false)}
            />
            <div
                ref={sidebarRef}
                className="fixed top-0 right-0 h-full bg-card border-l border-border shadow-xl p-4 overflow-y-auto z-50 transition-all duration-75 ease-linear"
                style={{ width: `${width}px` }}
            >
                <div
                    className="fixed top-0 left-0 w-1.5 h-screen cursor-w-resize hover:bg-primary/50 active:bg-primary z-[51]"
                    style={{ left: `calc(100vw - ${width}px)` }}
                    onMouseDown={() => setIsResizing(true)}
                >
                    <div className="fixed top-1/2 -translate-y-1/2 h-12 w-1 bg-border rounded-md hover:bg-primary/80" style={{ left: `calc(100vw - ${width}px + 2px)` }} />
                </div>

                <h2 className="text-2xl font-bold font-display mb-4 text-primary ml-2">Game Editor</h2>

                <div className="mb-4 ml-2">
                    <Label htmlFor="game-title" className="text-sm text-muted-foreground">{t(language, 'gameTitle')}</Label>
                    <Input
                        id="game-title"
                        value={gameTitle}
                        onChange={(e) => setGameTitle(e.target.value)}
                        placeholder="The Lyngs Quiz"
                        className="text-xl! font-bold mt-1"
                    />
                </div>

                <div className="space-y-6 ml-2">
                    <section className="bg-muted/30 p-2 rounded-lg border border-border/50">
                        <button
                            onClick={() => toggleSection('save-restore')}
                            className="w-full h-8 flex items-center justify-between font-bold px-1 hover:bg-accent/50 rounded-md transition-colors"
                        >
                            <div className="flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-save"><path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" /><path d="M7 3v4a1 1 0 0 0 1 1h7" /></svg>
                                {t(language, 'saveRestore')}
                            </div>
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn("transition-transform duration-200", collapsedSections['save-restore'] ? "-rotate-90" : "rotate-0")}><path d="m6 9 6 6 6-6" /></svg>
                        </button>
                        {!collapsedSections['save-restore'] && (
                            <div className="space-y-4 mt-3 px-1">
                                <div className="flex gap-2">
                                    <Input
                                        placeholder={t(language, 'gameName')}
                                        value={saveName}
                                        onChange={(e) => setSaveName(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && saveName.trim()) {
                                                const name = saveName.trim();
                                                saveGame(name);
                                                setRecentlySaved(name);
                                                setTimeout(() => setRecentlySaved(null), 3000);
                                            }
                                        }}
                                        className="h-9"
                                    />
                                    <Button
                                        size="sm"
                                        disabled={!saveName.trim()}
                                        onClick={() => {
                                            if (saveName.trim()) {
                                                const name = saveName.trim();
                                                saveGame(name);
                                                setRecentlySaved(name);
                                                setTimeout(() => setRecentlySaved(null), 3000);
                                            }
                                        }}
                                    >
                                        {t(language, 'save')}
                                    </Button>
                                </div>
                                <p className="text-xs text-muted-foreground -mt-2 px-1">
                                    {t(language, 'savesCurrentTemplateInfo')}
                                </p>

                                {feedback && (
                                    <div className={cn(
                                        "text-sm p-2 rounded-md text-center animate-in fade-in slide-in-from-top-1 duration-200",
                                        feedback.type === 'success' ? "bg-green-500/20 text-green-500 border border-green-500/50" : "bg-destructive/20 text-destructive border border-destructive/50"
                                    )}>
                                        {feedback.message}
                                    </div>
                                )}

                                {sortedGames.length > 0 && (
                                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                        <div className="flex items-center gap-2">
                                            <Label className="text-xs uppercase text-muted-foreground font-bold">{t(language, 'savedGames')}</Label>
                                            <button
                                                onClick={() => setSortBy(sortBy === 'date' ? 'name' : 'date')}
                                                className={cn(
                                                    "p-1 rounded-md transition-colors border border-transparent",
                                                    sortBy === 'name' ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted"
                                                )}
                                                title={sortBy === 'name' ? "Sorted Alphabetically" : "Sort Alphabetically"}
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-arrow-down-a-z"><path d="m3 16 4 4 4-4" /><path d="M7 20V4" /><path d="M15 4h5l-5 6h5" /><path d="M15 20v-3.5a2.5 2.5 0 0 1 5 0V20" /><path d="M15 18h5" /></svg>
                                            </button>
                                        </div>
                                        {sortedGames.map((game) => (
                                            <div
                                                key={game.name}
                                                className={cn(
                                                    "flex items-center justify-between p-2 rounded-md border text-sm min-h-10 transition-all duration-500",
                                                    recentlySaved === game.name
                                                        ? "bg-green-500/20 border-green-500 shadow-[0_0_10px_rgba(34,197,94,0.3)]"
                                                        : deletingGame === game.name
                                                            ? "bg-destructive/10 border-destructive shadow-[0_0_10px_rgba(239,68,68,0.2)]"
                                                            : "bg-card border-border"
                                                )}
                                            >
                                                {deletingGame === game.name ? (
                                                    <div className="flex items-center justify-between w-full animate-in fade-in slide-in-from-right-2 duration-300">
                                                        <span className="font-bold text-destructive text-sm">{t(language, 'areYouSure')}</span>
                                                        <div className="flex items-center gap-3">
                                                            <button
                                                                className="text-xs! text-muted-foreground hover:text-foreground underline underline-offset-2"
                                                                onClick={() => setDeletingGame(null)}
                                                            >
                                                                {t(language, 'cancel')}
                                                            </button>
                                                            <Button
                                                                size="sm"
                                                                variant="destructive"
                                                                className="h-7 px-3 text-xs! font-bold"
                                                                onClick={() => {
                                                                    deleteGame(game.name);
                                                                    setDeletingGame(null);
                                                                }}
                                                            >
                                                                {t(language, 'deleteForever')}
                                                            </Button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <div className="flex items-center gap-2 flex-1 min-w-0">
                                                            <span
                                                                className="truncate font-medium"
                                                                title={game.name}
                                                            >
                                                                {game.name}
                                                            </span>
                                                            {game.savedAt && (
                                                                <span className="text-xs text-muted-foreground/50 shrink-0">
                                                                    {new Date(game.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="flex gap-1 shrink-0">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-7 w-7 text-green-500"
                                                                title={t(language, 'restore')}
                                                                onClick={() => {
                                                                    confirmIfUnsaved(() => {
                                                                        loadGame(game);
                                                                        setSaveName(game.name);
                                                                        showFeedback(`Loaded "${game.name}"`);
                                                                    });
                                                                }}
                                                            >
                                                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-archive-restore"><rect width="20" height="5" x="2" y="3" rx="1" /><path d="M4 8v11a2 2 0 0 0 2 2h2" /><path d="M20 8v11a2 2 0 0 1-2 2h-2" /><path d="m9 15 3-3 3 3" /><path d="M12 12v9" /></svg>
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-7 w-7 text-blue-500"
                                                                title={t(language, 'export')}
                                                                onClick={() => exportGame(game)}
                                                            >
                                                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" x2="12" y1="15" y2="3" /></svg>
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-7 w-7 text-destructive"
                                                                title={t(language, 'delete')}
                                                                onClick={() => setDeletingGame(game.name)}
                                                            >
                                                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
                                                            </Button>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="pt-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="w-full text-sm! hover:text-foreground"
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" x2="12" y1="3" y2="15" /></svg>
                                        {t(language, 'importFromFile')}
                                    </Button>
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        className="hidden"
                                        accept=".json"
                                        onChange={handleImport}
                                    />
                                </div>
                            </div>
                        )}
                    </section>

                    <div className="grid w-full items-center gap-1.5 ml-0">
                        <Label htmlFor="editor-currency-symbol" className="text-sm text-muted-foreground">{t(language, 'currencySymbol')}</Label>
                        <Input
                            id="editor-currency-symbol"
                            value={currencySymbol}
                            onChange={(e) => setCurrencySymbol(e.target.value)}
                            className="w-20 h-9"
                            placeholder="$"
                        />
                    </div>

                    <section className="bg-muted/10 p-2 rounded-lg border border-border/30">
                        <button
                            onClick={() => toggleSection('categories')}
                            className="w-full h-8 flex items-center justify-between font-bold px-1 hover:bg-accent/50 rounded-md transition-colors"
                        >
                            {t(language, 'categories')}
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn("transition-transform duration-200", collapsedSections['categories'] ? "-rotate-90" : "rotate-0")}><path d="m6 9 6 6 6-6" /></svg>
                        </button>
                        {!collapsedSections['categories'] && (
                            <div className="space-y-2 mt-3 px-1">
                                {categories.map((cat, index) => (
                                    <div
                                        key={cat.id}
                                        className={cn(
                                            "grid w-full items-center gap-1.5 p-2 rounded-lg border border-transparent transition-all duration-150",
                                            dragCatFromIndex === index
                                                ? "opacity-40"
                                                : ""
                                        )}
                                        draggable
                                        onDragStart={(e) => {
                                            setDragCatFromIndex(index);
                                            e.dataTransfer.effectAllowed = 'move';
                                            e.dataTransfer.setData('text/plain', `cat-${index}`);
                                        }}
                                        onDragOver={(e) => {
                                            e.preventDefault();
                                            e.dataTransfer.dropEffect = 'move';
                                            if (dragCatFromIndex !== null && dragCatFromIndex !== index) {
                                                reorderCategory(dragCatFromIndex, index);
                                                setDragCatFromIndex(index);
                                            }
                                        }}
                                        onDrop={(e) => {
                                            e.preventDefault();
                                            setDragCatFromIndex(null);
                                        }}
                                        onDragEnd={() => {
                                            setDragCatFromIndex(null);
                                        }}
                                    >
                                        <div className="flex items-center gap-2">
                                            <div
                                                className="cursor-grab active:cursor-grabbing text-muted-foreground/50 hover:text-muted-foreground transition-colors select-none shrink-0"
                                                title="Drag to reorder"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/></svg>
                                            </div>
                                            <Label htmlFor={`cat-${cat.id}`} className="text-lg flex-1">{t(language, 'category')} {index + 1}</Label>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon-sm"
                                                onClick={() => removeCategory(cat.id)}
                                                disabled={categories.length <= 1}
                                                className="text-muted-foreground hover:text-destructive shrink-0"
                                                title={t(language, 'removeCategory')}
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        </div>
                                        <Input
                                            id={`cat-${cat.id}`}
                                            value={cat.title}
                                            onChange={(e) => updateCategoryTitle(cat.id, e.target.value)}
                                            placeholder={t(language, 'categoryPlaceholder')}
                                            className="text-lg!"
                                        />
                                    </div>
                                ))}
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={addCategory}
                                    disabled={categories.length >= 8}
                                    className="w-full mt-2"
                                >
                                    <Plus className="size-4" />
                                    {t(language, 'addCategory')}
                                </Button>
                            </div>
                        )}
                    </section>

                    <section className="bg-muted/10 p-2 rounded-lg border border-border/30">
                        <button
                            onClick={() => toggleSection('questions')}
                            className="w-full h-8 flex items-center justify-between font-bold px-1 hover:bg-accent/50 rounded-md transition-colors"
                        >
                            {t(language, 'questions')}
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn("transition-transform duration-200", collapsedSections['questions'] ? "-rotate-90" : "rotate-0")}><path d="m6 9 6 6 6-6" /></svg>
                        </button>
                        {!collapsedSections['questions'] && (
                            <div className="mt-3">
                                <Tabs defaultValue={categories[0].id}>
                                    <TabsList className="w-full flex h-auto p-1">
                                        {categories.map(cat => (
                                            <TabsTrigger
                                                key={cat.id}
                                                value={cat.id}
                                                className="flex-1 min-w-0 text-sm px-2 truncate"
                                                title={cat.title}
                                            >
                                                <span className="truncate w-full block">{cat.title}</span>
                                            </TabsTrigger>
                                        ))}
                                    </TabsList>
                                    {categories.map(cat => (
                                        <TabsContent key={cat.id} value={cat.id} className="space-y-6 pt-4">
                                            {cat.questions.map((q, qIndex) => (
                                                <Card
                                                    key={q.id}
                                                    className={cn(
                                                        "p-3 transition-all duration-150",
                                                        dragFromIndex === qIndex && dragCategoryId === cat.id
                                                            ? "opacity-40"
                                                            : ""
                                                    )}
                                                    draggable
                                                    onDragStart={(e) => {
                                                        setDragFromIndex(qIndex);
                                                        setDragCategoryId(cat.id);
                                                        e.dataTransfer.effectAllowed = 'move';
                                                        e.dataTransfer.setData('text/plain', String(qIndex));
                                                    }}
                                                    onDragOver={(e) => {
                                                        e.preventDefault();
                                                        e.dataTransfer.dropEffect = 'move';
                                                        if (dragFromIndex !== null && dragCategoryId === cat.id && dragFromIndex !== qIndex) {
                                                            reorderQuestion(cat.id, dragFromIndex, qIndex);
                                                            setDragFromIndex(qIndex);
                                                        }
                                                    }}
                                                    onDrop={(e) => {
                                                        e.preventDefault();
                                                        setDragFromIndex(null);
                                                        setDragCategoryId(null);
                                                    }}
                                                    onDragEnd={() => {
                                                        setDragFromIndex(null);
                                                        setDragCategoryId(null);
                                                    }}
                                                >
                                                    <div className="space-y-2 mb-2">
                                                        <div className="flex items-center gap-2">
                                                            <div
                                                                className="cursor-grab active:cursor-grabbing text-muted-foreground/50 hover:text-muted-foreground transition-colors select-none"
                                                                title="Drag to reorder"
                                                            >
                                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/></svg>
                                                            </div>
                                                            <div className="font-bold text-base text-muted-foreground">{currencySymbol}{q.points}</div>
                                                        </div>
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <Label className="text-sm text-muted-foreground">{t(language, 'questionType')}:</Label>
                                                            <div className="flex gap-1">
                                                                <button
                                                                    onClick={() => updateQuestion(cat.id, q.id, { questionType: 'text' })}
                                                                    className={cn(
                                                                        "px-2 py-1 text-xs rounded-md transition-colors",
                                                                        (!q.questionType || q.questionType === 'text')
                                                                            ? "bg-primary text-primary-foreground"
                                                                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                                                                    )}
                                                                >
                                                                    {t(language, 'textQuestion')}
                                                                </button>
                                                                <button
                                                                    onClick={() => updateQuestion(cat.id, q.id, { questionType: 'image', gradualReveal: true })}
                                                                    className={cn(
                                                                        "px-2 py-1 text-xs rounded-md transition-colors",
                                                                        q.questionType === 'image'
                                                                            ? "bg-primary text-primary-foreground"
                                                                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                                                                    )}
                                                                >
                                                                    {t(language, 'imageQuestion')}
                                                                </button>
                                                                <button
                                                                    onClick={() => updateQuestion(cat.id, q.id, { questionType: 'phrase', phraseWordCount: q.phraseWordCount || 4, phraseWords: q.phraseWords || Array(q.phraseWordCount || 4).fill('') })}
                                                                    className={cn(
                                                                        "px-2 py-1 text-xs rounded-md transition-colors",
                                                                        q.questionType === 'phrase'
                                                                            ? "bg-primary text-primary-foreground"
                                                                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                                                                    )}
                                                                >
                                                                    {t(language, 'phraseQuestion')}
                                                                </button>
                                                                <button
                                                                    onClick={() => updateQuestion(cat.id, q.id, { questionType: 'sound' })}
                                                                    className={cn(
                                                                        "px-2 py-1 text-xs rounded-md transition-colors",
                                                                        q.questionType === 'sound'
                                                                            ? "bg-primary text-primary-foreground"
                                                                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                                                                    )}
                                                                >
                                                                    {t(language, 'soundQuestion')}
                                                                </button>
                                                                <button
                                                                    onClick={() => updateQuestion(cat.id, q.id, { questionType: 'lyrics', progressiveClues: false })}
                                                                    className={cn(
                                                                        "px-2 py-1 text-xs rounded-md transition-colors",
                                                                        q.questionType === 'lyrics'
                                                                            ? "bg-primary text-primary-foreground"
                                                                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                                                                    )}
                                                                >
                                                                    {t(language, 'lyricsQuestion')}
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    {/* Progressive clues checkbox for text questions */}
                                                    {(!q.questionType || q.questionType === 'text') && (
                                                        <div className="flex items-center gap-2 mb-[-6px]">
                                                            <label className="flex items-center gap-2 cursor-pointer">
                                                                <Checkbox
                                                                    checked={q.progressiveClues ?? false}
                                                                    onCheckedChange={(checked) => updateQuestion(cat.id, q.id, { progressiveClues: !!checked, clues: !!checked ? (q.clues && q.clues.length === 5 ? q.clues : ['', '', '', '', '']) : undefined })}
                                                                />
                                                                <span className="text-sm text-muted-foreground">{t(language, 'progressiveClues')}</span>
                                                            </label>
                                                        </div>
                                                    )}
                                                    {q.questionType !== 'phrase' && (
                                                        <div className="space-y-1 mb-[-6px]">
                                                            <Label className="text-lg">{q.progressiveClues ? t(language, 'clueIntroLabel') : t(language, 'question')}</Label>
                                                            <Textarea
                                                                value={q.question}
                                                                onChange={(e) => updateQuestion(cat.id, q.id, { question: e.target.value })}
                                                                placeholder={q.progressiveClues ? [t(language, 'progressiveCluesIntro1'), t(language, 'progressiveCluesIntro2')].filter(Boolean).join(' ') : t(language, 'questionPlaceholder')}
                                                                className="min-h-[30px] text-lg!"
                                                            />
                                                        </div>
                                                    )}
                                                    {/* Clue inputs when progressive clues is enabled */}
                                                    {q.progressiveClues && (
                                                        <div className="space-y-2 mb-[-6px] rounded-lg p-2 border border-border/50 bg-muted/10">
                                                            {[0, 1, 2, 3, 4].map((i) => (
                                                                <div key={i} className="space-y-0.5">
                                                                    <Label className="text-sm text-muted-foreground">{t(language, 'clue')} {i + 1}</Label>
                                                                    <Textarea
                                                                        value={(q.clues || [])[i] || ''}
                                                                        onChange={(e) => {
                                                                            const newClues = [...(q.clues || ['', '', '', '', ''])];
                                                                            newClues[i] = e.target.value;
                                                                            updateQuestion(cat.id, q.id, { clues: newClues });
                                                                        }}
                                                                        placeholder={`${t(language, 'clue')} ${i + 1}...`}
                                                                        className="min-h-[30px] text-base!"
                                                                    />
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                    {q.questionType === 'image' && (
                                                        <div
                                                            className={cn(
                                                                "space-y-2 mb-[-6px] rounded-lg p-2 border-2 border-dashed transition-colors",
                                                                dragOverQuestionId === q.id
                                                                    ? "border-primary bg-primary/10"
                                                                    : q.imageUrl
                                                                        ? "border-border/50"
                                                                        : "border-muted-foreground/30"
                                                            )}
                                                            onDragOver={(e) => {
                                                                if (dragFromIndex !== null) return;
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                            }}
                                                            onDragEnter={(e) => {
                                                                if (dragFromIndex !== null) return;
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                                setDragOverQuestionId(q.id);
                                                            }}
                                                            onDragLeave={(e) => {
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                                                                    setDragOverQuestionId(null);
                                                                }
                                                            }}
                                                            onDrop={async (e) => {
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                                setDragOverQuestionId(null);
                                                                const file = e.dataTransfer.files?.[0];
                                                                if (file && (file.type.startsWith('image/') || file.name.match(/\.(heic|heif)$/i))) {
                                                                    try {
                                                                        const dataUrl = await fileToDataUrl(file);
                                                                        const key = generateImageKey();
                                                                        await saveImage(key, dataUrl);
                                                                        updateQuestion(cat.id, q.id, { imageUrl: key });
                                                                    } catch (err) {
                                                                        console.error('[ImageUpload] Failed to process image:', err);
                                                                    }
                                                                }
                                                            }}
                                                        >
                                                            {/* Image preview */}
                                                            {q.imageUrl && (
                                                                <ImagePreview
                                                                    imageUrl={q.imageUrl}
                                                                    onRemove={() => {
                                                                        if (isIdbUrl(q.imageUrl)) {
                                                                            deleteImage(q.imageUrl!);
                                                                        }
                                                                        updateQuestion(cat.id, q.id, { imageUrl: '' });
                                                                    }}
                                                                />
                                                            )}
                                                            {/* Drop hint + upload button */}
                                                            <div className="flex flex-col items-center gap-1 py-1">
                                                                <p className="text-xs text-muted-foreground">{t(language, 'dropImageHere')}</p>
                                                                <Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    className="text-sm!"
                                                                    onClick={() => {
                                                                        const input = document.createElement('input');
                                                                        input.type = 'file';
                                                                        input.accept = 'image/*,.heic,.heif';
                                                                        input.onchange = async (e) => {
                                                                            const file = (e.target as HTMLInputElement).files?.[0];
                                                                            if (!file) return;
                                                                            try {
                                                                                const dataUrl = await fileToDataUrl(file);
                                                                                const key = generateImageKey();
                                                                                await saveImage(key, dataUrl);
                                                                                updateQuestion(cat.id, q.id, { imageUrl: key });
                                                                            } catch (err) {
                                                                                console.error('[ImageUpload] Failed to process image:', err);
                                                                            }
                                                                        };
                                                                        input.click();
                                                                    }}
                                                                >
                                                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" x2="12" y1="3" y2="15" /></svg>
                                                                    {t(language, 'uploadImage')}
                                                                </Button>
                                                                <span className="text-xs text-muted-foreground">{t(language, 'orPasteUrl')}:</span>
                                                            </div>
                                                            {/* URL input fallback */}
                                                            <Input
                                                                value={(q.imageUrl?.startsWith('data:') || isIdbUrl(q.imageUrl)) ? '' : (q.imageUrl || '')}
                                                                onChange={(e) => updateQuestion(cat.id, q.id, { imageUrl: e.target.value })}
                                                                placeholder="https://example.com/image.jpg"
                                                                className="text-sm!"
                                                            />
                                                            {/* Gradual reveal checkbox + direction */}
                                                            <div className="flex items-center gap-3">
                                                                <label className="flex items-center gap-2 cursor-pointer">
                                                                    <Checkbox
                                                                        checked={q.gradualReveal ?? false}
                                                                        onCheckedChange={(checked) => updateQuestion(cat.id, q.id, { gradualReveal: !!checked })}
                                                                    />
                                                                    <span className="text-sm text-muted-foreground">{t(language, 'revealGradually')}</span>
                                                                </label>
                                                                {q.gradualReveal && (
                                                                    <select
                                                                        value={q.revealDirection ?? 'left-to-right'}
                                                                        onChange={(e) => updateQuestion(cat.id, q.id, { revealDirection: e.target.value as import('@/store/game-store').RevealDirection })}
                                                                        className="text-xs bg-background border border-border rounded-md px-1.5 py-1 text-foreground"
                                                                    >
                                                                        <option value="left-to-right">→ (left to right)</option>
                                                                        <option value="top-to-bottom">↓ (top to bottom)</option>
                                                                        <option value="right-to-left">← (right to left)</option>
                                                                        <option value="bottom-to-top">↑ (bottom to top)</option>
                                                                    </select>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {/* Sound question inputs */}
                                                    {q.questionType === 'sound' && (
                                                        <div
                                                            className={cn(
                                                                "space-y-2 mb-[-6px] rounded-lg p-2 border-2 border-dashed transition-colors",
                                                                dragOverQuestionId === q.id
                                                                    ? "border-primary bg-primary/10"
                                                                    : q.soundUrl
                                                                        ? "border-border/50"
                                                                        : "border-muted-foreground/30"
                                                            )}
                                                            onDragOver={(e) => {
                                                                if (dragFromIndex !== null) return;
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                            }}
                                                            onDragEnter={(e) => {
                                                                if (dragFromIndex !== null) return;
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                                setDragOverQuestionId(q.id);
                                                            }}
                                                            onDragLeave={(e) => {
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                                                                    setDragOverQuestionId(null);
                                                                }
                                                            }}
                                                            onDrop={async (e) => {
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                                setDragOverQuestionId(null);
                                                                const file = e.dataTransfer.files?.[0];
                                                                if (file && file.type.startsWith('audio/')) {
                                                                    try {
                                                                        const dataUrl = await fileToDataUrl(file);
                                                                        const key = generateImageKey();
                                                                        await saveImage(key, dataUrl);
                                                                        updateQuestion(cat.id, q.id, { soundUrl: key });
                                                                    } catch (err) {
                                                                        console.error('[SoundUpload] Failed to process audio:', err);
                                                                    }
                                                                }
                                                            }}
                                                        >
                                                            {/* Sound preview */}
                                                            {q.soundUrl && (
                                                                <SoundPreview
                                                                    soundUrl={q.soundUrl}
                                                                    onRemove={() => {
                                                                        if (isIdbUrl(q.soundUrl)) {
                                                                            deleteImage(q.soundUrl!);
                                                                        }
                                                                        updateQuestion(cat.id, q.id, { soundUrl: '' });
                                                                    }}
                                                                />
                                                            )}
                                                            {/* Drop hint + upload button */}
                                                            <div className="flex flex-col items-center gap-1 py-1">
                                                                <p className="text-xs text-muted-foreground">{t(language, 'dropSoundHere')}</p>
                                                                <Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    className="text-sm!"
                                                                    onClick={() => {
                                                                        const input = document.createElement('input');
                                                                        input.type = 'file';
                                                                        input.accept = 'audio/*';
                                                                        input.onchange = async (e) => {
                                                                            const file = (e.target as HTMLInputElement).files?.[0];
                                                                            if (!file) return;
                                                                            try {
                                                                                const dataUrl = await fileToDataUrl(file);
                                                                                const key = generateImageKey();
                                                                                await saveImage(key, dataUrl);
                                                                                updateQuestion(cat.id, q.id, { soundUrl: key });
                                                                            } catch (err) {
                                                                                console.error('[SoundUpload] Failed to process audio:', err);
                                                                            }
                                                                        };
                                                                        input.click();
                                                                    }}
                                                                >
                                                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-1"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" x2="12" y1="3" y2="15" /></svg>
                                                                    {t(language, 'uploadSound')}
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    )}
                                                    {/* Lyrics question input */}
                                                    {q.questionType === 'lyrics' && (
                                                        <div className="space-y-1 mb-[-6px] rounded-lg p-2 border border-border/50 bg-muted/10">
                                                            <Label className="text-sm text-muted-foreground">
                                                                {t(language, 'lyricsLabel')}
                                                                {q.lyrics?.trim() ? ` · ${q.lyrics.split('\n').filter(l => l.trim()).length}` : ''}
                                                            </Label>
                                                            <Textarea
                                                                value={q.lyrics || ''}
                                                                onChange={(e) => updateQuestion(cat.id, q.id, { lyrics: e.target.value })}
                                                                placeholder={t(language, 'lyricsPlaceholder')}
                                                                className="min-h-[200px] text-base! leading-snug"
                                                            />
                                                        </div>
                                                    )}
                                                    {/* Phrase question inputs */}
                                                    {q.questionType === 'phrase' && (
                                                        <div className="space-y-2 mb-[-6px] rounded-lg p-2 border border-border/50 bg-muted/10">
                                                            <div className="space-y-0.5">
                                                                <Label className="text-sm text-muted-foreground">{t(language, 'phraseIntroLabel')}</Label>
                                                                <Textarea
                                                                    value={q.phraseIntro || ''}
                                                                    onChange={(e) => updateQuestion(cat.id, q.id, { phraseIntro: e.target.value })}
                                                                    placeholder={[t(language, 'phraseIntro1'), t(language, 'phraseIntro2')].filter(Boolean).join(' ')}
                                                                    className="min-h-[30px] text-base!"
                                                                />
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <Label className="text-sm text-muted-foreground">{t(language, 'phraseWordCount')}:</Label>
                                                                <select
                                                                    value={q.phraseWordCount || 4}
                                                                    onChange={(e) => {
                                                                        const count = Number(e.target.value);
                                                                        const currentWords = q.phraseWords || [];
                                                                        const newWords = Array.from({ length: count }, (_, i) => currentWords[i] || '');
                                                                        updateQuestion(cat.id, q.id, { phraseWordCount: count, phraseWords: newWords });
                                                                    }}
                                                                    className="text-xs bg-background border border-border rounded-md px-1.5 py-1 text-foreground"
                                                                >
                                                                    {[2, 3, 4, 5, 6, 7, 8].map(n => (
                                                                        <option key={n} value={n}>{n}</option>
                                                                    ))}
                                                                </select>
                                                            </div>
                                                            {Array.from({ length: q.phraseWordCount || 4 }).map((_, i) => (
                                                                <div key={i} className="space-y-0.5">
                                                                    <Label className="text-sm text-muted-foreground">{t(language, 'phraseWord')} {i + 1}</Label>
                                                                    <Input
                                                                        value={(q.phraseWords || [])[i] || ''}
                                                                        onChange={(e) => {
                                                                            const newWords = [...(q.phraseWords || Array(q.phraseWordCount || 4).fill(''))];
                                                                            newWords[i] = e.target.value;
                                                                            updateQuestion(cat.id, q.id, { phraseWords: newWords });
                                                                        }}
                                                                        placeholder={`${t(language, 'phraseWord')} ${i + 1}...`}
                                                                        className="text-base!"
                                                                    />
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                    <div className="space-y-1">
                                                        <Label className="text-lg">{t(language, 'answer')}</Label>
                                                        <Textarea
                                                            value={q.answer}
                                                            onChange={(e) => updateQuestion(cat.id, q.id, { answer: e.target.value })}
                                                            placeholder={t(language, 'answerPlaceholder')}
                                                            className="min-h-[30px] text-lg!"
                                                        />
                                                    </div>
                                                </Card>
                                            ))}
                                        </TabsContent>
                                    ))}
                                </Tabs>
                            </div>
                        )}
                    </section>

                    <section className="bg-muted/20 p-2 rounded-lg border border-border/40 pb-4">
                        <button
                            onClick={() => toggleSection('final')}
                            className="w-full h-8 flex items-center justify-between font-bold px-1 hover:bg-accent/50 rounded-md transition-colors"
                        >
                            {t(language, 'finalRound')}
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn("transition-transform duration-200", collapsedSections['final'] ? "-rotate-90" : "rotate-0")}><path d="m6 9 6 6 6-6" /></svg>
                        </button>
                        {!collapsedSections['final'] && (
                            <div className="space-y-4 mt-3 px-1">
                                <div className="grid w-full items-center gap-1.5">
                                    <Label htmlFor="final-cat" className="text-lg">{t(language, 'category')}</Label>
                                    <Input
                                        id="final-cat"
                                        value={finalCategory}
                                        onChange={(e) => setFinalRoundData(e.target.value, finalQuestion, finalAnswer)}
                                        placeholder={t(language, 'finalCategoryPlaceholder')}
                                        className="text-lg!"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="final-q" className="text-lg">{t(language, 'question')}</Label>
                                    <Textarea
                                        id="final-q"
                                        value={finalQuestion}
                                        onChange={(e) => setFinalRoundData(finalCategory, e.target.value, finalAnswer)}
                                        placeholder={t(language, 'finalQuestionPlaceholder')}
                                        className="min-h-[60px] text-lg!"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="final-a" className="text-lg">{t(language, 'answer')}</Label>
                                    <Textarea
                                        id="final-a"
                                        value={finalAnswer}
                                        onChange={(e) => setFinalRoundData(finalCategory, finalQuestion, e.target.value)}
                                        placeholder={t(language, 'finalAnswerPlaceholder')}
                                        className="min-h-[60px] text-lg!"
                                    />
                                </div>
                            </div>
                        )}
                    </section>
                </div>
            </div>

            <ConfirmDialog
                open={pendingConfirm !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingConfirm(null);
                }}
                title={t(language, 'loadGame')}
                description={t(language, 'unsavedChangesWarning')}
                confirmLabel={t(language, 'confirm')}
                cancelLabel={t(language, 'cancel')}
                destructive
                onConfirm={() => {
                    const action = pendingConfirm;
                    setPendingConfirm(null);
                    action?.();
                }}
            />
        </>
    );
}
