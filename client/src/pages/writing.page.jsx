import { useState, useEffect } from "react";
import { Button } from "../components/ui/button.jsx";
import { Card, CardContent } from "../components/ui/card.jsx";
import { useAuth } from "../hooks/auth.hook.jsx";
import DashboardSkeleton from "../components/ui/dashboard.skeleton.jsx";
import { navigate } from "../Router.jsx";
import UserNavbar from "../components/Navbar/usernavbar.jsx";
import { Copy, Download, Sparkles, CheckCircle2, Loader2, BookOpen, AlertCircle } from "lucide-react";
import { serverHost } from "../config/serverhost.jsx";
import { socket } from "../socket.js";
import { MIN_ESSAY_WORDS, MAX_ESSAY_WORDS } from "../config/essay.js";
import { SOMETHING_WENT_WRONG } from "../config/messages.js";

export default function WritePage() {
    const [essay, setEssay] = useState("");
    const [topic, setTopic] = useState("");
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [sufficientWordCount, setSufficientWordCount] = useState(false);
    // Why the server refused the essay, such as the daily limit
    const [serverMessage, setServerMessage] = useState("");
    const [essayIdForDownloadPDF, setEssayIdForDownloadPDF] = useState(null);
    const [copied, setCopied] = useState(false);
    const isAuth = useAuth();

    // Live essay results. The server verifies the login token sent in socket.js and
    // puts this socket in the user's own room, so there is nothing to "join" here.
    useEffect(() => {
        const handleConnectError = (err) => {
            // Expired or invalid token: the server refuses the connection
            if (err?.message === "Unauthorized") {
                localStorage.removeItem("userToken");
                navigate("/login");
            }
        };

        socket.on("connect_error", handleConnectError);
        socket.connect();

        return () => {
            socket.off("connect_error", handleConnectError);
            socket.disconnect();
        };
    }, []);

    // Load draft
    useEffect(() => {
        const saved = localStorage.getItem("essayDraft");
        if (saved) setEssay(saved);

        const savedEssayTopic = localStorage.getItem("essayTopicDraft");
        if (savedEssayTopic) setTopic(savedEssayTopic);
    }, []);

    // Save draft
    useEffect(() => {
        if (essay.trim()) localStorage.setItem("essayDraft", essay);
        if (topic?.trim()) localStorage.setItem("essayTopicDraft", topic);
    }, [essay, topic]);

    useEffect(() => {
        const handleEssayCompleted = (data) => {
            setResult(data.result);
            setEssayIdForDownloadPDF(data.essayId);
            setLoading(false);
        };

        socket.on("essay-completed", handleEssayCompleted);

        return () => {
            socket.off("essay-completed", handleEssayCompleted);
        };
    }, []);

    const loadingSteps = [
        "Analyzing essay structure...",
        "Checking grammar & punctuation...",
        "Evaluating vocabulary diversity...",
        "Calculating band score breakdown..."
    ];

    const [messageIndex, setMessageIndex] = useState(0);

    useEffect(() => {
        if (!loading) return;

        const interval = setInterval(() => {
            setMessageIndex((prev) => (prev + 1) % loadingSteps.length);
        }, 2500);

        return () => clearInterval(interval);
    }, [loading]);

    if (isAuth === null) return <DashboardSkeleton />;

    if (!isAuth) {
        navigate("/login");
        return null;
    }

    const wordCount = essay.trim() ? essay.trim().split(/\s+/).length : 0;
    const tooLong = wordCount > MAX_ESSAY_WORDS;

    const handleSubmit = async () => {
        if (wordCount < MIN_ESSAY_WORDS) {
            setSufficientWordCount(true);
            return;
        }
        if (tooLong) return;

        try {
            setSufficientWordCount(false);
            setServerMessage("");
            setLoading(true);
            setResult(null);

            const userToken = localStorage.getItem("userToken") ?? "Unknown";

            const essayEvaluationRes = await fetch(`${serverHost}/api/user/essay/evaluate`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${userToken}`
                },
                body: JSON.stringify({
                    prompt: topic,
                    essay
                })
            });

            const essayEvaluationResData = await essayEvaluationRes.json();

            if (!essayEvaluationRes.ok) {
                console.error("Evaluation error:", essayEvaluationResData);
                setServerMessage(essayEvaluationResData?.message || SOMETHING_WENT_WRONG);
                setLoading(false);
                return;
            }

            // Don't set loading again here: the result can arrive over the socket before this
            // response does, and turning the spinner back on would hide that result.
            
            localStorage.removeItem("essayDraft");
            localStorage.removeItem("essayTopicDraft");
        } catch (err) {
            console.error("Error on handleSubmit()", err);
            setServerMessage(SOMETHING_WENT_WRONG);
            setLoading(false);
        }
    };

    const handlePDFFileDownload = async (essayId) => {
        try {
            const userToken = localStorage.getItem("userToken") ?? "Unknown";
            const res = await fetch(`${serverHost}/api/user/essay/feedback/${essayId}/download/pdf`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${userToken}`
                }
            });

            if (!res.ok) return;

            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `essay-feedback-${essayId}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            console.error("Error on handlePDFFileDownload()", err);
        }
    };

    const handleCopyFeedback = async () => {
        if (!result) return;

        const text = `
Overall IELTS Band: ${result.overall}

Summary:
${result.summary}

Scores:
${Object.entries(result.scores).map(([k, v]) => `${k}: ${v}`).join("\n")}

Detailed Feedback:
${Object.entries(result.feedback).map(([k, v]) => `${k}:\n${v}`).join("\n\n")}

Improvements:
${result.annotated_issues.map((iss, i) => `${i + 1}. "${iss.quote}"\nIssue: ${iss.issue}\nSuggestion: ${iss.suggestion}`).join("\n\n")}

Next Steps:
${result.next_steps.map((step, i) => `${i + 1}. ${step}`).join("\n")}
        `;

        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="min-h-screen bg-slate-50/50 text-slate-900 pb-20">
            <UserNavbar activePage={"writing"} />

            <section className="max-w-4xl mx-auto px-4 md:px-6 pt-12">
                {/* Header */}
                <div className="text-center space-y-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-600 border border-indigo-100">
                        <Sparkles className="w-3.5 h-3.5" />
                        AI-Powered Scoring
                    </span>
                    <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-slate-900">
                        IELTS Writing Assessment
                    </h1>
                    <p className="text-slate-600 text-base md:text-lg max-w-xl mx-auto">
                        Submit your Task 2 essay to receive instantaneous, band-level criteria evaluation.
                    </p>
                </div>

                {/* Editor Container */}
                <Card className="mt-8 border border-slate-200/80 shadow-xl shadow-slate-200/50 rounded-2xl bg-white overflow-hidden transition-all">
                    <CardContent className="p-6 md:p-8 space-y-6">
                        {/* Topic Input */}
                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                                <BookOpen className="w-3.5 h-3.5 text-indigo-500" /> Essay Prompt / Topic
                            </label>
                            <textarea
                                rows={2}
                                value={topic}
                                onChange={(e) => setTopic(e.target.value)}
                                placeholder="Paste or write the IELTS essay prompt here..."
                                className="w-full p-4 text-slate-800 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-none placeholder:text-slate-400"
                            />
                        </div>

                        {/* Essay Textarea */}
                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Your Essay
                            </label>
                            <textarea
                                value={essay}
                                onChange={(e) => {
                                    setEssay(e.target.value);
                                    if (sufficientWordCount && e.target.value.trim().split(/\s+/).length >= 50) {
                                        setSufficientWordCount(false);
                                    }
                                }}
                                placeholder="Start typing your response here..."
                                className="w-full h-72 p-4 text-slate-800 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-none placeholder:text-slate-400 leading-relaxed"
                            />
                        </div>

                        {/* Error Alert */}
                        {sufficientWordCount && (
                            <div className="flex items-center gap-2 p-3 text-sm text-amber-800 bg-amber-50 border border-amber-200/60 rounded-xl animate-in fade-in slide-in-from-top-1">
                                <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                                <span>Essays under 50 words cannot be accurately evaluated. (Recommended: 250–300 words).</span>
                            </div>
                        )}

                        {tooLong && (
                            <div className="flex items-center gap-2 p-3 text-sm text-amber-800 bg-amber-50 border border-amber-200/60 rounded-xl animate-in fade-in slide-in-from-top-1">
                                <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                                <span>Essays over {MAX_ESSAY_WORDS.toLocaleString("en-US")} words can't be checked. Please shorten it (Recommended: 250–300 words).</span>
                            </div>
                        )}

                        {/* Why the server refused the essay */}
                        {serverMessage && (
                            <div role="alert" className="flex items-center gap-2 p-3 text-sm text-rose-800 bg-rose-50 border border-rose-200/60 rounded-xl animate-in fade-in slide-in-from-top-1">
                                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                                <span>{serverMessage}</span>
                            </div>
                        )}

                        {/* Bottom Bar */}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                            <div className="flex items-center gap-2">
                                <span className={`text-xs font-medium px-2.5 py-1 rounded-md transition-colors ${
                                    tooLong
                                        ? "bg-rose-50 text-rose-700 border border-rose-100"
                                        : wordCount >= 250
                                            ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                            : "bg-slate-100 text-slate-600"
                                }`}>
                                    Word count: <strong className="font-semibold">{wordCount}</strong>
                                    {tooLong && <> / {MAX_ESSAY_WORDS.toLocaleString("en-US")} max</>}
                                </span>
                            </div>

                            <Button
                                onClick={handleSubmit}
                                disabled={wordCount < MIN_ESSAY_WORDS || tooLong || loading}
                                className="rounded-xl px-7 py-2.5 font-medium shadow-md shadow-indigo-100 hover:shadow-indigo-200 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                                        <span>Evaluating...</span>
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className="w-4 h-4 text-indigo-200" />
                                        <span>Get Feedback</span>
                                    </>
                                )}
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Animated Loading Overlay Card */}
                {loading && (
                    <Card className="mt-8 border border-indigo-100 bg-gradient-to-b from-indigo-50/40 to-white shadow-lg rounded-2xl p-8 text-center animate-in fade-in zoom-in-95 duration-300">
                        <div className="max-w-md mx-auto space-y-6">
                            <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
                                <div className="absolute inset-0 rounded-full border-4 border-indigo-100 animate-pulse"></div>
                                <div className="absolute inset-0 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin"></div>
                                <Sparkles className="w-6 h-6 text-indigo-600" />
                            </div>

                            <div className="space-y-2">
                                <h3 className="text-xl font-bold text-slate-900">Evaluating Your Writing</h3>
                                <p className="text-sm font-medium text-indigo-600 animate-pulse min-h-[20px]">
                                    {loadingSteps[messageIndex]}
                                </p>
                            </div>

                            {/* Dynamic Step Progress Indicator */}
                            <div className="grid grid-cols-4 gap-2 pt-2">
                                {loadingSteps.map((_, idx) => (
                                    <div
                                        key={idx}
                                        className={`h-1.5 rounded-full transition-all duration-500 ${
                                            idx <= messageIndex ? "bg-indigo-600" : "bg-slate-200"
                                        }`}
                                    />
                                ))}
                            </div>
                        </div>
                    </Card>
                )}

                {/* Results Section */}
                {result && !loading && (
                    <div className="mt-10 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        {/* Action Header */}
                        <div className="flex justify-end gap-3">
                            <Button
                                variant="outline"
                                onClick={handleCopyFeedback}
                                className="rounded-xl px-4 py-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center gap-2 shadow-sm transition-all"
                            >
                                {copied ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                                <span>{copied ? "Copied!" : "Copy Feedback"}</span>
                            </Button>

                            <Button
                                onClick={() => handlePDFFileDownload(essayIdForDownloadPDF)}
                                className="rounded-xl px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white flex items-center gap-2 shadow-sm transition-all"
                            >
                                <Download className="h-4 w-4" />
                                <span>Download PDF</span>
                            </Button>
                        </div>

                        {/* Overall Band Card */}
                        <Card className="rounded-2xl border border-slate-200/80 shadow-md bg-white overflow-hidden">
                            <CardContent className="p-8 text-center space-y-4">
                                <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                                    Overall IELTS Band Score
                                </span>

                                <div className="inline-block bg-gradient-to-br from-indigo-50 to-indigo-100/60 px-8 py-4 rounded-3xl border border-indigo-100">
                                    <h2 className="text-6xl font-extrabold text-indigo-600 tracking-tight">
                                        {result.overall}
                                    </h2>
                                </div>

                                <p className="text-slate-600 max-w-2xl mx-auto leading-relaxed pt-2">
                                    {result.summary}
                                </p>
                            </CardContent>
                        </Card>

                        {/* Criteria Score Breakdown Grid */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {Object.entries(result.scores).map(([key, value]) => (
                                <Card key={key} className="rounded-2xl border border-slate-200/80 bg-white shadow-sm hover:border-slate-300 transition-all">
                                    <CardContent className="p-5 text-center space-y-1">
                                        <p className="text-xs font-semibold text-slate-500 capitalize">
                                            {key.replace(/_/g, " ")}
                                        </p>
                                        <h3 className="text-3xl font-extrabold text-slate-900">
                                            {value}
                                        </h3>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>

                        {/* Detailed Criterion Feedback */}
                        <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                            <CardContent className="p-6 md:p-8 space-y-6">
                                <h3 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-4">
                                    Detailed Assessment
                                </h3>

                                <div className="space-y-6">
                                    {Object.entries(result.feedback).map(([key, value]) => (
                                        <div key={key} className="space-y-1.5">
                                            <h4 className="font-semibold text-slate-900 capitalize text-base">
                                                {key.replace(/_/g, " ")}
                                            </h4>
                                            <p className="text-slate-600 leading-relaxed text-sm">
                                                {value}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Sentence Corrections / Annotated Issues */}
                        <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                            <CardContent className="p-6 md:p-8 space-y-6">
                                <h3 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-4">
                                    Targeted Improvements
                                </h3>

                                <div className="space-y-4">
                                    {result.annotated_issues.map((issue, index) => (
                                        <div key={index} className="border border-slate-200/60 bg-slate-50/40 rounded-xl p-5 space-y-3">
                                            <p className="font-medium text-rose-600 bg-rose-50/80 border border-rose-100 rounded-lg p-2.5 text-sm inline-block">
                                                "{issue.quote}"
                                            </p>
                                            <p className="text-slate-700 text-sm">
                                                <strong className="text-slate-900">Issue:</strong> {issue.issue}
                                            </p>
                                            <div className="bg-emerald-50/60 border border-emerald-200/60 rounded-lg p-3">
                                                <p className="text-sm text-emerald-800">
                                                    <strong className="text-emerald-950">Suggestion:</strong> {issue.suggestion}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Actionable Next Steps */}
                        <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                            <CardContent className="p-6 md:p-8 space-y-4">
                                <h3 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-4">
                                    Recommended Next Steps
                                </h3>

                                <ul className="space-y-3">
                                    {result.next_steps.map((step, index) => (
                                        <li key={index} className="flex gap-3 items-start text-sm">
                                            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 font-bold flex items-center justify-center text-xs border border-indigo-100">
                                                {index + 1}
                                            </span>
                                            <span className="text-slate-700 pt-0.5">{step}</span>
                                        </li>
                                    ))}
                                </ul>
                            </CardContent>
                        </Card>
                    </div>
                )}
            </section>
        </div>
    );
}