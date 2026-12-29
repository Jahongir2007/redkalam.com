import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { 
  Clock, 
  ChevronLeft, 
  ChevronRight, 
  Send, 
  AlertTriangle,
  Headphones,
  CheckSquare,
  ShieldAlert,
  ArrowLeft,
  Volume2,
  Play,
  Pause
} from 'lucide-react';
import { serverHost } from '../../config/serverhost';
import { isEstimatedBand, estimatedBandNote } from "../../config/band.js";
import { SOMETHING_WENT_WRONG } from "../../config/messages.js";
import Swal from "sweetalert2";
import DashboardSkeleton from '../../components/ui/dashboard.skeleton';
import { navigate } from '../../Router';

export default function ListeningTestPage() {
  const [testData, setTestData] = useState(null);
  const [activePartIdx, setActivePartIdx] = useState(0); // Parts 1-4 for IELTS Listening
  const [timeLeft, setTimeLeft] = useState(2400); // 40 minutes default for listening
  const [studentAnswers, setStudentAnswers] = useState({}); // Key: questionNumber, Value: string
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [testSubmitted, setTestSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userScore, setUserScore] = useState(0);
  const [userResult, setUserResult] = useState([]);
  const [listeningTestTotalQuestions, setListeningTestTotalQuestions] = useState(0);
  const [IELTSBandScore, setIELTSBandScore] = useState(0);
  const [listeningTestYoutubeUrl, setListeningTestYoutubeUrl] = useState("");

  // --- ANTI-CHEATING STATE ---
  const [violationCount, setViolationCount] = useState(0);
  const [showCheatWarning, setShowCheatWarning] = useState(false);
  const [lastViolationReason, setLastViolationReason] = useState("");

  const MAX_ALLOWED_VIOLATIONS = 3;

  const [submitError, setSubmitError] = useState("");
  const submittingRef = useRef(false);

  // Sends the answers once. The button, the timer and the anti-cheat limit all come here.
  // A refused manual submit leaves the test open so the student can try again; an automatic
  // submit ends the test either way and says so if the answers weren't saved.
  const submitAnswers = useCallback(async (answers, { auto = false } = {}) => {
    if (submittingRef.current) return;
    submittingRef.current = true;

    let data = null;
    let saved = false;
    try {
      const testId = localStorage.getItem('solvingListeningTest') || 'unknown';
      const userToken = localStorage.getItem('userToken') || 'unknown';
      const res = await fetch(`${serverHost}/api/user/listening/test/solve/${testId}`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${userToken}`
        },
        body: JSON.stringify({ userAnswers: answers })
      });
      data = await res.json().catch(() => null);
      saved = res.ok && data?.data?.success === true;
    } catch (err) {
      console.error("Error occurred while submitting answers", err);
    }

    if (saved) {
      setUserScore(data.data.userScore ?? 0);
      setUserResult(data.data.userResult ?? []);
      setListeningTestTotalQuestions(data.data.totalQuestions ?? 0);
      setIELTSBandScore(data.data.IELTSBandScore ?? 0);
      setSubmitError("");
      setTestSubmitted(true);
      return;
    }

    const message = data?.message || SOMETHING_WENT_WRONG;
    if (auto) {
      setSubmitError(message);
      setTestSubmitted(true);
      return;
    }
    submittingRef.current = false;
    Swal.fire({ icon: "error", title: "Your answers weren't submitted", text: message });
  }, []);

  const handleAutoSubmit = useCallback((reason = "Time expired") => {
    console.log(`Test auto-submitted. Reason: ${reason}`);
    submitAnswers(studentAnswers, { auto: true });
  }, [studentAnswers, submitAnswers]);

  // Anti-Cheating Event Handlers
  const lastViolationRef = useRef(0);

  const registerViolation = useCallback((reason) => {
    if (testSubmitted) return;

    const now = Date.now();
    if (now - lastViolationRef.current < 1000) return;
    lastViolationRef.current = now;

    setViolationCount(prev => {
      const updated = prev + 1;
      setLastViolationReason(reason);
      setShowCheatWarning(true);

      if (updated >= MAX_ALLOWED_VIOLATIONS) {
        handleAutoSubmit(
          `Exceeded maximum anti-cheat violations (${MAX_ALLOWED_VIOLATIONS})`
        );
      }
      return updated;
    });
  }, [testSubmitted, handleAutoSubmit]);

  // Monitor Tab Switching, Minimizing, and Focus
  useEffect(() => {
    if (testSubmitted) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        registerViolation("You switched tabs or minimized the browser window.");
      }
    };

    const handleWindowBlur = () => {
      registerViolation("The exam window lost focus (new window or external app opened).");
    };

    const handleContextMenu = (e) => e.preventDefault();

    const handleKeyDown = (e) => {
      if (
        ((e.ctrlKey || e.metaKey) && ['c', 'v', 'a', 't', 'n', 'w'].includes(e.key.toLowerCase())) ||
        e.key === 'F12' ||
        e.key === 'Alt'
      ) {
        e.preventDefault();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [testSubmitted, registerViolation]);

   // ANALYTICS OFF
   // const initializeAnalytics = async () => {
   //    try {
   //      console.log(
   //        "[Frontend] Initializing analytics session..."
   //      );
   //
   //      const userToken = localStorage.getItem("userToken") ?? 'unknown';
   //      const res = await fetch(`${serverHost}/api/user/analytics/session`, {
   //        method: "GET",
   //        credentials: "include",
   //        headers: {
   //          "Content-Type": "application/json",
   //          "Authorization": `Bearer ${userToken}`
   //        }
   //      });
   //
   //      const data = await res.json();
   //
   //      console.log(
   //        "[Frontend] Analytics session initialized:",
   //        data
   //      );
   //
   //      if (!res.ok) {
   //        throw new Error(
   //          data?.message ||
   //          "Failed to initialize analytics session"
   //        );
   //      }
   //    } catch (error) {
   //      console.error(
   //        "Failed to initialize analytics session:",
   //        error
   //      );
   //    }
   //  };

  // Fetch test payload from API
  const fetchListeningTest = async () => {
    try {
      const testId = localStorage.getItem('solvingListeningTest') || 'unknown';
      const userToken = localStorage.getItem('userToken') || '';

      const res = await fetch(`${serverHost}/api/user/listening/test/solve/${testId}`, {
        method: "GET",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${userToken}`
        }
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Failed to fetch listening test:", data?.message || data);
        return;
      }

      const rawTest = data?.data?.listeningTest || data?.data || data;
      setTestData(rawTest);
      setListeningTestYoutubeUrl(rawTest?.youtubeUrl);
    } catch (err) {
      console.error("Error fetching listening test from server:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
     const initialize = async () => {
        try {
            // ANALYTICS OFF
            // await initializeAnalytics();

            await fetchListeningTest();
        } catch (error) {
            console.error(error);
        }
    };

    initialize();
  }, []);

  // Timer Loop
  useEffect(() => {
    if (timeLeft <= 0) {
      handleAutoSubmit("Time expired");
      return;
    }
    const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft, handleAutoSubmit]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleInputChange = (qNumber, value) => {
    setStudentAnswers(prev => ({
      ...prev,
      [qNumber]: value.toUpperCase()
    }));
  };

  const handleFinalSubmit = () => {
    setIsSubmitModalOpen(false);
    submitAnswers(studentAnswers);
  };

  const allQuestionNumbers = useMemo(() => {
    if (!testData?.questionGroups) return [];
    const numbers = [];

    testData.questionGroups.forEach(group => {
      if (group.instruction) {
        const matches = [...group.instruction.matchAll(/\[(\d+)\]/g)];
        matches.forEach(m => numbers.push(parseInt(m[1], 10)));
      }
      if (Array.isArray(group.questions)) {
        group.questions.forEach(q => {
          if (q.number && !numbers.includes(q.number)) {
            numbers.push(q.number);
          }
        });
      }
    });

    return Array.from(new Set(numbers)).sort((a, b) => a - b);
  }, [testData]);

  // Extract YouTube ID safely from direct code, URL, or shortened URL
  const extractYouTubeId = (urlOrId) => {
    if (!urlOrId) return "";
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = urlOrId.match(regExp);
    return (match && match[2].length === 11) ? match[2] : urlOrId;
  };

  const renderInstructionWithInputs = (instructionText) => {
    if (!instructionText) return null;
    const parts = instructionText.split(/(\[\d+\])/g);

    return parts.map((part, index) => {
      const match = part.match(/\[(\d+)\]/);
      if (match) {
        const qNumber = match[1];
        return (
          <span key={index} className="inline-block mx-1 group relative">
            <span className="absolute -top-4 left-0 text-[10px] font-bold text-emerald-600 font-mono">
              {qNumber}
            </span>
            <input
              type="text"
              disabled={testSubmitted}
              value={studentAnswers[qNumber] || ""}
              onChange={(e) => handleInputChange(qNumber, e.target.value)}
              className="border-b-2 border-slate-400 bg-transparent focus:border-emerald-500 focus:bg-emerald-950/20 text-slate-100 outline-none text-center px-2 py-0 w-28 text-sm font-mono tracking-wide uppercase transition-all"
            />
          </span>
        );
      }
      return part;
    });
  };

  if (loading) return <DashboardSkeleton />;

  const parts = testData?.parts || testData?.audios || [];
  const currentPart = parts[activePartIdx] || { 
    title: 'Section 1', 
    youtubeId: testData?.youtubeUrl || testData?.audioUrl || '' 
  };
//   const activeVideoId = extractYouTubeId(currentPart.youtubeId || testData?.youtubeId);
    const activeVideoId = testData?.youtubeUrl
    const questionGroups = testData?.questionGroups || [];

    const videoId = extractYouTubeId(listeningTestYoutubeUrl);

  // Submission complete view
  if (testSubmitted && submitError) {
    return (
      <div className="h-screen w-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 font-sans">
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl max-w-md w-full text-center space-y-4 shadow-xl">
          <div className="w-16 h-16 bg-rose-900/40 text-rose-400 rounded-full flex items-center justify-center mx-auto border border-rose-500/30 text-2xl font-bold">!</div>
          <h2 className="text-xl font-bold">The test has ended, but your answers weren't saved</h2>
          <p className="text-sm text-slate-400 leading-relaxed">{submitError}</p>
          <div className="flex justify-center">
            <button
              onClick={() => navigate("/")}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-md flex items-center gap-2"
            >
              <ArrowLeft size={18} />
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (testSubmitted) {
    return (
      <div className="h-screen w-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 font-sans">
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl max-w-md w-full text-center space-y-4 shadow-xl">
          <div className="w-16 h-16 bg-emerald-900/40 text-emerald-400 rounded-full flex items-center justify-center mx-auto border border-emerald-500/30 text-2xl font-bold">✓</div>
          <h2 className="text-xl font-bold">Your {isEstimatedBand(listeningTestTotalQuestions) ? "estimated " : ""}IELTS Listening Band Score is {IELTSBandScore}</h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            You answered {userScore} out of {listeningTestTotalQuestions} questions correctly.
          </p>
          {isEstimatedBand(listeningTestTotalQuestions) && (
            <p className="text-xs text-amber-300/90 leading-relaxed">{estimatedBandNote(listeningTestTotalQuestions)}</p>
          )}
          <div className="bg-slate-950 p-4 rounded-xl text-left border border-slate-800/60 font-mono text-xs max-h-48 overflow-y-auto space-y-2">
            {userResult.map((question) => (
              <div
                key={question.number}
                className="border-b border-slate-900 py-2 last:border-0"
              >
                <div className="flex justify-between">
                  <span className="text-slate-500">Item {question.number}</span>
                  <span className={`font-bold ${question.correct ? "text-emerald-400" : "text-red-400"}`}>
                    {question.userAnswer || "BLANK"}
                  </span>
                </div>
                {!question.correct && (
                  <div className="mt-1 text-emerald-400">
                    Correct answer: {question.correctAnswer}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-center">
            <button
              onClick={() => navigate("/")}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-md flex items-center gap-2"
            >
              <ArrowLeft size={18} />
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-slate-900 text-slate-100 flex flex-col overflow-hidden font-sans antialiased select-none">
      
      {/* HEADER RIBBON */}
      <header className="h-16 bg-slate-800 border-b border-slate-700 px-6 flex items-center justify-between shrink-0 shadow-md">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-600 text-white px-2 py-1 rounded font-bold text-xs tracking-wider uppercase flex items-center gap-1.5">
            <Headphones className="w-3.5 h-3.5" /> IELTS Listening
          </div>
          <h1 className="text-lg font-bold tracking-tight text-slate-200 truncate max-w-md">
            {testData?.title || "Listening Practice Test"}
          </h1>
        </div>

        {/* Anti-Cheat Counter Indicator */}
        <div className="flex items-center gap-2 bg-slate-950/60 border border-slate-700 px-3 py-1.5 rounded-xl">
          <ShieldAlert className={`w-4 h-4 ${violationCount > 0 ? "text-amber-400" : "text-slate-500"}`} />
          <span className="text-xs font-mono">
            Warnings: <strong className={violationCount > 0 ? "text-amber-400" : "text-slate-300"}>{violationCount}/{MAX_ALLOWED_VIOLATIONS}</strong>
          </span>
        </div>

        {/* TIMER ZONE */}
        <div className="flex items-center gap-6">
          <div className={`flex items-center gap-2.5 px-4 py-2 rounded-xl border font-mono text-xl font-bold transition-all shadow-inner ${
            timeLeft < 300 
              ? "bg-red-950/40 text-red-400 border-red-500/30 animate-pulse" 
              : "bg-slate-950/40 text-emerald-400 border-slate-700"
          }`}>
            <Clock className={`w-5 h-5 ${timeLeft < 300 ? "text-red-400" : "text-emerald-400"}`} />
            {formatTime(timeLeft)}
          </div>

          <button 
            onClick={() => setIsSubmitModalOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-md flex items-center gap-2"
          >
            <Send className="w-4 h-4" /> Submit Paper
          </button>
        </div>
      </header>

      {/* MASTER WORKSPACE */}
      <main className="flex-1 flex overflow-hidden bg-slate-950">
        
        {/* LEFT PANE: YOUTUBE AUDIO/VIDEO PLAYER */}
        <section className="w-1/2 h-full flex flex-col bg-slate-950 border-r border-slate-800 overflow-hidden shadow-2xl">
          
          {/* Audio Part Tabs (if multiple audio clips exist) */}
          <div className="bg-slate-900 border-b border-slate-800 p-2 flex items-center gap-1 shrink-0 overflow-x-auto">
            {parts.length > 0 ? (
              parts.map((p, idx) => (
                <button
                  key={p.id || idx}
                  onClick={() => setActivePartIdx(idx)}
                  className={`px-4 py-2 text-xs font-bold rounded-lg uppercase tracking-wider border transition-all shrink-0 ${
                    activePartIdx === idx 
                      ? "bg-emerald-600 text-white border-emerald-500 shadow-sm" 
                      : "text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-slate-200"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5" /> Part {idx + 1}
                  </span>
                </button>
              ))
            ) : (
              <div className="px-3 py-1.5 text-xs text-slate-400 font-medium flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-emerald-500" /> Master Audio Stream
              </div>
            )}
          </div>

          {/* Embedded YouTube Container */}
          <div className="flex-1 flex flex-col justify-center items-center p-6 bg-slate-950">
            <div className="w-full max-w-2xl aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-slate-800 relative group">
              {listeningTestYoutubeUrl ? (
                // <iframe
                // //   src={`https://www.youtube.com/embed/${activeVideoId}?autoplay=0&rel=0&modestbranding=1&enablejsapi=1`}
                //   src={`${listeningTestYoutubeUrl}`}
                //   title="IELTS Listening Audio Player"
                //   className="w-full h-full border-0"
                //   allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                //   allowFullScreen
                // />

                <iframe
                    src={`https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`}
                    title="IELTS Listening Audio Player"
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-slate-500 space-y-3">
                  <Headphones className="w-12 h-12 text-slate-700" />
                  <p className="text-sm">No valid YouTube Video ID or URL provided for this listening test.</p>
                </div>
              )}
            </div>

            {/* Listening Banner Note */}
            <div className="mt-6 w-full max-w-2xl bg-slate-900/80 border border-slate-800 p-4 rounded-xl flex items-start gap-3">
              <Volume2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-300 leading-relaxed">
                <strong className="text-emerald-400 block mb-0.5">IELTS Exam Notice:</strong>
                Listen carefully to the recording. You can adjust the volume or pause the video if practicing, but standard real exam conditions recommend playing the recording once uninterrupted.
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT PANE: EXAM QUESTIONS */}
        <section className="w-1/2 h-full flex flex-col bg-slate-900 overflow-hidden">
          <div className="bg-slate-800/50 border-b border-slate-700/60 px-6 py-3 flex items-center justify-between shrink-0">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <CheckSquare className="w-4 h-4 text-emerald-500" /> Answer Sheet
            </span>
          </div>

          <div className="flex-1 p-8 overflow-y-auto space-y-6">
            {questionGroups.map((group, gIdx) => {
              const isFITB = group.type === "FITB" || group.instruction?.includes('[');

              return (
                <div key={group.id || gIdx} className="bg-slate-800 border border-slate-700/60 rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-700/60 pb-3 mb-4">
                    <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-widest">
                      Task Group {gIdx + 1}
                    </h3>
                    <span className="text-[10px] bg-slate-700 px-2 py-0.5 rounded-md font-mono text-slate-300 font-semibold uppercase">
                      {group.type}
                    </span>
                  </div>

                  {/* Render Instruction / Context block */}
                  <div className="text-sm text-slate-200 leading-relaxed mb-4 bg-slate-950/40 p-4 rounded-xl border border-slate-700/40 font-sans">
                    {isFITB ? renderInstructionWithInputs(group.instruction) : group.instruction}
                  </div>

                  {/* Render standard questions list if present */}
                  {Array.isArray(group.questions) && group.questions.length > 0 && (
                    <div className="space-y-3.5">
                      {group.questions.map((q) => (
                        <div 
                          key={q.number} 
                          id={`question-row-${q.number}`}
                          className="flex items-start sm:items-center gap-4 py-3 px-4 rounded-xl bg-slate-950/20 border border-transparent hover:border-slate-700/50 transition-all"
                        >
                          <span className="font-mono font-bold text-slate-400 bg-slate-950/60 border border-slate-700 w-7 h-7 flex items-center justify-center rounded-lg text-xs shrink-0">
                            {q.number}
                          </span>
                          
                          <p className="flex-1 text-sm text-slate-200 leading-normal font-medium">
                            {q.text}
                          </p>
                          
                          <input 
                            type="text" 
                            placeholder="Type answer..." 
                            value={studentAnswers[q.number] || ""}
                            onChange={(e) => handleInputChange(q.number, e.target.value)}
                            className="border border-slate-700 bg-slate-950 text-slate-100 rounded-xl px-4 py-1.5 text-sm w-44 focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 outline-none uppercase font-mono tracking-wider transition-all shadow-inner"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* FOOTER ACTION PANEL & PROGRESS INDEX */}
      <footer className="h-16 bg-slate-800 border-t border-slate-700 px-6 flex items-center justify-between shrink-0 shadow-2xl z-20">
        <div className="flex items-center gap-2 overflow-x-auto max-w-4xl no-scrollbar py-1">
          {allQuestionNumbers.map((num) => {
            const isAnswered = Boolean(studentAnswers[num] && studentAnswers[num].trim() !== "");
            return (
              <button
                key={num}
                onClick={() => {
                  const element = document.getElementById(`question-row-${num}`);
                  if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }
                }}
                className={`w-8 h-8 font-mono text-xs font-bold rounded-lg flex items-center justify-center tracking-tighter transition-all shrink-0 border ${
                  isAnswered 
                    ? "bg-emerald-600 text-white border-emerald-500 shadow-md scale-105" 
                    : "bg-slate-950 text-slate-400 border-slate-700 hover:border-slate-500"
                }`}
              >
                {num}
              </button>
            );
          })}
        </div>

        {parts.length > 1 && (
          <div className="flex items-center gap-2 shrink-0">
            <button 
              disabled={activePartIdx === 0}
              onClick={() => setActivePartIdx(prev => prev - 1)}
              className="p-2 border border-slate-700 rounded-xl text-slate-400 hover:text-slate-200 disabled:opacity-30 disabled:hover:text-slate-400 bg-slate-950/40 transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-xs font-bold text-slate-400 tracking-wider px-2 uppercase">
              PART {activePartIdx + 1} OF {parts.length}
            </span>
            <button 
              disabled={activePartIdx === parts.length - 1}
              onClick={() => setActivePartIdx(prev => prev + 1)}
              className="p-2 border border-slate-700 rounded-xl text-slate-400 hover:text-slate-200 disabled:opacity-30 disabled:hover:text-slate-400 bg-slate-950/40 transition-all"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </footer>

      {/* SUBMISSION MODAL */}
      {isSubmitModalOpen && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 text-amber-500">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-bold text-slate-100">Finish Listening Exam?</h3>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Are you sure you want to finalize your exam answers? You have answered 
              <span className="text-emerald-400 font-bold px-1 font-mono">
                {Object.keys(studentAnswers).filter(k => studentAnswers[k].trim() !== "").length}
              </span> 
              out of <span className="text-slate-400 font-bold font-mono">{allQuestionNumbers.length}</span> total items.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button 
                onClick={() => setIsSubmitModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-slate-200 uppercase transition-all"
              >
                Return to Test
              </button>
              <button 
                onClick={handleFinalSubmit}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-4 py-2 text-xs uppercase rounded-xl transition-all shadow-md"
              >
                Confirm Submission
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}