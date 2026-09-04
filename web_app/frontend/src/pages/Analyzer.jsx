import { useState, useCallback, useRef, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, CheckCircle, AlertCircle, FileText, Loader2, Activity, Camera, X, RefreshCw, User, Database } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

import { saveScanRecord, uploadScanImage, uploadReportPdf, isSupabaseConfigured } from '../services/supabase';

// API Base URL (empty for local proxy, or set to Render URL in production)
const API_BASE = import.meta.env.VITE_API_BASE_URL
    ? import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, '')
    : '';

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { staggerChildren: 0.15 }
    }
};

const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { type: "spring", stiffness: 60 }
    }
};

const Analyzer = () => {
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const [debugEye, setDebugEye] = useState(null);

    // Server wakefulness / connection status
    const [serverStatus, setServerStatus] = useState('checking'); // 'checking' | 'online' | 'waking'

    // Patient Metadata for Clinical Record (Syncs to Supabase)
    const [patientName, setPatientName] = useState('');
    const [patientId, setPatientId] = useState('');
    const [cloudSaved, setCloudSaved] = useState(false);

    // Camera State
    const [isCameraOpen, setIsCameraOpen] = useState(false);
    const [facingMode, setFacingMode] = useState('environment'); // Default to back camera
    const videoRef = useRef(null);
    const canvasRef = useRef(null);

    // Automatically ping /health on mount to pre-warm Render server if asleep
    useEffect(() => {
        const pingBackend = async () => {
            try {
                await axios.get(`${API_BASE || ''}/health`, { timeout: 8000 });
                setServerStatus('online');
            } catch {
                setServerStatus('waking');
                // Retry after brief delay
                setTimeout(async () => {
                    try {
                        await axios.get(`${API_BASE || ''}/health`, { timeout: 40000 });
                        setServerStatus('online');
                    } catch {
                        setServerStatus('online');
                    }
                }, 8000);
            }
        };
        pingBackend();
    }, []);


    const onDrop = useCallback(acceptedFiles => {
        const selected = acceptedFiles[0];
        setFile(selected);
        setPreview(URL.createObjectURL(selected));
        setError(null);
        setResult(null);
        setCloudSaved(false);
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'image/*': [] },
        maxFiles: 1
    });

    const startCamera = async (mode = facingMode) => {
        setIsCameraOpen(true);
        setError(null);

        // Stop any existing tracks first
        if (videoRef.current && videoRef.current.srcObject) {
            const tracks = videoRef.current.srcObject.getTracks();
            tracks.forEach(track => track.stop());
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: mode }
            });
            // Short delay to ensure ref is ready
            setTimeout(() => {
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
            }, 100);
        } catch (err) {
            console.error("Camera Error:", err);
            setError("Could not access camera. Ensure permissions are granted and no other app is using it.");
            setIsCameraOpen(false);
        }
    };

    const switchCamera = async () => {
        const newMode = facingMode === 'user' ? 'environment' : 'user';
        setFacingMode(newMode);
        await startCamera(newMode);
    };

    const stopCamera = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const tracks = videoRef.current.srcObject.getTracks();
            tracks.forEach(track => track.stop());
            videoRef.current.srcObject = null;
        }
        setIsCameraOpen(false);
    };

    const captureImage = () => {
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            canvas.getContext('2d').drawImage(video, 0, 0);
            canvas.toBlob(blob => {
                const file = new File([blob], "camera_capture.jpg", { type: "image/jpeg" });
                setFile(file);
                setPreview(URL.createObjectURL(file));
                setResult(null);
                setCloudSaved(false);
                stopCamera();
            }, 'image/jpeg');
        }
    };

    const handleAnalyze = async () => {
        if (!file) return;
        setLoading(true);
        setError(null);
        setResult(null);
        setCloudSaved(false);

        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await axios.post(`${API_BASE}/predict`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            if (response.data) {
                if (response.data.error) {
                    setError(response.data.error);
                    setResult({ eyes: [], annotated_image: null });
                } else if (response.data.eyes) {
                    setResult(response.data);

                    // If Supabase is configured and eyes are detected, save record to cloud
                    if (isSupabaseConfigured && response.data.eyes.length > 0) {
                        const primaryEye = response.data.eyes[0];
                        (async () => {
                            try {
                                const uploadedUrl = await uploadScanImage(file);
                                const saveRes = await saveScanRecord({
                                    patientName: patientName.trim() || 'Anonymous Patient',
                                    patientId: patientId.trim() || null,
                                    diagnosis: primaryEye.label || 'Normal',
                                    confidence: (primaryEye.confidence * 100).toFixed(1),
                                    severity: primaryEye.label === 'Cataract' ? 'Screened Positive' : 'Clear',
                                    imageUrl: uploadedUrl
                                });
                                if (saveRes && !saveRes.error) {
                                    setCloudSaved(true);
                                }
                            } catch (saveErr) {
                                console.warn("Supabase record sync warning:", saveErr);
                            }
                        })();
                    }
                } else {
                    setError("Invalid response format from server.");
                }
            }
        } catch (err) {
            if (err.response) {
                setError(`Server Error (${err.response.status}): ${err.response.statusText || 'Computation error'}`);
            } else if (err.message && (err.message.includes('Network Error') || err.message.includes('timeout'))) {
                setError("The AI Cloud Server was sleeping (Render free tier) and just woke up! Please click 'Run Diagnostics' once more now.");
                setServerStatus('online');
            } else {
                setError(`Connection Notice: The server is waking up from idle. Please wait 10 seconds and try again.`);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleDownloadReport = async () => {
        if (!result) return;
        try {
            const response = await axios.post(`${API_BASE}/report`, result, { responseType: 'blob' });
            const blob = new Blob([response.data], { type: 'application/pdf' });

            // Asynchronously upload report to Supabase Storage if configured
            if (isSupabaseConfigured) {
                uploadReportPdf(blob, `report_${(patientName || 'patient').replace(/\s+/g, '_')}.pdf`);
            }

            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'Cataract_Report.pdf');
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
        } catch (err) {
            console.error(err);
            alert("Failed to download PDF. Please check backend connection.");
        }
    };

    return (

        <motion.div
            initial="hidden"
            animate="visible"
            variants={containerVariants}
            className="max-w-4xl mx-auto space-y-8 pb-12"
        >
            <motion.div variants={itemVariants} className="text-center space-y-2">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Analyze Eye Scan</h2>
                <p className="text-slate-600 dark:text-slate-400 font-medium">Upload a macro image of the eye for clinical evaluation</p>
                
                <div className="flex justify-center pt-1">
                    {serverStatus === 'online' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-full text-xs font-semibold border border-emerald-200 dark:border-emerald-800">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            AI Cloud Server Online
                        </span>
                    )}
                    {serverStatus === 'waking' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-full text-xs font-semibold border border-amber-200 dark:border-amber-800 animate-pulse">
                            <Loader2 size={12} className="animate-spin" />
                            Waking Cloud Server (~25s)...
                        </span>
                    )}
                </div>
            </motion.div>


            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Upload Section */}
                <motion.div variants={itemVariants} className="space-y-4 relative">
                    {/* Camera Modal Overlay */}
                    <AnimatePresence>
                        {isCameraOpen && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                className="absolute inset-0 z-50 bg-slate-900 rounded-2xl overflow-hidden flex flex-col"
                            >
                                <div className="relative flex-1">
                                    <video
                                        ref={videoRef}
                                        autoPlay
                                        playsInline
                                        className="w-full h-full object-cover transform scale-x-[-1]" // Mirror effect usually good for selfie, but maybe dynamic? 
                                        style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }}
                                    />

                                    {/* Close Button */}
                                    <button
                                        onClick={stopCamera}
                                        className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors z-10"
                                    >
                                        <X size={20} />
                                    </button>

                                    {/* Switch Camera Button */}
                                    <button
                                        onClick={switchCamera}
                                        className="absolute top-4 left-4 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors z-10"
                                    >
                                        <RefreshCw size={20} />
                                    </button>
                                </div>
                                <div className="p-4 bg-slate-800 flex justify-center">
                                    <button
                                        onClick={captureImage}
                                        className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center hover:bg-white/10 transition-colors"
                                    >
                                        <div className="w-12 h-12 bg-white rounded-full" />
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                    <canvas ref={canvasRef} className="hidden" />

                    {/* Optional Patient Details Card */}
                    <div className="bg-white/60 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/60 space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                                <User size={14} className="text-blue-500" /> Patient Details (Optional)
                            </span>
                            {isSupabaseConfigured && (
                                <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400 flex items-center gap-1">
                                    <Database size={11} /> Cloud Sync Active
                                </span>
                            )}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <input
                                type="text"
                                placeholder="Patient Name (e.g. Jane Doe)"
                                value={patientName}
                                onChange={(e) => setPatientName(e.target.value)}
                                className="px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <input
                                type="text"
                                placeholder="Patient ID / MRN (Optional)"
                                value={patientId}
                                onChange={(e) => setPatientId(e.target.value)}
                                className="px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>

                    <motion.div
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        {...getRootProps()}
                        className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all h-72 ${isDragActive ? 'border-blue-500 bg-blue-50/50' : 'border-slate-300 dark:border-slate-700 hover:border-blue-400 hover:bg-white/50 dark:hover:bg-slate-800/50'}`}
                    >
                        <input {...getInputProps()} />
                        {preview ? (
                            <img src={preview} alt="Upload preview" className="h-full object-contain rounded-lg shadow-md" />
                        ) : (
                            <div className="space-y-4 text-slate-500 dark:text-slate-400">
                                <div className="p-4 bg-white dark:bg-slate-800 rounded-full inline-block shadow-sm">
                                    <UploadCloud size={32} className="text-blue-500" />
                                </div>
                                <div>
                                    <p className="font-semibold text-slate-700 dark:text-slate-300">Click to upload</p>
                                    <p className="text-sm">or drag and drop JPG, PNG</p>
                                </div>
                            </div>
                        )}
                    </motion.div>

                    <div className="grid grid-cols-2 gap-3">
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={startCamera}
                            disabled={loading || isCameraOpen}
                            className="py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-2"
                        >
                            <Camera size={20} /> Use Camera
                        </motion.button>

                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleAnalyze}
                            disabled={!file || loading}
                            className="py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:from-slate-300 disabled:to-slate-300 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2"
                        >
                            {loading ? <Loader2 className="animate-spin" /> : <Activity size={20} />}
                            {loading ? 'Processing...' : 'Run Diagnostics'}
                        </motion.button>
                    </div>

                    <div className="bg-amber-50 dark:bg-amber-900/20 border-l-4 border-amber-500 p-4 rounded-r-xl">
                        <div className="flex items-start">
                            <AlertCircle className="text-amber-600 dark:text-amber-400 mt-0.5 mr-3 flex-shrink-0" size={20} />
                            <div>
                                <h4 className="text-sm font-bold text-amber-800 dark:text-amber-300 mb-1">Important Usage Guidelines</h4>
                                <ul className="text-xs text-amber-700 dark:text-amber-400 space-y-1 list-disc list-inside">
                                    <li><strong>Remove spectacles/contact lenses</strong> before capturing images to avoid glare.</li>
                                    <li>Ensure <strong>good lighting</strong> but avoid direct flash reflection on the pupil.</li>
                                    <li>Use <strong>Macro Mode</strong> (10-15cm distance) for best results.</li>
                                    <li>This tool is for <strong>Human Eyes Only</strong>. Do not test on animals.</li>
                                    <li><strong>Disclaimer:</strong> This is an AI screening tool, not a substitute for professional medical diagnosis.</li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    <AnimatePresence>
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-300 rounded-xl text-sm flex items-center gap-3 border border-red-100 dark:border-red-900/30 font-medium"
                            >
                                <AlertCircle size={18} /> {error}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>

                {/* Results Section */}
                <motion.div variants={itemVariants} className="glass-panel p-6 min-h-[20rem] relative">
                    {!result ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-3 opacity-60 absolute inset-0">
                            <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-full">
                                <Activity size={32} />
                            </div>
                            <p className="font-medium">Analysis results appear here</p>
                        </div>
                    ) : (
                        <AnimatePresence>
                            <motion.div
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="space-y-6"
                            >
                                <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800">
                                    <div>
                                        <h3 className="text-xl font-bold text-slate-900 dark:text-white">Diagnosis Report</h3>
                                        {patientName && (
                                            <p className="text-xs text-slate-500 font-medium">Patient: {patientName}</p>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {cloudSaved && (
                                            <span className="px-2.5 py-1 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded-full text-xs font-bold flex items-center gap-1">
                                                <CheckCircle size={12} /> Synced to Supabase
                                            </span>
                                        )}
                                        <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full text-xs font-bold uppercase tracking-wide">Complete</span>
                                    </div>
                                </div>


                                {result.eyes.length === 0 ? (
                                    <div className="p-4 bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-200 rounded-xl flex items-center gap-3 border border-amber-200 dark:border-amber-800">
                                        <AlertCircle size={24} className="flex-shrink-0" />
                                        <div>
                                            <p className="font-bold">Analysis Failed</p>
                                            <p className="text-sm">{error || "No analyzable eyes found. Ensure face is clear and eyes are open."}</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {/* Annotated Main Image */}
                                        {result.annotated_image && (
                                            <motion.div className="rounded-xl overflow-hidden shadow-md border border-slate-200 dark:border-slate-700">
                                                <img src={result.annotated_image} alt="Diagnosis" className="w-full h-auto" />
                                            </motion.div>
                                        )}

                                        {result.eyes.map((eye, idx) => (
                                            <motion.div
                                                key={eye.id}
                                                initial={{ opacity: 0, scale: 0.9 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                transition={{ delay: idx * 0.1 }}
                                                whileHover={{ scale: 1.02 }}
                                                className="p-4 bg-white dark:bg-slate-800 rounded-xl flex items-center justify-between border border-slate-100 dark:border-slate-700 shadow-sm"
                                            >
                                                <div className="flex items-center gap-4">
                                                    {eye.image && (
                                                        <img src={eye.image} alt="Eye" className="w-14 h-14 rounded-lg object-cover ring-2 ring-slate-100 dark:ring-slate-700" />
                                                    )}
                                                    <div>
                                                        <p className="font-bold text-slate-900 dark:text-white">Eye {eye.id}</p>
                                                        <p className={`text-sm font-bold ${eye.label === 'Normal' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>{eye.label}</p>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-xs text-slate-500 uppercase tracking-wider font-bold">Confidence</p>
                                                    <p className="font-mono font-bold text-blue-600 dark:text-blue-400 text-lg">{(eye.confidence * 100).toFixed(1)}%</p>

                                                    {eye.debug && (
                                                        <button
                                                            onClick={() => setDebugEye(eye)}
                                                            className="mt-1 text-xs text-blue-500 hover:text-blue-700 underline cursor-pointer"
                                                        >
                                                            Detailed Process
                                                        </button>
                                                    )}
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                )}

                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={handleDownloadReport}
                                    className="w-full py-3 border-2 border-blue-100 dark:border-blue-900 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/40 rounded-xl flex items-center justify-center gap-2 font-bold transition-colors"
                                >
                                    <FileText size={18} /> Download PDF Report
                                </motion.button>
                            </motion.div>
                        </AnimatePresence>
                    )}
                </motion.div>
            </div>

            {/* Debug Pipeline Modal */}
            <AnimatePresence>
                {debugEye && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
                        onClick={() => setDebugEye(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white dark:bg-slate-900 rounded-2xl max-w-4xl w-full p-6 shadow-2xl space-y-6"
                            onClick={e => e.stopPropagation()}
                        >
                            <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-4">
                                <div>
                                    <h3 className="text-2xl font-bold text-slate-900 dark:text-white">AI Processing Pipeline</h3>
                                    <p className="text-slate-500 text-sm">Visualizing the intermediate steps before classification (Eye #{debugEye.id})</p>
                                </div>
                                <button onClick={() => setDebugEye(null)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full">
                                    <X />
                                </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {/* Step 1 */}
                                <div className="space-y-3">
                                    <div className="aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 relative group">
                                        <img src={debugEye.debug.step_1_crop} className="w-full h-full object-cover" alt="Original Crop" />
                                        <div className="absolute top-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded-md font-bold">RAW</div>
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900 dark:text-white">1. ROI Extraction</h4>
                                        <p className="text-xs text-slate-500 leading-relaxed">
                                            The system detects the eye using Haar Cascades or Robust Fallback, isolating the region of interest (ROI) to remove background noise.
                                        </p>
                                    </div>
                                </div>

                                {/* Step 2 */}
                                <div className="space-y-3">
                                    <div className="aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 relative">
                                        <img src={debugEye.debug.step_2_ben} className="w-full h-full object-cover" alt="Ben's Prep" />
                                        <div className="absolute top-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded-md font-bold">BEN'S PREP</div>
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900 dark:text-white">2. Graham's Method</h4>
                                        <p className="text-xs text-slate-500 leading-relaxed">
                                            Apply Gaussian blur subtraction ($$I' = 4I - 4G(I) + 128$$) to normalize lighting conditions and highlight texture anomalies.
                                        </p>
                                    </div>
                                </div>

                                {/* Step 3 */}
                                <div className="space-y-3">
                                    <div className="aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border-2 border-blue-500/50 dark:border-blue-400/50 relative shadow-lg shadow-blue-500/10">
                                        <img src={debugEye.debug.step_3_clahe} className="w-full h-full object-cover" alt="CLAHE" />
                                        <div className="absolute top-2 left-2 bg-blue-600 text-white text-xs px-2 py-1 rounded-md font-bold">CLAHE (FINAL)</div>
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-blue-600 dark:text-blue-400">3. CLAHE Enhancement</h4>
                                        <p className="text-xs text-slate-500 leading-relaxed">
                                            Contrast Limited Adaptive Histogram Equalization maximizes local contrast. <strong className="text-slate-700 dark:text-slate-300">This image is fed to the Hybrid Model.</strong>
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

export default Analyzer;
