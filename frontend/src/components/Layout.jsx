import React from 'react';
import { Link } from 'react-router-dom';
import { Map, Plus } from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import UserBadge from './UserBadge';

const Layout = ({ children }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950 text-gray-100 font-sans selection:bg-violet-500/30">
            <header className="fixed top-0 w-full z-50 border-b border-white/5 bg-slate-950/70 backdrop-blur-xl supports-[backdrop-filter]:bg-slate-950/60">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16 items-center">
                        <div className="flex items-center">
                            <Link to="/" className="flex items-center gap-2 group">
                                <div className="p-1.5 rounded-lg bg-violet-500/10 group-hover:bg-violet-500/20 transition-colors ring-1 ring-violet-500/20 group-hover:ring-violet-500/50">
                                    <Map className="w-6 h-6 text-violet-400 group-hover:text-violet-300 transition-colors" />
                                </div>
                                <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-fuchsia-400 group-hover:to-fuchsia-300 transition-all">
                                    Achiever
                                </span>

                            </Link>
                        </div>
                        <div className="flex items-center gap-4">
                            {user && (
                                <>
                                    <UserBadge user={user} />
                                    <div className="h-6 w-px bg-white/10 mx-2"></div>
                                    <button
                                        onClick={handleLogout}
                                        className="text-gray-400 hover:text-red-400 font-medium transition-colors text-sm px-3 py-1.5 hover:bg-red-500/10 rounded-lg"
                                    >
                                        Log Out
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </header>
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pt-24">
                {children}
            </main>
        </div>
    );
};

export default Layout;
