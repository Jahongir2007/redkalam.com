import { Button } from "../components/ui/button.jsx";
import { Card, CardContent } from "../components/ui/card.jsx";
import Navbar from "../components/Navbar/Navbar.jsx";
import { motion } from "framer-motion";
import { useAuth, useAdminAuth } from "../hooks/auth.hook.jsx";
import { navigate } from "../Router.jsx";
import DashboardSkeleton from "../components/ui/dashboard.skeleton.jsx";
import { useEffect } from "react";
import {
    PenTool,
    BookOpen,
    Headphones,
    Sparkles,
    ArrowRight,
    CheckCircle2,
    TrendingUp,
    Award,
    Zap,
    Globe
} from "lucide-react";

export default function LandingPage() {
    const isAuth = useAuth();
    const isAdminAuth = useAdminAuth();

    useEffect(() => {
        if (isAuth) {
            navigate("/user");
        } else if (isAdminAuth) {
            navigate("/admin");
        }
    }, [isAuth, isAdminAuth]);

    if (isAuth === null) return <DashboardSkeleton />;

    return (
        <div className="min-h-screen bg-slate-50/50 text-slate-900 antialiased selection:bg-slate-900 selection:text-white">
            {/* Navbar */}
            <Navbar />

            {/* Hero Section */}
            <section className="relative overflow-hidden pt-16 pb-20 md:pt-24 md:pb-28 px-6 max-w-6xl mx-auto text-center">
                {/* Subtle Background Glow */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -z-10 w-[500px] h-[500px] bg-gradient-to-tr from-indigo-200/40 via-sky-200/30 to-rose-200/40 blur-3xl rounded-full pointer-events-none" />

                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-slate-200 shadow-sm text-slate-700 mb-6"
                >
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    <span>All-in-One IELTS Preparation Platform</span>
                </motion.div>

                <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                    className="text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.15] text-slate-900 max-w-4xl mx-auto"
                >
                    Master IELTS Writing, Reading & Listening with AI
                </motion.h1>

                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="mt-6 text-slate-600 text-base md:text-lg max-w-2xl mx-auto leading-relaxed"
                >
                    RedKalam is your complete AI powered preparation suite. Practice Writing with instant evaluations, boost reading comprehension, and refine listening skills to achieve your target band score.
                </motion.p>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                    className="mt-8 flex flex-wrap justify-center items-center gap-4"
                >
                    <Button
                        className="rounded-xl px-7 py-3 text-sm font-semibold shadow-md shadow-slate-900/10 transition-all hover:translate-y-[-1px] flex items-center gap-2"
                        onClick={() => navigate("/register")}
                    >
                        Start Free Practice
                        <ArrowRight className="w-4 h-4" />
                    </Button>
                    <Button
                        variant="outline"
                        className="rounded-xl px-7 py-3 text-sm font-semibold bg-white border-slate-200 hover:bg-slate-50 text-slate-700 shadow-sm transition-all"
                        onClick={() => navigate("/example")}
                    >
                        Explore Examples
                    </Button>
                </motion.div>

                {/* Feature Pill Tags */}
                <div className="mt-12 flex flex-wrap justify-center gap-6 text-xs font-medium text-slate-500">
                    <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Writing Task 1 & 2 AI Evaluation
                    </span>
                    <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Reading Practice Tests
                    </span>
                    <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Listening Modules
                    </span>
                </div>
            </section>

            {/* Modules Supported */}
            <section className="px-6 py-16 max-w-6xl mx-auto space-y-10">
                <div className="text-center space-y-2">
                    <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
                        Everything You Need for IELTS Success
                    </h2>
                    <p className="text-slate-500 text-sm max-w-xl mx-auto">
                        Comprehensive tools tailored specifically for the academic and general training modules.
                    </p>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                    {[
                        {
                            icon: PenTool,
                            color: "text-blue-600",
                            bg: "bg-blue-50",
                            title: "AI Writing Assistant",
                            desc: "Instant band score evaluations, grammar corrections, coherence analysis, and advanced vocabulary suggestions."
                        },
                        {
                            icon: BookOpen,
                            color: "text-emerald-600",
                            bg: "bg-emerald-50",
                            title: "Reading Modules",
                            desc: "Interactive reading tests designed to improve passage analysis, speed, and question accuracy under timed conditions."
                        },
                        {
                            icon: Headphones,
                            color: "text-purple-600",
                            bg: "bg-purple-50",
                            title: "Listening Practice",
                            desc: "Authentic audio tasks and practice tests to sharpen your listening comprehension and note-taking speed."
                        }
                    ].map((item, i) => (
                        <Card key={i} className="rounded-2xl border border-slate-200/80 bg-white shadow-sm hover:shadow-md transition-all">
                            <CardContent className="p-6 space-y-4">
                                <div className={`p-3 rounded-xl w-fit ${item.bg} ${item.color}`}>
                                    <item.icon className="w-6 h-6" />
                                </div>
                                <h3 className="font-bold text-lg text-slate-900">{item.title}</h3>
                                <p className="text-slate-600 text-sm leading-relaxed">{item.desc}</p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </section>

            {/* Highlights Section */}
            <section className="px-6 py-16 bg-white border-y border-slate-200/60">
                <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-8">
                    <div className="flex gap-4 items-start">
                        <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl shrink-0">
                            <Award className="w-5 h-5" />
                        </div>
                        <div>
                            <h4 className="font-semibold text-slate-900 text-base">Accurate Scoring</h4>
                            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                Powered by criteria mapped closely to official band score rubrics.
                            </p>
                        </div>
                    </div>

                    <div className="flex gap-4 items-start">
                        <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl shrink-0">
                            <Zap className="w-5 h-5" />
                        </div>
                        <div>
                            <h4 className="font-semibold text-slate-900 text-base">Instant Feedback</h4>
                            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                No need to wait days for a tutor; receive real-time detailed feedback.
                            </p>
                        </div>
                    </div>

                    <div className="flex gap-4 items-start">
                        <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl shrink-0">
                            <TrendingUp className="w-5 h-5" />
                        </div>
                        <div>
                            <h4 className="font-semibold text-slate-900 text-base">Progress Tracking</h4>
                            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                Monitor your score improvements over time across writing and tests.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* How it works */}
            <section className="py-20 px-6 max-w-5xl mx-auto text-center space-y-12">
                <div className="space-y-2">
                    <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
                        Three Steps to Target Score
                    </h2>
                    <p className="text-slate-500 text-sm max-w-lg mx-auto">
                        Simple, structured workflows designed to make daily practice seamless.
                    </p>
                </div>

                <div className="grid md:grid-cols-3 gap-8 relative">
                    {[
                        {
                            step: "01",
                            title: "Select & Practice",
                            desc: "Choose a writing prompt, reading passage, or listening audio test."
                        },
                        {
                            step: "02",
                            title: "Get AI Insights",
                            desc: "Receive actionable feedback, band scores, and highlighted key errors."
                        },
                        {
                            step: "03",
                            title: "Refine & Score High",
                            desc: "Apply the feedback, practice regularly, and build confidence."
                        }
                    ].map((item, i) => (
                        <div key={i} className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm relative flex flex-col items-center">
                            <span className="text-3xl font-black text-slate-300 mb-2">{item.step}</span>
                            <h3 className="font-bold text-slate-900 text-base">{item.title}</h3>
                            <p className="text-xs text-slate-500 mt-2 leading-relaxed">{item.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* CTA Section */}
            <section className="px-6 py-12 max-w-6xl mx-auto">
                <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-3xl p-10 md:p-14 text-center text-white shadow-xl shadow-slate-900/10 space-y-6">
                    <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
                        Ready to Boost Your Band Score?
                    </h2>
                    <p className="text-slate-300 text-sm md:text-base max-w-xl mx-auto leading-relaxed">
                        Join students using RedKalam to practice IELTS Writing, Reading, and Listening effectively.
                    </p>
                    <div>
                        <Button
                            className="rounded-xl px-8 py-3 bg-white hover:bg-slate-100 !text-slate-900 font-semibold shadow-md transition-all"
                            onClick={() => navigate("/register")}
                        >
                            Get Started with RedKalam
                        </Button>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="border-t border-slate-200/80 bg-white py-8 text-center text-xs text-slate-500">
                <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                        <Globe className="w-4 h-4 text-slate-500" /> RedKalam IELTS
                    </div>
                    <p>© {new Date().getFullYear()} RedKalam. All rights reserved.</p>
                </div>
            </footer>
        </div>
    );
}