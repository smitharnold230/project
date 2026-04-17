import React, { useState, useRef, useEffect } from 'react';
import { Reorder } from 'framer-motion';
import { Trash2, Check, Plus, X } from 'lucide-react';
import { createSubstage, toggleSubstage, deleteSubstage } from '../api';
import SubstagePromptModal from './SubstagePromptModal';

const StageItem = ({ item, index, items, openEditStageModal, handleDeleteStage, openInsertStageModal, onMarkCompleted, onMarkIncomplete, isSelected, onToggleSelect }) => {
    // Simplified drag logic: Let Reorder.Item handle strict drag interactions automatically.
    // We only track visual dragging state.
    const [isDragging, setIsDragging] = useState(false);
    const wasDragging = useRef(false);

    // Substage State
    const [substages, setSubstages] = useState(item.substages || []);
    const [newSubstageTitle, setNewSubstageTitle] = useState('');
    const [isAddingSubstage, setIsAddingSubstage] = useState(false);
    const [promptModalOpen, setPromptModalOpen] = useState(false);

    // Sync local substages with prop if it updates (e.g. initial load)
    useEffect(() => {
        setSubstages(item.substages || []);
    }, [item.substages]);


    // Determine line color logic
    const nextItem = index < items.length - 1 ? items[index + 1] : null;
    const isStageConnection = !!nextItem;

    let lineColorClass = 'bg-slate-700'; // Darker base line
    if (!isDragging && isStageConnection) {
        if (item.status === 'completed' && nextItem.status === 'completed') {
            lineColorClass = 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]'; // Glowing green
        } else if (item.status === 'completed' && nextItem.status === 'in-progress') {
            lineColorClass = 'bg-gradient-to-r from-emerald-500 to-cyan-500'; // Green to Blue
        } else if (item.status === 'in-progress') {
            lineColorClass = 'bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)]'; // Glowing Blue/Cyan
        }
    }

    // Border Color Logic
    let borderColorClass = 'border-slate-700/50';
    let cardBgClass = 'bg-slate-900/40 backdrop-blur-md';
    let shadowClass = 'shadow-lg';

    if (item.status === 'completed') {
        borderColorClass = 'border-emerald-500/50';
        cardBgClass = 'bg-emerald-950/20 backdrop-blur-md';
        shadowClass = 'shadow-[0_0_15px_rgba(16,185,129,0.1)]';
    }
    else if (item.status === 'in-progress') {
        borderColorClass = 'border-cyan-500/50';
        cardBgClass = 'bg-cyan-950/20 backdrop-blur-md';
        shadowClass = 'shadow-[0_0_15px_rgba(6,182,212,0.2)]';
    }

    // Handlers
    const handleAddSubstage = async (e) => {
        e.preventDefault();
        if (!newSubstageTitle.trim()) return;
        try {
            const res = await createSubstage(item.id, { title: newSubstageTitle });
            setSubstages([...substages, res.data.data]);
            setNewSubstageTitle('');
            setIsAddingSubstage(false);
        } catch (error) {
            console.error("Failed to add substage", error);
        }
    };

    const handleToggleSubstage = async (substageId, currentStatus) => {
        const newStatus = currentStatus === 'pending' ? 'completed' : 'pending';
        // Optimistic update
        setSubstages(substages.map(s => s.id === substageId ? { ...s, status: newStatus } : s));
        try {
            await toggleSubstage(substageId, { status: newStatus });
        } catch (error) {
            console.error("Failed to toggle substage", error);
            // Revert on failure
            setSubstages(substages.map(s => s.id === substageId ? { ...s, status: currentStatus } : s));
        }
    };

    const handleDeleteSubstage = async (substageId) => {
        try {
            await deleteSubstage(substageId);
            setSubstages(substages.filter(s => s.id !== substageId));
        } catch (error) {
            console.error("Failed to delete substage", error);
        }
    };

    const handleCompleteClick = (e) => {
        e.stopPropagation();
        if (item.status === 'completed') {
            if (onMarkIncomplete) onMarkIncomplete(item);
        } else {
            // Check for incomplete substages
            const pending = substages.filter(s => s.status === 'pending');
            if (pending.length > 0) {
                setPromptModalOpen(true);
            } else {
                if (onMarkCompleted) onMarkCompleted(item);
            }
        }
    };

    return (
        <Reorder.Item
            value={item}
            onDragStart={() => {
                setIsDragging(true);
                wasDragging.current = true;
            }}
            onDragEnd={() => {
                setIsDragging(false);
                setTimeout(() => { wasDragging.current = false; }, 200);
            }}
            className="flex items-center"
        >
            <div className="flex flex-col items-center flex-shrink-0 relative group">
                <div
                    onClick={(e) => {
                        // Prevent click if we just finished dragging or if clicking inside substage area
                        e.stopPropagation();
                        if (!wasDragging.current && !e.target.closest('.substage-area')) {
                            openEditStageModal(item);
                        }
                    }}
                    className={`w-64 min-h-[14rem] ${cardBgClass} border-2 rounded-xl flex flex-col p-4 ${shadowClass} z-10 hover:shadow-xl transition-all duration-300 cursor-grab active:cursor-grabbing relative overflow-hidden touch-none
                        ${!isDragging && !isSelected ? borderColorClass : ''}
                        ${!isDragging && isSelected ? 'border-violet-500 shadow-[0_0_15px_rgba(139,92,246,0.3)]' : ''}
                        ${isDragging ? 'ring-2 ring-violet-500 rotate-2 scale-105 shadow-2xl shadow-violet-500/20' : ''}
`}
                >
                    {/* Glow effect background */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

                    <div className={`absolute top-2 left-2 flex gap-1 transition-opacity z-20 pointer-events-none group-hover:pointer-events-auto ${isSelected ? 'opacity-100 pointer-events-auto' : 'opacity-0 group-hover:opacity-100'}`}>
                        <button
                            onClick={(e) => { e.stopPropagation(); onToggleSelect(); }}
                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${isSelected
                                ? 'bg-violet-500 border-violet-500 text-white'
                                : 'border-slate-500 bg-slate-900/50 hover:border-violet-400'
                                }`}
                            title={isSelected ? "Deselect" : "Select"}
                        >
                            {isSelected && <Check className="w-3 h-3" />}
                        </button>
                    </div>

                    <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                        <button
                            onClick={(e) => { e.stopPropagation(); handleDeleteStage(item); }}
                            className="p-1 text-slate-400 hover:text-red-400 rounded-full hover:bg-slate-800"
                            title="Delete Stage"
                            onPointerDown={(e) => e.stopPropagation()}
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="flex flex-col items-center justify-center mb-4 text-center">
                        <h3 className="font-bold text-gray-100 text-lg line-clamp-2 select-none pointer-events-none z-10">{item.title}</h3>

                        <div className="flex gap-2 mt-2 pointer-events-none z-10 justify-center">
                            {item.time && (
                                <span className="text-xs font-medium bg-slate-800/80 text-gray-300 px-2 py-0.5 rounded-full select-none border border-slate-700">
                                    {item.time}
                                </span>
                            )}
                            {item.status === 'in-progress' && (
                                <span className="text-xs font-bold text-cyan-400 drop-shadow-[0_0_5px_rgba(34,211,238,0.8)] select-none animate-pulse">
                                    ACTIVE
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Substages Area */}
                    <div className="w-full mt-auto substage-area z-20" onPointerDown={(e) => e.stopPropagation()}>
                        <div className="space-y-1.5 mb-2">
                            {substages.map(substage => (
                                <div key={substage.id} className="group/sub flex items-center gap-2 p-1.5 rounded-md hover:bg-slate-800/50 transition-colors">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleToggleSubstage(substage.id, substage.status); }}
                                        className={`w-4 h-4 rounded border flex items-center justify-center transition-all flex-shrink-0 ${substage.status === 'completed'
                                            ? 'bg-emerald-500 border-emerald-500 text-white'
                                            : 'border-slate-500 text-transparent hover:border-emerald-400'
                                            }`}
                                    >
                                        <Check className="w-3 h-3" />
                                    </button>
                                    <span className={`text-xs truncate flex-1 ${substage.status === 'completed' ? 'text-slate-500 line-through' : 'text-slate-300'}`}>
                                        {substage.title}
                                    </span>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleDeleteSubstage(substage.id); }}
                                        className="opacity-0 group-hover/sub:opacity-100 text-slate-500 hover:text-red-400 p-0.5"
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}
                        </div>

                        {/* Add Substage Input */}
                        {isAddingSubstage ? (
                            <form onSubmit={handleAddSubstage} className="flex gap-1">
                                <input
                                    type="text"
                                    value={newSubstageTitle}
                                    onChange={(e) => setNewSubstageTitle(e.target.value)}
                                    className="w-full bg-slate-950/50 border border-slate-700 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-violet-500"
                                    placeholder="Substage name..."
                                    autoFocus
                                    onBlur={() => !newSubstageTitle && setIsAddingSubstage(false)}
                                />
                                <button type="submit" className="text-violet-400 hover:text-violet-300">
                                    <Check className="w-4 h-4" />
                                </button>
                            </form>
                        ) : (
                            <button
                                onClick={(e) => { e.stopPropagation(); setIsAddingSubstage(true); }}
                                className="w-full flex items-center justify-center gap-1 py-1 text-xs text-slate-500 hover:text-violet-400 border border-dashed border-slate-700 hover:border-violet-500/50 rounded transition-all"
                            >
                                <Plus className="w-3 h-3" /> Add Substage
                            </button>
                        )}
                    </div>
                </div>

                {/* Status Badge - Completed */}
                {item.status === 'completed' && !isDragging && (
                    <div className="absolute -top-3 -right-3 bg-emerald-500 text-white rounded-full p-1 shadow-[0_0_10px_rgba(16,185,129,0.5)] z-20 pointer-events-none">
                        <Check className="w-4 h-4" />
                    </div>
                )}

                {/* Status Badge - In Progress (Pulse Ring) */}
                {item.status === 'in-progress' && !isDragging && (
                    <>
                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-cyan-500 rounded-full z-20 pointer-events-none shadow-[0_0_10px_rgba(6,182,212,0.8)]"></div>
                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-cyan-400 rounded-full z-10 pointer-events-none animate-ping"></div>
                    </>
                )}

                {/* Decoration dots (connectors) or Tick Button */}
                <div className="mt-4 z-20">
                    {!isDragging && (
                        <button
                            onClick={handleCompleteClick}
                            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 transform hover:scale-110 ${item.status === 'completed'
                                ? 'bg-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.5)] hover:bg-red-500 hover:shadow-[0_0_15px_rgba(239,68,68,0.5)]'
                                : 'bg-slate-800 border-2 border-slate-600 text-slate-500 hover:border-emerald-500 hover:text-emerald-500 hover:bg-slate-800 shadow-md'
                                }`}
                            title={item.status === 'completed' ? "Click to Uncheck" : "Mark as Completed"}
                        >
                            <Check className={`w-4 h-4 ${item.status === 'completed' ? 'stroke-[3px]' : ''}`} />
                        </button>
                    )}
                    {isDragging && <div className="w-3 h-3 rounded-full bg-slate-700"></div>}
                </div>
            </div>

            {/* Connector Line Container */}
            <div className={`user-select-none w-16 h-8 flex items-center justify-center flex-shrink-0 relative group/line transition-opacity duration-300 ${isDragging ? 'opacity-0' : 'opacity-100'}`}>
                {/* The Line */}
                <div className={`absolute w-full h-[2px] ${lineColorClass} transition-all duration-300`}></div>

                {/* Insert Button (Only between stages) */}
                {isStageConnection && !isDragging && (
                    <button
                        onClick={(e) => { e.stopPropagation(); openInsertStageModal(index + 1); }}
                        className="w-6 h-6 bg-violet-600 text-white rounded-full flex items-center justify-center shadow-[0_0_10px_rgba(139,92,246,0.5)] opacity-0 group-hover/line:opacity-100 transition-all z-10 transform hover:scale-125 hover:bg-violet-500"
                        title="Insert Stage Here"
                    >
                        <Plus className="w-3 h-3" />
                    </button>
                )}
            </div>

            {/* Substage Prompt Modal */}
            <SubstagePromptModal
                isOpen={promptModalOpen}
                onClose={() => setPromptModalOpen(false)}
                pendingSubstages={substages.filter(s => s.status === 'pending')}
                onCompleteStage={() => {
                    setPromptModalOpen(false);
                    if (onMarkCompleted) onMarkCompleted(item);
                }}
                onToggleSubstage={(substage) => handleToggleSubstage(substage.id, substage.status)}
            />
        </Reorder.Item>
    );
};

export default StageItem;
