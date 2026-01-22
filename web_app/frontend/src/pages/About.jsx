import { motion } from 'framer-motion';
import { Github, Mail, Linkedin, Globe } from 'lucide-react';

const About = () => {
    return (
        <div className="max-w-4xl mx-auto space-y-12 pb-12">
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center space-y-4"
            >
                <h2 className="text-4xl font-bold text-slate-900 dark:text-white">About The Project</h2>
                <p className="text-xl text-slate-500 max-w-2xl mx-auto">
                    Bridging the gap between advanced deep learning and accessible healthcare.
                </p>
            </motion.div>

            <motion.div
                whileHover={{ scale: 1.01 }}
                className="glass-panel p-8 md:p-12 space-y-6"
            >
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Our Mission</h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed text-lg">
                    Cataracts are a leading cause of blindness worldwide. Early detection is crucial.
                    Our mission is to democratize access to clinical-grade eye screening using the power of AI.
                    We employ a <strong>Hybrid Ensemble Model (ResNet50 + EfficientNet)</strong> achieving &gt;98% accuracy.
                    Our system now features <strong>Robust Detection Logic</strong> capable of handling macro shots, partial faces, and challenging angles.
                </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <motion.div
                    whileHover={{ y: -5 }}
                    className="glass-panel p-8 space-y-4"
                >
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white">The Technology</h3>
                    <ul className="space-y-3 text-slate-600 dark:text-slate-400">
                        <li className="flex items-center gap-2">
                            <span className="w-2 h-2 bg-blue-500 rounded-full" />
                            <span>Hybrid Ensemble (ResNet50 + EfficientNet)</span>
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="w-2 h-2 bg-blue-500 rounded-full" />
                            <span>CLAHE Image Preprocessing</span>
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="w-2 h-2 bg-blue-500 rounded-full" />
                            <span>Test-Time Augmentation (SOTA TTA)</span>
                        </li>
                        <li className="flex items-center gap-2">
                            <span className="w-2 h-2 bg-blue-500 rounded-full" />
                            <span>Haar Cascade Face & Eye Detection</span>
                        </li>
                    </ul>
                </motion.div>

                <motion.div
                    whileHover={{ y: -5 }}
                    className="glass-panel p-8 space-y-4"
                >
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white">Contact Us</h3>
                    <p className="text-slate-600 dark:text-slate-400">
                        Have questions or interested in collaboration? Reach out to our team.
                    </p>
                    <div className="flex gap-4 pt-4">
                        <motion.a whileHover={{ scale: 1.1 }} href="mailto:bhaskarshasanktutika@gmail.com" className="p-2 bg-slate-100 dark:bg-slate-800 rounded-full hover:bg-blue-100 hover:text-blue-600 transition-colors">
                            <Mail size={24} />
                        </motion.a>
                        <motion.a whileHover={{ scale: 1.1 }} href="https://github.com/shasankk" target="_blank" rel="noopener noreferrer" className="p-2 bg-slate-100 dark:bg-slate-800 rounded-full hover:bg-gray-200 hover:text-black transition-colors">
                            <Github size={24} />
                        </motion.a>
                        <motion.a whileHover={{ scale: 1.1 }} href="https://www.linkedin.com/in/bhaskarshasank/" target="_blank" rel="noopener noreferrer" className="p-2 bg-slate-100 dark:bg-slate-800 rounded-full hover:bg-blue-50 dark:hover:bg-blue-900 hover:text-blue-700 transition-colors">
                            <Linkedin size={24} />
                        </motion.a>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default About;
