import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Analyzer from './pages/Analyzer';
import History from './pages/History';
import Performance from './pages/Performance';
import HowItWorks from './pages/HowItWorks';
import FAQ from './pages/FAQ';
import About from './pages/About';

function App() {
    return (
        <Router>
            <div className="min-h-screen flex flex-col relative overflow-hidden">
                {/* Background Elements */}
                <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-0">
                    <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500/10 rounded-full blur-[100px]" />
                    <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-cyan-500/10 rounded-full blur-[100px]" />
                </div>

                <Navbar />

                <main className="flex-grow z-10 pt-20 px-4 max-w-7xl mx-auto w-full">
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/analyze" element={<Analyzer />} />
                        <Route path="/history" element={<History />} />
                        <Route path="/performance" element={<Performance />} />
                        <Route path="/how-it-works" element={<HowItWorks />} />
                        <Route path="/faq" element={<FAQ />} />
                        <Route path="/about" element={<About />} />
                    </Routes>
                </main>


                <footer className="py-8 text-center text-slate-500 text-sm z-10">
                    © 2026 Cataract AI. Medical precision meeting robust technology.
                </footer>
            </div>
        </Router>
    );
}

export default App;
