import { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, HelpCircle } from 'lucide-react';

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

const FAQItem = ({ question, answer }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <motion.div variants={itemVariants} className="border-b border-slate-200 dark:border-slate-800 last:border-0">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full py-6 flex items-center justify-between text-left focus:outline-none group"
            >
                <span className="text-lg font-semibold text-slate-800 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{question}</span>
                <ChevronDown className={`text-slate-400 transition-transform duration-300 ${isOpen ? 'rotate-180 text-blue-500' : ''}`} />
            </button>
            <motion.div
                initial={false}
                animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
                className="overflow-hidden"
            >
                <p className="pb-6 text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                    {answer}
                </p>
            </motion.div>
        </motion.div>
    );
};

const FAQ = () => {
    return (
        <motion.div
            initial="hidden"
            animate="visible"
            variants={containerVariants}
            className="max-w-4xl mx-auto space-y-12 pb-12 px-4"
        >
            <motion.div variants={itemVariants} className="text-center space-y-4 pt-10">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50/80 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 text-sm font-bold border border-blue-200 dark:border-blue-800/50 backdrop-blur-sm shadow-sm">
                    <HelpCircle size={16} />
                    <span>Support Center</span>
                </div>
                <h1 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white">Frequently Asked Questions</h1>
                <p className="text-xl text-slate-500 max-w-2xl mx-auto">
                    Everything you need to know about the Cataract Detection system, how it works, and how your data is handled.
                </p>
            </motion.div>

            <motion.div
                variants={itemVariants}
                className="glass-panel p-8 md:p-12 shadow-2xl"
            >
                <div className="space-y-2">
                    <FAQItem
                        question="How accurate is the detection?"
                        answer="Our model achieves 98.34% accuracy on test datasets (SOTA TTA), validated against expert ophthalmologist diagnoses."
                    />
                    <FAQItem
                        question="Is this a replacement for a doctor?"
                        answer="No. This is a screening tool. While highly accurate, we always recommend consulting a professional ophthalmologist for a final diagnosis."
                    />
                    <FAQItem
                        question="How are my images handled?"
                        answer="Images are processed in real-time RAM and are discarded immediately after analysis. We do not store biometric data."
                    />
                    <FAQItem
                        question="What conditions does it detect?"
                        answer="Currently specialized for Cataracts. Future updates will include Diabetic Retinopathy and Glaucoma screening."
                    />
                    <FAQItem
                        question="Is this service free to use?"
                        answer="Yes, our cataract detection tool is 100% free for everyone, aiming to democratize accessible eye care."
                    />
                    <FAQItem
                        question="How does the AI actually work?"
                        answer="It analyzes distinct patterns in the eye's lens. Cataracts cause clouding that our Deep Learning model identifies by comparing against thousands of healthy vs. cataract examples."
                    />
                    <FAQItem
                        question="Can I use this on my phone?"
                        answer="Absolutely. Our web application is fully responsive and works seamlessly on all mobile devices and tablets."
                    />
                    <FAQItem
                        question="What image formats are supported?"
                        answer="We support standard image formats including JPG, PNG, and JPEG. High-resolution images provide the best results."
                    />
                    <FAQItem
                        question="Do I need to sign up?"
                        answer="No account is required. You can perform instant analysis anonymously without any registration."
                    />
                </div>
            </motion.div>
        </motion.div>
    );
};

export default FAQ;
