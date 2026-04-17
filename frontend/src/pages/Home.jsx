import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import confetti from 'canvas-confetti';
import { Plus, ArrowRight, Trash2 } from 'lucide-react';
import { getRoadmaps, createRoadmap, deleteRoadmap } from '../api';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import RoadmapCard from '../components/RoadmapCard';

const Home = () => {
    const navigate = useNavigate();
    const location = useLocation(); // Import useLocation
    const [roadmaps, setRoadmaps] = useState([]);
    const [showWelcome, setShowWelcome] = useState(false); // Welcome Banner State

    // Check for welcome flag from login
    const { user } = useAuth(); // Get user from context

    useEffect(() => {
        if (location.state?.showWelcome) {
            setShowWelcome(true);

            // Confetti Burst
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#8b5cf6', '#d946ef', '#06b6d4']
            });

            // Auto-hide after 4 seconds
            const timer = setTimeout(() => {
                setShowWelcome(false);
            }, 4000);

            // Clean up state
            window.history.replaceState({}, document.title);

            return () => clearTimeout(timer);
        }
    }, [location]);

    // Create Modal State
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');

    // Delete Modal State
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [roadmapToDelete, setRoadmapToDelete] = useState(null);

    useEffect(() => {
        fetchRoadmaps();
    }, []);

    const fetchRoadmaps = async () => {
        try {
            const res = await getRoadmaps();
            setRoadmaps(res.data.data);
        } catch (error) {
            console.error('Error fetching roadmaps:', error);
        }
    };

    const { refreshUser } = useAuth();

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!title.trim()) return;

        try {
            const res = await createRoadmap({ title, description });

            // Check for gamification and reward (Server awards 50 XP)
            if (res.data.gamification) {
                refreshUser();
                confetti({
                    particleCount: 150,
                    spread: 80,
                    origin: { y: 0.6 },
                    colors: ['#6366f1', '#a855f7', '#ec4899']
                });
            }

            setIsCreateModalOpen(false);
            setTitle('');
            setDescription('');
            // Redirect to the new roadmap
            if (res.data.data && res.data.data.id) {
                navigate(`/roadmap/${res.data.data.id}`);
            } else {
                fetchRoadmaps();
            }
        } catch (error) {
            console.error('Error creating roadmap:', error);
        }
    };

    const confirmDelete = (id) => {
        setRoadmapToDelete(id);
        setDeleteModalOpen(true);
    };

    const handleDelete = async () => {
        if (!roadmapToDelete) return;

        try {
            await deleteRoadmap(roadmapToDelete);
            setDeleteModalOpen(false);
            setRoadmapToDelete(null);
            fetchRoadmaps();
        } catch (error) {
            console.error('Error deleting roadmap:', error);
        }
    };

    const getWelcomeMessage = () => {
        if (user?.gender === 'male') return "வணக்கோ தல";
        if (user?.gender === 'female') return "அக்கா வணக்கோ";
        return "Welcome Back! Ready to build?";
    };

    return (
        <Layout>
            {/* Welcome Banner */}
            {showWelcome && (
                <div className="fixed top-24 left-1/2 transform -translate-x-1/2 z-50 animate-fade-in-down">
                    <div className="bg-slate-900/80 backdrop-blur-md border border-violet-500/50 px-8 py-4 rounded-2xl shadow-[0_0_30px_rgba(139,92,246,0.4)] flex items-center gap-4">
                        <div className="p-2 bg-violet-600/20 rounded-full">
                            <span className="text-2xl">👋</span>
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-fuchsia-400">
                                {getWelcomeMessage()}
                            </h3>
                            <p className="text-sm text-gray-300">Let's conquer some milestones!</p>
                        </div>
                    </div>
                </div>
            )}

            <div className="flex flex-wrap justify-center items-center content-center gap-6 min-h-[calc(100vh-150px)]">
                {/* Big Add Button */}
                <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="w-full sm:w-80 group flex flex-col items-center justify-center h-48 bg-slate-900/30 border-2 border-dashed border-slate-700/50 rounded-xl hover:border-violet-500/50 hover:bg-slate-800/50 transition-all cursor-pointer relative overflow-hidden"
                >
                    <div className="absolute inset-0 bg-gradient-to-br from-violet-500/0 to-fuchsia-500/0 group-hover:from-violet-500/5 group-hover:to-fuchsia-500/5 transition-all duration-500" />

                    <div className="w-12 h-12 bg-slate-800 text-violet-500 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 group-hover:bg-violet-500 group-hover:text-white transition-all duration-300 shadow-lg group-hover:shadow-[0_0_15px_rgba(139,92,246,0.5)] z-10">
                        <Plus className="w-6 h-6" />
                    </div>
                    <span className="text-lg font-medium text-slate-400 group-hover:text-violet-300 transition-colors z-10">Add Roadmap</span>
                </button>

                {/* Roadmap Cards */}
                {roadmaps.map((roadmap) => (
                    <RoadmapCard
                        key={roadmap.id}
                        roadmap={roadmap}
                        onDelete={confirmDelete}
                    />
                ))}
            </div>

            {/* Create Modal */}
            <Modal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                title="Create New Roadmap"
            >
                <form onSubmit={handleCreate} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Roadmap Name</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                            placeholder="My Awesome Project"
                            autoFocus
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                            placeholder="What is this roadmap for?"
                            rows="3"
                        />
                    </div>
                    <div className="flex justify-end pt-2">
                        <button
                            type="submit"
                            className="w-full bg-indigo-600 text-white py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors"
                        >
                            Create Roadmap
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                title="Delete Roadmap"
            >
                <div>
                    <p className="text-gray-600 mb-6">
                        Are you sure you want to delete this roadmap? This action cannot be undone.
                    </p>
                    <div className="flex justify-end gap-3">
                        <button
                            onClick={() => setDeleteModalOpen(false)}
                            className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleDelete}
                            className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
                        >
                            Delete
                        </button>
                    </div>
                </div>
            </Modal>
        </Layout>
    );
};

export default Home;
