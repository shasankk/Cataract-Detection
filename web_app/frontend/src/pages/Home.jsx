import { useNavigate } from 'react-router-dom';
import { ArrowRight, Activity, ShieldCheck, Zap, CheckCircle2 } from 'lucide-react';
import { motion, useMotionValue, useTransform, useSpring } from 'framer-motion';
import { useRef } from 'react';

// Stagger Variants for Professional Entrance
const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.15,
            delayChildren: 0.2
        }
    }
};

const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { type: "spring", stiffness: 50, damping: 20 }
    }
};



// Robust 3D Tilt Card (Professional V2)
const TiltCard = ({ icon: Icon, title, desc }) => {
    const ref = useRef(null);
    const x = useMotionValue(0);
    const y = useMotionValue(0);

    const mouseXSpring = useSpring(x, { stiffness: 300, damping: 30 });
    const mouseYSpring = useSpring(y, { stiffness: 300, damping: 30 });

    const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["7deg", "-7deg"]); // Reduced for stability
    const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-7deg", "7deg"]);

    const handleMouseMove = (e) => {
        if (!ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const width = rect.width;
        const height = rect.height;
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        x.set((mouseX / width) - 0.5);
        y.set((mouseY / height) - 0.5);
    };

    const handleMouseLeave = () => {
        x.set(0);
        y.set(0);
    };

    return (
        <motion.div
            variants={itemVariants}
            ref={ref}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
            className="glass-panel p-8 flex flex-col items-center text-center gap-5 relative group perspective-1000 cursor-default"
        >
            <div
                style={{ transform: "translateZ(30px)" }}
                className="p-5 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-2xl text-white shadow-xl shadow-blue-500/20 mb-2 group-hover:scale-110 transition-transform duration-300"
            >
                <Icon size={32} />
            </div>
            <h3
                style={{ transform: "translateZ(20px)" }}
                className="text-xl font-bold text-slate-900 dark:text-white"
            >
                {title}
            </h3>
            <p
                style={{ transform: "translateZ(10px)" }}
                className="text-slate-600 dark:text-slate-400 leading-relaxed font-medium"
            >
                {desc}
            </p>

            {/* Specular Highlight */}
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-white/0 via-white/40 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
        </motion.div>
    );
};

const Home = () => {
    const navigate = useNavigate();

    return (
        <motion.div
            initial="hidden"
            animate="visible"
            className="flex flex-col items-center w-full overflow-x-hidden"
        >

            {/* Hero Section */}
            <section className="min-h-[85vh] flex flex-col items-center justify-center text-center space-y-10 relative w-full px-4 pt-10">
                <motion.div variants={containerVariants} className="space-y-8 max-w-5xl z-10 relative">
                    <motion.div variants={itemVariants} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-50/80 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 text-sm font-bold border border-blue-200 dark:border-blue-800/50 backdrop-blur-sm shadow-sm mx-auto">
                        <Zap size={16} className="fill-current" />
                        <span>AI-Powered Ophthalmology</span>
                    </motion.div>

                    <motion.h1 variants={itemVariants} className="text-5xl md:text-7xl lg:text-8xl font-black tracking-tighter text-slate-900 dark:text-white leading-[1.1]">
                        Detect Cataracts <br />
                        <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 animate-gradient pb-2">
                            With Precision
                        </span>
                    </motion.h1>

                    <motion.p variants={itemVariants} className="text-xl md:text-2xl text-slate-600 dark:text-slate-300 max-w-3xl mx-auto leading-relaxed font-medium">
                        Advanced Hybrid Deep Learning for instant, clinical-grade eye screening. Accessible to everyone, everywhere.
                    </motion.p>
                </motion.div>

                <motion.div variants={containerVariants} className="flex flex-wrap gap-5 justify-center z-10 pt-4">
                    <motion.button
                        variants={itemVariants}
                        whileHover={{ scale: 1.05, y: -2 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => navigate('/analyze')}
                        className="group relative px-9 py-4 bg-blue-600 text-white font-bold rounded-full shadow-xl shadow-blue-600/25 text-lg flex items-center gap-3 overflow-hidden"
                    >
                        <span className="relative z-10">Start Analysis</span>
                        <ArrowRight className="relative z-10 group-hover:translate-x-1 transition-transform" />
                        <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-blue-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    </motion.button>

                    <motion.button
                        variants={itemVariants}
                        whileHover={{ scale: 1.05, y: -2 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => navigate('/how-it-works')}
                        className="px-9 py-4 bg-white/60 dark:bg-slate-800/50 backdrop-blur-md text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold rounded-full shadow-lg text-lg hover:bg-white dark:hover:bg-slate-800 transition-colors"
                    >
                        How It Works
                    </motion.button>
                </motion.div>

                {/* Background Blobs (Restored Visually) */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden -z-10">
                    <div className="absolute top-[10%] left-[20%] w-[500px] h-[500px] bg-blue-400/20 rounded-full blur-[130px] mix-blend-multiply dark:mix-blend-screen animate-pulse" />
                    <div className="absolute bottom-[10%] right-[20%] w-[500px] h-[500px] bg-indigo-400/20 rounded-full blur-[130px] mix-blend-multiply dark:mix-blend-screen animate-pulse delay-1000" />
                </div>
            </section>

            {/* Why Choose Us Section */}
            <section className="w-full py-24 px-4 relative z-10">
                <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, margin: "-100px" }}
                    className="max-w-7xl mx-auto"
                >
                    <motion.div variants={itemVariants} className="text-center mb-16 space-y-4">
                        <h2 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white tracking-tight">Why Choose Us?</h2>
                        <p className="text-xl text-slate-600 dark:text-slate-400 font-medium max-w-2xl mx-auto">Validated on 7,000+ clinical cases using state-of-the-art ensemble models.</p>
                    </motion.div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <TiltCard
                            icon={ShieldCheck}
                            title="Accuracy"
                            desc="Surpassing standard automated tools using our custom ResNet50 + EfficientNet ensemble."
                        />
                        <TiltCard
                            icon={Activity}
                            title="Speed"
                            desc="Real-time analysis provides a detailed breakdown of your eye health in under 2 seconds."
                        />
                        <TiltCard
                            icon={CheckCircle2}
                            title="Privacy"
                            desc="Your medical data is processed anonymously. We strictly adhere to privacy standards."
                        />
                    </div>
                </motion.div>
            </section>

            {/* Global 3D Ambient Background (Fixed) */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden -z-50 user-select-none">
                <div className="absolute top-[-10%] left-[-10%] w-[700px] h-[700px] bg-blue-400/20 rounded-full blur-[130px] mix-blend-multiply dark:mix-blend-screen animate-pulse" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[700px] h-[700px] bg-indigo-400/20 rounded-full blur-[130px] mix-blend-multiply dark:mix-blend-screen animate-pulse delay-1000" />
                <div className="absolute top-[40%] left-[40%] w-[600px] h-[600px] bg-purple-400/10 rounded-full blur-[150px] mix-blend-multiply dark:mix-blend-screen animate-pulse delay-2000" />
            </div>



        </motion.div>
    );
};

export default Home;
