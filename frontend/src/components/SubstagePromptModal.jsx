import React from 'react';
import { X, Check } from 'lucide-react';

const SubstagePromptModal = ({ isOpen, onClose, pendingSubstages, onCompleteStage, onToggleSubstage }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-slate-900 border border-slate-700/50 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden relative m-4">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
                >
                    <X className="w-5 h-5" />
                </button>

                <div className="p-6">
                    <h2 className="text-xl font-bold text-white mb-2">Unfinished Business!</h2>
                    <p className="text-slate-400 text-sm mb-6">
                        You have incomplete substages. You can check them off here or complete the stage anyway.
                    </p>

                    <div className="space-y-3 mb-6 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                        {pendingSubstages.map(substage => (
                            <div
                                key={substage.id}
                                className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700/50 hover:border-violet-500/30 transition-colors cursor-pointer group"
                                onClick={() => onToggleSubstage(substage)}
                            >
                                <div
                                    className={`w-5 h-5 rounded border flex items-center justify-center transition-all ${substage.status === 'completed'
                                            ? 'bg-emerald-500 border-emerald-500 text-white'
                                            : 'border-slate-500 text-transparent group-hover:border-emerald-400'
                                        }`}
                                >
                                    <Check className="w-3 h-3" />
                                </div>
                                <span className={`text-sm flex-1 ${substage.status === 'completed' ? 'text-slate-500 line-through' : 'text-slate-200'}`}>
                                    {substage.title}
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="flex justify-end gap-3 pt-2 border-t border-slate-700/50">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 text-slate-400 hover:text-white font-medium text-sm transition-colors"
                        >
                            Keep Working
                        </button>
                        <button
                            onClick={onCompleteStage}
                            className="px-6 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-lg font-bold text-sm shadow-lg hover:shadow-emerald-500/25 transition-all"
                        >
                            Complete Stage Anyway
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SubstagePromptModal;
