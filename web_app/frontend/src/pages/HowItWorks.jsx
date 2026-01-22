import { UploadCloud, Eye, Zap, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

const HowItWorks = () => {
    const steps = [
        {
            icon: UploadCloud,
            title: "1. Upload Image",
            desc: "Capture a macro shot of your eye or upload an existing photo. Ensure good lighting and focus on the pupil."
        },
        {
            icon: Eye,
            title: "2. Eye & Face Detection",
            desc: "We first detect the face and then crop individual eyes. Even if you upload a full face photo, we'll isolate the eyes for precise analysis."
        },
        {
            icon: Zap,
            title: "3. Deep Learning Analysis",
            desc: "The cropped eye is processed by an ensemble of ResNet50 and EfficientNet models trained on thousands of clinical datasets to classify cataract presence."
        },
        {
            icon: FileText,
            title: "4. Instant Report",
            desc: "Receive a downloadable PDF report with confidence scores and actionable medical recommendations."
        }
    ];

    return (
        <div className="max-w-5xl mx-auto space-y-16 py-8">
            <div className="text-center space-y-4">
                <h2 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-cyan-500">How It Works</h2>
                <p className="text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
                    Our process combines advanced computer vision with medical diagnostics to provide instant, reliable results.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
                {/* Connecting Line (Desktop) */}
                <div className="hidden lg:block absolute top-[2.5rem] left-[10%] right-[10%] h-0.5 bg-gradient-to-r from-blue-200 via-blue-400 to-blue-200 -z-10" />

                {steps.map((step, idx) => (
                    <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        whileHover={{ y: -10, scale: 1.02 }}
                        className="flex flex-col items-center text-center space-y-4 bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 relative z-10"
                    >
                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 transform transition-transform hover:rotate-6 duration-300">
                            <step.icon size={32} />
                        </div>
                        <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">{step.title}</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                            {step.desc}
                        </p>
                    </motion.div>
                ))}
            </div>
        </div>
    );
};

export default HowItWorks;
