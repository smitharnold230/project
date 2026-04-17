import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Trash2 } from 'lucide-react';

const RoadmapCard = ({ roadmap, onDelete }) => {
    return (
        <Link
            to={`/roadmap/${roadmap.id}`}
            className="w-full sm:w-80 group flex flex-col h-48 bg-slate-900/50 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6 hover:shadow-[0_0_20px_rgba(139,92,246,0.15)] hover:border-violet-500/50 transition-all duration-300 relative overflow-hidden"
        >
            {/* Glow effect background */}
            <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 to-fuchsia-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

            <div className="absolute top-0 right-0 p-4 flex gap-2 z-10">
                <button
                    onClick={(e) => {
                        e.preventDefault();
                        onDelete(roadmap.id);
                    }}
                    className="text-slate-500 hover:text-red-400 transition-colors p-1 opacity-0 group-hover:opacity-100"
                    title="Delete Roadmap"
                >
                    <Trash2 className="w-4 h-4" />
                </button>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity translate-x-2 group-hover:translate-x-0 duration-300">
                    <ArrowRight className="w-5 h-5 text-violet-400" />
                </div>
            </div>
            <h3 className="text-xl font-bold text-gray-100 mb-2 line-clamp-2 pr-8 group-hover:text-violet-300 transition-colors duration-300">{roadmap.title}</h3>
            <p className="text-gray-400 text-sm line-clamp-3 mb-4 flex-1">
                {roadmap.description || "No description"}
            </p>
            <div className="text-xs text-slate-500 mt-auto flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-violet-500/50 group-hover:bg-violet-400 shadow-[0_0_5px_rgba(139,92,246,0.5)] transition-colors"></div>
                {new Date(roadmap.created_at).toLocaleDateString()}
            </div>
        </Link>
    );
};

export default RoadmapCard;
