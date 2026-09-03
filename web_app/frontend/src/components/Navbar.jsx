import { Link, useLocation } from 'react-router-dom';
import { Eye, Activity, Info, Home, Users, Sun, Moon, HelpCircle, Database } from 'lucide-react';
import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';

const Navbar = () => {
    const location = useLocation();
    const [darkMode, setDarkMode] = useState(false);

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [darkMode]);

    const toggleTheme = () => setDarkMode(!darkMode);

    const links = [
        { path: '/', label: 'Home', icon: Home },
        { path: '/analyze', label: 'Analyze', icon: Eye },
        { path: '/history', label: 'History', icon: Database },
        { path: '/performance', label: 'Performance', icon: Activity },
        { path: '/how-it-works', label: 'How It Works', icon: Info },
        { path: '/faq', label: 'FAQ', icon: HelpCircle },
        { path: '/about', label: 'About', icon: Users },
    ];


    return (
        <nav className="fixed top-0 left-0 w-full z-50 px-4 py-4">
            <div className="max-w-7xl mx-auto glass-panel px-6 py-3 flex items-center justify-between">
                <Link to="/" className="flex items-center gap-2 group">
                    <div className="bg-gradient-to-tr from-blue-600 to-cyan-400 p-2 rounded-lg text-white group-hover:scale-105 transition-transform">
                        <motion.div whileHover={{ rotate: 360, transition: { duration: 0.5 } }}>
                            <Eye size={24} />
                        </motion.div>
                    </div>
                    <span className="font-bold text-xl tracking-tight text-slate-800 dark:text-white">
                        Cataract<span className="text-blue-500">AI</span>
                    </span>
                </Link>

                <div className="hidden md:flex items-center gap-8">
                    {links.map((link) => {
                        const isActive = location.pathname === link.path;
                        return (
                            <Link
                                key={link.path}
                                to={link.path}
                                className={`flex items-center gap-2 text-sm font-medium transition-colors relative ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
                            >
                                <link.icon size={18} />
                                {link.label}
                                {isActive && (
                                    <motion.div
                                        layoutId="nav-underline"
                                        className="absolute -bottom-1 left-0 w-full h-0.5 bg-blue-500 rounded-full"
                                    />
                                )}
                            </Link>
                        );
                    })}

                    <button
                        onClick={toggleTheme}
                        className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors relative overflow-hidden"
                    >
                        <motion.div
                            initial={false}
                            animate={{ rotate: darkMode ? 180 : 0 }}
                            transition={{ duration: 0.3 }}
                        >
                            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
                        </motion.div>
                    </button>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
