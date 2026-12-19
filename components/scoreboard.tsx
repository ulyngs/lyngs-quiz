"use client";

import { useGameStore } from "@/store/game-store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Edit2 } from "lucide-react";
import { useRef, useCallback } from "react";

export function Scoreboard() {
    const { teams, updateTeamName, updateTeamScore, isScoreEditMode, currencySymbol } = useGameStore();
    const headingRefs = useRef<Record<string, HTMLHeadingElement | null>>({});

    const handleClick = useCallback((teamId: string) => {
        const el = headingRefs.current[teamId];
        if (!el) return;
        el.contentEditable = "true";
        el.classList.remove("truncate", "select-none");
        el.focus();
        // Select all text
        const range = document.createRange();
        range.selectNodeContents(el);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
    }, []);

    const handleBlur = useCallback((teamId: string) => {
        const el = headingRefs.current[teamId];
        if (!el) return;
        const newName = el.textContent?.trim() || "";
        if (newName) {
            updateTeamName(teamId, newName);
        }
        el.contentEditable = "false";
        el.classList.add("truncate", "select-none");
    }, [updateTeamName]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent, teamId: string) => {
        if (e.key === "Enter") {
            e.preventDefault();
            headingRefs.current[teamId]?.blur();
        }
        if (e.key === "Tab") {
            e.preventDefault();
            // Save current name
            const el = headingRefs.current[teamId];
            if (el) {
                const newName = el.textContent?.trim() || "";
                if (newName) updateTeamName(teamId, newName);
                el.contentEditable = "false";
                el.classList.add("truncate", "select-none");
            }
            // Find next team
            const currentIndex = teams.findIndex(t => t.id === teamId);
            const nextIndex = e.shiftKey
                ? (currentIndex - 1 + teams.length) % teams.length
                : (currentIndex + 1) % teams.length;
            const nextTeam = teams[nextIndex];
            if (nextTeam) {
                handleClick(nextTeam.id);
            }
        }
        if (e.key === "Escape") {
            const el = headingRefs.current[teamId];
            if (el) {
                // Revert to original name
                const team = teams.find(t => t.id === teamId);
                if (team) el.textContent = team.name;
                el.contentEditable = "false";
                el.classList.add("truncate", "select-none");
            }
        }
    }, [teams, handleClick, updateTeamName]);

    return (
        <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-sm border-t border-white/10 p-4">
            <div className="max-w-7xl mx-auto flex justify-around items-end gap-4">
                {teams.map((team) => (
                    <Card
                        key={team.id}
                        className={cn(
                            "flex-1 max-w-md p-4 flex flex-col items-center gap-2 border border-border shadow-lg",
                            "bg-card"
                        )}
                    >
                        <div className="w-full flex items-center justify-center min-h-[40px]">
                            <div
                                className="flex items-center justify-center w-full relative group cursor-pointer hover:bg-white/10 rounded-md px-2 py-1 transition-colors"
                                onClick={() => handleClick(team.id)}
                                title="Click to edit name"
                            >
                                <h3
                                    ref={(el) => { headingRefs.current[team.id] = el; }}
                                    className="text-3xl font-display uppercase tracking-wider text-card-foreground truncate select-none outline-none"
                                    onBlur={() => handleBlur(team.id)}
                                    onKeyDown={(e) => handleKeyDown(e, team.id)}
                                    suppressContentEditableWarning
                                >
                                    {team.name}
                                </h3>
                                <Edit2 className="w-5 h-5 text-card-foreground/50 ml-2 opacity-0 group-hover:opacity-100 transition-opacity absolute right-2" />
                            </div>
                        </div>

                        <div className={cn(
                            "text-4xl md:text-5xl font-mono font-bold font-display",
                            team.score < 0 ? "text-destructive" : "text-primary"
                        )}>
                            {team.score < 0 ? "-" : ""}{currencySymbol}{Math.abs(team.score)}
                        </div>

                        {isScoreEditMode && (
                            <div className="flex gap-2 mt-2">
                                <Button className="h-6 text-xs" variant="destructive" onClick={() => updateTeamScore(team.id, -100)}>-100</Button>
                                <Button className="h-6 text-xs bg-green-600 hover:bg-green-700" onClick={() => updateTeamScore(team.id, 100)}>+100</Button>
                            </div>
                        )}
                    </Card>
                ))}
            </div>
        </div>
    );
}
