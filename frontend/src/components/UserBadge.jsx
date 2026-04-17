import React from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Star, TrendingUp } from 'lucide-react';

const UserBadge = ({ user }) => {
    if (!user) return null;

    // Calculate XP for next level (simple formula: level * 100 * level) or just 100 * level^2
    // Reversing backend formula: level = floor(sqrt(xp/100)) + 1
    // So if level 1, xp < 100.
    // Max XP for current level L: (L)^2 * 100 - 1
    // Min XP for current level L: (L-1)^2 * 100

    // Actually, let's just make it simple for the progress bar:
    // Pct = (CurrentXP - MinXPForLevel) / (MaxXPForLevel - MinXPForLevel) * 100

    const currentLevel = user.level || 1;
    const currentXp = user.xp || 0;

    // XP required to reach CURRENT level
    const minXpForCurrentLevel = Math.pow(currentLevel - 1, 2) * 100;

    // XP required to reach NEXT level
    const minXpForNextLevel = Math.pow(currentLevel, 2) * 100;

    const xpInLevel = currentXp - minXpForCurrentLevel;
    const xpNeededForLevel = minXpForNextLevel - minXpForCurrentLevel;

    const progress = Math.min(100, Math.max(0, (xpInLevel / xpNeededForLevel) * 100));

    return (
        <Link to="/profile" className="flex items-center gap-4 bg-slate-900/50 px-3 py-1.5 rounded-full border border-violet-500/30 backdrop-blur-md shadow-[0_0_15px_rgba(139,92,246,0.1)] hover:shadow-[0_0_20px_rgba(139,92,246,0.3)] transition-all duration-300 hover:bg-slate-800/80 cursor-pointer">
            {/* Level Badge */}
            <div className="relative flex items-center justify-center">
                <div className="w-8 h-8 bg-gradient-to-br from-violet-600 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg ring-2 ring-violet-500/50">
                    {currentLevel}
                </div>
                <div className="absolute -bottom-1 -right-1 bg-amber-500 text-white rounded-full p-0.5 border border-slate-900 shadow-sm">
                    <Trophy className="w-2.5 h-2.5" />
                </div>
            </div>

            {/* Stats */}
            <div className="flex flex-col">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-gray-200">{user.username}</span>
                    {user.streak_count > 0 && (
                        <div className="flex items-center gap-1 text-orange-400 text-xs font-bold bg-orange-500/10 px-2 py-0.5 rounded-full border border-orange-500/20">
                            <TrendingUp className="w-3 h-3" />
                            {user.streak_count}
                        </div>
                    )}
                </div>

                {/* XP Bar */}
                <div className="w-24 h-1.5 bg-slate-800 rounded-full mt-1 overflow-hidden relative group border border-slate-700">
                    <div
                        className="h-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-violet-500 rounded-full transition-all duration-500 ease-out shadow-[0_0_8px_rgba(167,139,250,0.6)]"
                        style={{ width: `${progress}%` }}
                    />
                    {/* Tooltip on hover */}
                    <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-slate-800 text-gray-200 text-[10px] px-2 py-1 rounded border border-slate-700 shadow-xl opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                        {currentXp} / {minXpForNextLevel} XP
                    </div>
                </div>
            </div>
        </Link>
    );
};

export default UserBadge;
