import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Edit2, Check, X, RotateCcw } from 'lucide-react';
import { Reorder, useDragControls } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useAuth } from '../context/AuthContext';
import { getRoadmap, createItem, updateItem, deleteItem, updateRoadmap, reorderItems } from '../api';
import Layout from '../components/Layout';
import Modal from '../components/Modal';

import StageItem from '../components/StageItem';


const RoadmapEditor = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const scrollContainerRef = useRef(null);

    const [roadmap, setRoadmap] = useState(null);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);

    // Stage Modal State
    const [isStageModalOpen, setIsStageModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null); // null = creating, object = editing
    const [insertIndex, setInsertIndex] = useState(null); // null, or index to insert at
    const [stageName, setStageName] = useState('');
    const [stageTime, setStageTime] = useState('');
    const [stageStatus, setStageStatus] = useState('pending');

    // Roadmap Modal State
    const [isRoadmapModalOpen, setIsRoadmapModalOpen] = useState(false);
    const [roadmapTitle, setRoadmapTitle] = useState('');
    const [roadmapDesc, setRoadmapDesc] = useState('');

    // Delete Modal State
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);

    // Error Modal State
    const [isErrorModalOpen, setIsErrorModalOpen] = useState(false);
    const [error, setError] = useState(null);

    // Multi-Select State
    const [selectedItems, setSelectedItems] = useState(new Set()); // Set of selected item IDs

    // Multi-Select Handlers
    const toggleSelect = (itemId) => {
        const newSelected = new Set(selectedItems);
        if (newSelected.has(itemId)) {
            newSelected.delete(itemId);
        } else {
            newSelected.add(itemId);
        }
        setSelectedItems(newSelected);
    };

    const clearSelection = () => {
        setSelectedItems(new Set());
    };

    const handleBatchComplete = async () => {
        if (selectedItems.size === 0) return;
        try {
            await Promise.all(Array.from(selectedItems).map(id => {
                const item = items.find(i => i.id === id);
                if (!item) return Promise.resolve();
                // Ensure we send correct position
                const currentPosition = items.findIndex(i => i.id === id);
                return updateItem(id, { ...item, status: 'completed', position: currentPosition !== -1 ? currentPosition : item.position });
            }));

            // Gamification for batch? Maybe just refresh user once
            refreshUser();
            fetchRoadmap();
            clearSelection();

            confetti({
                particleCount: 150,
                spread: 100,
                origin: { y: 0.6 }
            });
        } catch (error) {
            console.error("Batch complete failed", error);
        }
    };

    const handleBatchIncomplete = async () => {
        if (selectedItems.size === 0) return;
        try {
            await Promise.all(Array.from(selectedItems).map(id => {
                const item = items.find(i => i.id === id);
                if (!item) return Promise.resolve();
                const currentPosition = items.findIndex(i => i.id === id);
                return updateItem(id, { ...item, status: 'pending', position: currentPosition !== -1 ? currentPosition : item.position });
            }));

            refreshUser();
            fetchRoadmap();
            clearSelection();
        } catch (error) {
            console.error("Batch incomplete failed", error);
        }
    };

    const handleBatchDelete = async () => {
        if (selectedItems.size === 0) return;
        if (!window.confirm(`Are you sure you want to delete ${selectedItems.size} items?`)) return;

        try {
            await Promise.all(Array.from(selectedItems).map(id => deleteItem(id)));
            fetchRoadmap();
            clearSelection();
        } catch (error) {
            console.error("Batch delete failed", error);
        }
    };

    useEffect(() => {
        fetchRoadmap();
    }, [id]);

    const fetchRoadmap = async () => {
        try {
            const res = await getRoadmap(id);
            if (res.data.data) {
                setRoadmap(res.data.data);
                setItems(res.data.data.items || []);
                setRoadmapTitle(res.data.data.title);
                setRoadmapDesc(res.data.data.description);
            }
        } catch (error) {
            console.error('Error fetching roadmap:', error);
            if (error.response && error.response.status === 404) {
                navigate('/');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleReorder = async (newOrder) => {
        // Framer Motion requires us to update the state with the new order immediately.
        // IMORTANT: We must NOT create new object references (via .map returning new objects)
        // during the drag/reorder, otherwise Reorder.Item loses track of the elements.
        setItems(newOrder);

        // Prepare payload for backend by using the index as the new position
        const updates = newOrder.map((item, index) => ({
            id: item.id,
            position: index
        }));

        try {
            await reorderItems(updates);
        } catch (error) {
            console.error('Error reordering items:', error);
        }
    };



    const openCreateStageModal = () => {
        setEditingItem(null);
        setInsertIndex(null);
        setStageName('');
        setStageTime('');
        setStageStatus('pending');
        setIsStageModalOpen(true);
    };

    const openInsertStageModal = (index) => {
        setEditingItem(null);
        setInsertIndex(index);
        setStageName('');
        setStageTime('');
        setStageStatus('pending');
        setIsStageModalOpen(true);
    };

    const openEditStageModal = (item) => {
        setEditingItem(item);
        setInsertIndex(null);
        setStageName(item.title);
        setStageTime(item.time || '');
        setStageStatus(item.status);
        setIsStageModalOpen(true);
    };

    const { refreshUser } = useAuth(); // Get refreshUser from context

    const handleSaveStage = async (e) => {
        e.preventDefault();
        if (!stageName.trim()) return;

        try {
            if (editingItem) {
                // Update existing
                const currentPosition = items.findIndex(i => i.id === editingItem.id);
                const res = await updateItem(editingItem.id, {
                    ...editingItem,
                    title: stageName,
                    time: stageTime,
                    status: stageStatus,
                    position: currentPosition !== -1 ? currentPosition : editingItem.position // Ensure we send correct position
                });

                // Check for gamification reward
                if (res.data.gamification) {
                    refreshUser(); // Update XP bar
                    confetti({
                        particleCount: 100,
                        spread: 70,
                        origin: { y: 0.6 }
                    });
                }

                setIsStageModalOpen(false);
                fetchRoadmap(); // Refresh to ensure sync
            } else {
                // Create new
                // ... (existing logic)
                const position = insertIndex !== null ? insertIndex : (items.length > 0 ? Math.max(...items.map(i => i.position)) + 1 : 0);

                const res = await createItem({
                    roadmap_id: id,
                    title: stageName,
                    description: '',
                    status: 'pending',
                    position,
                    time: stageTime
                });

                // New items usually pending, but if created directly as completed (if we allowed it), trigger here too.
                // For now, assume creation doesn't trigger 'done' reward unless specific logic added.

                if (insertIndex !== null) {
                    // Logic for insertion:
                    const newItem = { ...res.data.data, position: insertIndex };
                    const newItemsList = [...items];
                    newItemsList.splice(insertIndex, 0, newItem);
                    await handleReorder(newItemsList);
                    setInsertIndex(null);
                } else {
                    fetchRoadmap();
                }

                setIsStageModalOpen(false);
            }
        } catch (error) {
            console.error('Error saving stage:', error);
        }
    };



    // ... (existing useEffect and fetchRoadmap)

    // ... (existing handlers)

    const handleDeleteStage = (item) => {
        setItemToDelete(item);
        setIsDeleteModalOpen(true);
    };

    const confirmDeleteStage = async () => {
        if (!itemToDelete) return;
        try {
            await deleteItem(itemToDelete.id);
            setIsDeleteModalOpen(false);
            setItemToDelete(null);
            fetchRoadmap();
        } catch (error) {
            console.error('Error deleting stage:', error);
        }
    };

    const handleUpdateRoadmap = async (e) => {
        e.preventDefault();
        try {
            await updateRoadmap(id, { title: roadmapTitle, description: roadmapDesc });
            setRoadmap({ ...roadmap, title: roadmapTitle, description: roadmapDesc });
            setIsRoadmapModalOpen(false);
        } catch (error) {
            console.error('Error updating roadmap:', error);
        }
    };

    // Uncomplete Modal State
    const [isUncompleteModalOpen, setIsUncompleteModalOpen] = useState(false);
    const [itemToUncomplete, setItemToUncomplete] = useState(null);

    const handleStageCompletion = async (item) => {
        if (item.status === 'completed') return;

        try {
            const currentPosition = items.findIndex(i => i.id === item.id);
            await updateItem(item.id, {
                ...item,
                status: 'completed',
                position: currentPosition !== -1 ? currentPosition : item.position
            });

            // Great Applause Effect (Massive Confetti)
            const duration = 3 * 1000;
            const animationEnd = Date.now() + duration;
            const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

            const randomInRange = (min, max) => Math.random() * (max - min) + min;

            const interval = setInterval(function () {
                const timeLeft = animationEnd - Date.now();

                if (timeLeft <= 0) {
                    return clearInterval(interval);
                }

                const particleCount = 50 * (timeLeft / duration);
                // since particles fall down, start a bit higher than random
                confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
                confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
            }, 250);

            refreshUser();
            fetchRoadmap();
        } catch (error) {
            console.error('Error completing stage:', error);
        }
    };

    const handleStageIncomplete = (item) => {
        setItemToUncomplete(item);
        setIsUncompleteModalOpen(true);
    };

    const confirmUncompleteStage = async () => {
        if (!itemToUncomplete) return;
        try {
            const currentPosition = items.findIndex(i => i.id === itemToUncomplete.id);
            await updateItem(itemToUncomplete.id, {
                ...itemToUncomplete,
                status: 'pending', // Revert to pending
                position: currentPosition !== -1 ? currentPosition : itemToUncomplete.position
            });
            setIsUncompleteModalOpen(false);
            setItemToUncomplete(null);
            fetchRoadmap();
            refreshUser();
        } catch (error) {
            console.error('Error un-completing stage:', error);
        }
    };

    if (loading) return <Layout><div className="flex justify-center py-12">Loading...</div></Layout>;
    if (!roadmap) return <Layout><div className="flex justify-center py-12">Roadmap not found</div></Layout>;

    return (
        <Layout>
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                    <button
                        onClick={() => navigate('/')}
                        className="p-2 mr-4 rounded-full hover:bg-slate-800 text-gray-400 hover:text-white transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div
                        onClick={() => setIsRoadmapModalOpen(true)}
                        className="cursor-pointer group relative"
                    >
                        <h1 className="text-2xl font-bold text-gray-100 group-hover:text-violet-400 transition-colors flex items-center gap-2">
                            {roadmap.title}
                            <Edit2 className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity text-slate-500 group-hover:text-violet-400" />
                        </h1>
                    </div>
                </div>


            </div>

            <div className="bg-slate-900/50 backdrop-blur-md border border-slate-700/50 rounded-xl h-[600px] relative overflow-hidden flex flex-col shadow-inner">
                {/* Background Grid Pattern */}
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>

                <div
                    ref={scrollContainerRef}
                    className="flex-1 overflow-x-auto overflow-y-hidden flex items-center px-12 sm:px-20 scroll-smooth custom-scrollbar"
                >
                    {/* Content Ref Wrapper with transparent bg for screen but white for export (handled in export func, but let's change logic if needed. Actually html2canvas might need explicit white bg or we keep dark. Let's make it dark for the user) */}
                    <div className="flex items-center pb-8 pt-4 px-4 min-w-full z-10">
                        <Reorder.Group
                            axis="x"
                            values={items}
                            onReorder={handleReorder}
                            className="flex items-center"
                        >
                            {items.map((item, index) => (
                                <StageItem
                                    key={item.id}
                                    item={item}
                                    index={index}
                                    items={items}
                                    openEditStageModal={openEditStageModal}
                                    handleDeleteStage={handleDeleteStage}
                                    openInsertStageModal={openInsertStageModal}
                                    onMarkCompleted={handleStageCompletion}
                                    onMarkIncomplete={handleStageIncomplete}
                                    isSelected={selectedItems.has(item.id)}
                                    onToggleSelect={() => toggleSelect(item.id)}
                                />
                            ))}
                        </Reorder.Group>

                        {/* Add Button with Mild Connector */}
                        <div className="flex items-center flex-shrink-0">
                            {items.length === 0 && <div className="w-8"></div>}

                            <button
                                onClick={(e) => { e.stopPropagation(); openCreateStageModal(); }}
                                className="w-12 h-12 bg-violet-600 hover:bg-violet-500 text-white rounded-full flex items-center justify-center shadow-[0_0_15px_rgba(139,92,246,0.5)] transform transition-transform hover:scale-110 z-10 ring-4 ring-slate-900"
                            >
                                <Plus className="w-6 h-6" />
                            </button>
                            <span className="ml-3 font-medium text-slate-500 select-none">New Stage</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Stage Modal */}
            <Modal
                isOpen={isStageModalOpen}
                onClose={() => setIsStageModalOpen(false)}
                title={editingItem ? "Edit Stage" : "Add New Stage"}
            >
                <form onSubmit={handleSaveStage} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Stage Name</label>
                        <input
                            type="text"
                            value={stageName}
                            onChange={(e) => setStageName(e.target.value)}
                            className="w-full px-4 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none placeholder-slate-500"
                            placeholder="e.g., Development"
                            autoFocus
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Time (Optional)</label>
                        <input
                            type="text"
                            value={stageTime}
                            onChange={(e) => setStageTime(e.target.value)}
                            className="w-full px-4 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none placeholder-slate-500"
                            placeholder="e.g., 2 weeks"
                        />
                    </div>
                    {editingItem && (
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Status</label>
                            <select
                                value={stageStatus}
                                onChange={(e) => setStageStatus(e.target.value)}
                                className="w-full px-4 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                            >
                                <option value="pending" className="bg-slate-800 text-white">Pending</option>
                                <option value="in-progress" className="bg-slate-800 text-white">In Progress</option>
                                <option value="completed" className="bg-slate-800 text-white">Completed</option>
                            </select>
                        </div>
                    )}
                    <div className="flex justify-end pt-2">
                        <button
                            type="submit"
                            className="w-full bg-indigo-600 text-white py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors"
                        >
                            OK
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                title="Confirm Delete"
            >
                <div className="space-y-4">
                    <p className="text-gray-300">
                        Are you sure you want to delete stage <span className="font-semibold text-white">"{itemToDelete?.title}"</span>? This action cannot be undone.
                    </p>
                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            onClick={() => setIsDeleteModalOpen(false)}
                            className="px-4 py-2 text-gray-400 hover:bg-slate-800 rounded-lg transition-colors font-medium hover:text-white"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={confirmDeleteStage}
                            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium shadow-sm"
                        >
                            Delete
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Roadmap Modal */}
            <Modal
                isOpen={isRoadmapModalOpen}
                onClose={() => setIsRoadmapModalOpen(false)}
                title="Edit Roadmap Details"
            >
                <form onSubmit={handleUpdateRoadmap} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Roadmap Title</label>
                        <input
                            type="text"
                            value={roadmapTitle}
                            onChange={(e) => setRoadmapTitle(e.target.value)}
                            className="w-full px-4 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                            autoFocus
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Description</label>
                        <textarea
                            value={roadmapDesc}
                            onChange={(e) => setRoadmapDesc(e.target.value)}
                            className="w-full px-4 py-2 bg-slate-800 border border-slate-700 text-white rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                            rows="3"
                        />
                    </div>
                    <div className="flex justify-end pt-2">
                        <button
                            type="submit"
                            className="w-full bg-indigo-600 text-white py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors"
                        >
                            Save Changes
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Uncomplete Confirmation Modal */}
            <Modal
                isOpen={isUncompleteModalOpen}
                onClose={() => setIsUncompleteModalOpen(false)}
                title="Uncheck Stage?"
            >
                <div className="space-y-4">
                    <p className="text-gray-300">
                        Are you sure you want to uncheck <span className="font-semibold text-violet-400">"{itemToUncomplete?.title}"</span>?
                        <br />
                        <span className="text-sm text-gray-500">This will revert the status to pending.</span>
                    </p>
                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            onClick={() => setIsUncompleteModalOpen(false)}
                            className="px-4 py-2 text-gray-400 hover:bg-slate-800 rounded-lg transition-colors font-medium border border-transparent hover:border-slate-700"
                        >
                            No, keep it
                        </button>
                        <button
                            onClick={confirmUncompleteStage}
                            className="px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors font-medium shadow-sm border border-slate-600"
                        >
                            Yes, uncheck
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Error Modal */}
            <Modal
                isOpen={isErrorModalOpen}
                onClose={() => setIsErrorModalOpen(false)}
                title="Error"
            >
                <div className="space-y-4">
                    <p className="text-red-600 font-medium">
                        {error}
                    </p>
                    <div className="flex justify-end pt-2">
                        <button
                            onClick={() => setIsErrorModalOpen(false)}
                            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </Modal>
            {/* Multi-Select Floating Action Bar */}
            {selectedItems.size > 0 && (
                <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 bg-slate-900/90 backdrop-blur-md border border-slate-700 rounded-full px-6 py-3 shadow-2xl flex items-center gap-4 z-50 animate-bounce-in">
                    <span className="text-white font-medium border-r border-slate-700 pr-4 mr-1">
                        {selectedItems.size} selected
                    </span>

                    {(() => {
                        const selectedList = items.filter(i => selectedItems.has(i.id));
                        const allCompleted = selectedList.every(i => i.status === 'completed');
                        const allPending = selectedList.every(i => i.status !== 'completed');

                        return (
                            <>
                                {!allCompleted && (
                                    <button
                                        onClick={handleBatchComplete}
                                        className="flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 font-medium transition-colors"
                                        title="Mark Selected as Complete"
                                    >
                                        <Check className="w-5 h-5" />
                                        <span className="hidden sm:inline">Complete</span>
                                    </button>
                                )}

                                {!allPending && (
                                    <button
                                        onClick={handleBatchIncomplete}
                                        className="flex items-center gap-1.5 text-slate-400 hover:text-white font-medium transition-colors"
                                        title="Mark Selected as Pending"
                                    >
                                        <RotateCcw className="w-5 h-5" />
                                        <span className="hidden sm:inline">Uncheck</span>
                                    </button>
                                )}
                            </>
                        );
                    })()}

                    <button
                        onClick={handleBatchDelete}
                        className="flex items-center gap-1.5 text-red-400 hover:text-red-300 font-medium transition-colors border-l border-slate-700 pl-4 ml-1"
                        title="Delete Selected"
                    >
                        <Trash2 className="w-5 h-5" />
                        <span className="hidden sm:inline">Delete</span>
                    </button>

                    <button
                        onClick={clearSelection}
                        className="ml-2 text-slate-500 hover:text-slate-300"
                        title="Cancel Selection"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>
            )}
        </Layout>
    );
};

export default RoadmapEditor;
