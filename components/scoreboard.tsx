"use client";

import { useGameStore } from "@/store/game-store";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Edit2, Save } from "lucide-react";
import { useState } from "react";

export function Scoreboard() {
    const { teams, updateTeamName, updateTeamScore, isScoreEditMode, currencySymbol } = useGameStore();
    const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
    const [tempName, setTempName] = useState("");

    const handleEditStart = (team: { id: string; name: string }) => {
        setEditingTeamId(team.id);
        setTempName(team.name);
    };

    const handleEditSave = () => {
        if (editingTeamId) {
            updateTeamName(editingTeamId, tempName);
            setEditingTeamId(null);
        }
    };

    return (
        <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-sm border-t border-white/10 p-4">
            <div className="max-w-7xl mx-auto flex justify-around items-end gap-4">
                {teams.map((team) => (
                    <Card
                        key={team.id}
                        className={cn(
                            "flex-1 max-w-md p-4 flex flex-col items-center gap-2 border-2 border-white/20",
                            "bg-gradient-to-b from-blue-900 to-blue-950"
                        )}
                    >
                        <div className="w-full flex items-center justify-between min-h-[40px]">
                            {editingTeamId === team.id ? (
                                <div className="flex gap-2 w-full">
                                    <Input
                                        value={tempName}
                                        onChange={(e) => setTempName(e.target.value)}
                                        className="h-8 text-center bg-black/50 border-white/30 text-white"
                                        autoFocus
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleEditSave();
                                        }}
                                    />
                                    <Button size="icon" variant="ghost" onClick={handleEditSave} className="h-8 w-8">
                                        <Save className="w-4 h-4 text-green-400" />
                                    </Button>
                                </div>
                            ) : (
                                <div
                                    className="flex items-center justify-center w-full relative group cursor-pointer hover:bg-white/10 rounded px-2 py-1 transition-colors"
                                    onClick={() => handleEditStart(team)}
                                    title="Click to edit name"
                                >
                                    <h3 className="text-3xl font-display uppercase tracking-wider text-white truncate select-none">
                                        {team.name}
                                    </h3>
                                    <Edit2 className="w-3 h-3 text-white/50 ml-2 opacity-0 group-hover:opacity-100 transition-opacity absolute right-2" />
                                </div>
                            )}
                        </div>

                        <div className={cn(
                            "text-4xl md:text-5xl font-mono font-bold font-display",
                            team.score < 0 ? "text-red-500" : "text-white"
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
