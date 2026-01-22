import { BarChart2, TrendingUp, Grid, Shield } from 'lucide-react';
import { motion, useMotionValue, useTransform, useSpring } from 'framer-motion';
import { useRef } from 'react';
import MatrixImg from '../assets/Confusion_matrix.png';
import AccImg from '../assets/accuracy.png';
import LossImg from '../assets/loss.png';
import RocImg from '../assets/roc.png';

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { staggerChildren: 0.1, delayChildren: 0.1 }
    }
};

const itemVariants = {
    hidden: { opacity: 0, y: 30, scale: 0.95 },
    visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: { type: "spring", stiffness: 60, damping: 20 }
    }
};

const TiltMetricCard = ({ m }) => {
    const ref = useRef(null);
    const x = useMotionValue(0);
    const y = useMotionValue(0);

    const mouseXSpring = useSpring(x, { stiffness: 300, damping: 30 });
    const mouseYSpring = useSpring(y, { stiffness: 300, damping: 30 });

    const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["8deg", "-8deg"]);
    const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-8deg", "8deg"]);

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
            className="glass-panel p-6 space-y-4 shadow-xl perspective-1000 cursor-default group"
        >
            <div
                style={{ transform: "translateZ(30px)" }}
                className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3"
            >
                <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg group-hover:scale-110 transition-transform">
                    <m.icon className="text-blue-600 dark:text-blue-400" size={24} />
                </div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-white">{m.title}</h3>
            </div>

            <div
                style={{ transform: "translateZ(20px)" }}
                className="aspect-video bg-white dark:bg-slate-800 rounded-lg overflow-hidden flex items-center justify-center border border-slate-200 dark:border-slate-700 relative shadow-sm"
            >
                <img src={m.img} alt={m.title} className="w-full h-full object-contain" />
            </div>

            <p
                style={{ transform: "translateZ(10px)" }}
                className="text-sm text-slate-600 dark:text-slate-400 font-medium"
            >
                {m.desc}
            </p>

            {/* Specular Highlight */}
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
        </motion.div>
    );
};

const Performance = () => {
    const metrics = [
        {
            title: "Confusion Matrix",
            img: MatrixImg,
            desc: "Visualizes the True Positives vs False Positives across classes.",
            icon: Grid
        },
        {
            title: "Accuracy Curves",
            img: AccImg,
            desc: "Tracking validation accuracy over 50 epochs of training.",
            icon: Shield
        },
        {
            title: "Loss Curves",
            img: LossImg,
            desc: "Cross-Entropy Loss reduction showing model convergence.",
            icon: TrendingUp
        },
        {
            title: "ROC Curve",
            img: RocImg,
            desc: "Receiver Operating Characteristic performance trade-off.",
            icon: BarChart2
        }
    ];

    return (
        <motion.div
            initial="hidden"
            animate="visible"
            variants={containerVariants}
            className="max-w-7xl mx-auto space-y-12 py-8 px-4"
        >
            <div className="text-center space-y-4">
                <motion.h2
                    variants={itemVariants}
                    className="text-4xl font-bold text-slate-900 dark:text-white"
                >
                    Model Performance
                </motion.h2>
                <motion.div variants={itemVariants} className="w-24 h-1.5 bg-gradient-to-r from-blue-500 to-indigo-500 mx-auto rounded-full" />
                <motion.p variants={itemVariants} className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto font-medium">
                    Transparent validation metrics from our training phase on 7,000+ clinical images.
                </motion.p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {metrics.map((m, i) => (
                    <TiltMetricCard key={i} m={m} />
                ))}
            </div>
        </motion.div>
    );
};

export default Performance;
