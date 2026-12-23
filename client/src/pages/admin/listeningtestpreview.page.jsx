import { useState, useEffect, useMemo } from 'react';
import { 
  Headphones, 
  CheckSquare, 
  ArrowLeft, 
  Volume2, 
  Eye, 
  EyeOff, 
  Edit3, 
  ChevronLeft, 
  ChevronRight,
  Info
} from 'lucide-react';
import { serverHost } from '../../config/serverhost';
import DashboardSkeleton from '../../components/ui/dashboard.skeleton';
import { navigate } from '../../Router';
import { adminCan } from '../../config/adminroles.js';
import useListeningTestPreviewStore from '../../stores/listeningpreview.store';

export default function PreviewListeningTestPage() {
  const [testData, setTestData] = useState(null);
  const [activePartIdx, setActivePartIdx] = useState(0);
  const [studentAnswers, setStudentAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [listeningTestYoutubeUrl, setListeningTestYoutubeUrl] = useState("");

  const testId = useListeningTestPreviewStore((state) => state.testId) ?? 'unknown';

  // Extract YouTube ID safely from direct code, URL, or shortened URL
  const extractYouTubeId = (urlOrId) => {
    if (!urlOrId) return "";
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = urlOrId.match(regExp);
    return (match && match[2].length === 11) ? match[2] : urlOrId;
  };

  // Fetch test payload for preview
  const fetchListeningTest = async () => {
    try {
      const adminToken = localStorage.getItem('adminToken') || '';

      const res = await fetch(`${serverHost}/api/admin/listening/test/preview/${testId}`, {
        method: "GET",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${adminToken}`
        }
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Failed to fetch listening test for preview:", data?.message || data);
        return;
      }

      const rawTest = data?.data?.listeningTest || data?.data || data;
      setTestData(rawTest);
      setListeningTestYoutubeUrl(rawTest?.youtubeUrl || "");
    } catch (err) {
      console.error("Error fetching listening test preview from server:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListeningTest();
  }, []);

  const handleInputChange = (qNumber, value) => {
    setStudentAnswers(prev => ({
      ...prev,
      [qNumber]: value.toUpperCase()
    }));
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

  // Create quick lookup map for correct answers across all question groups
  const answerKeyMap = useMemo(() => {
    if (!testData?.questionGroups) return {};
    const map = {};

    testData.questionGroups.forEach(group => {
      if (Array.isArray(group.questions)) {
        group.questions.forEach(q => {
          if (q.number && q.answer) {
            map[q.number] = q.answer.toUpperCase();
          }
        });
      }
      if (group.answerKeys && typeof group.answerKeys === 'object') {
        Object.entries(group.answerKeys).forEach(([key, val]) => {
          map[key] = val;
        });
      }
    });

    return map;
  }, [testData]);

  const renderInstructionWithInputs = (instructionText) => {
    if (!instructionText) return null;
    const parts = instructionText.split(/(\[\d+\])/g);

    return parts.map((part, index) => {
      const match = part.match(/\[(\d+)\]/);
      if (match) {
        const qNumber = match[1];
        const correctAnswer = answerKeyMap[qNumber];

        return (
          <span key={index} className="inline-block mx-1 group relative my-1">
            <span className="absolute -top-4 left-0 text-[10px] font-bold text-emerald-400 font-mono">
              {qNumber}
            </span>
            <input
              type="text"
              value={studentAnswers[qNumber] || ""}
              onChange={(e) => handleInputChange(qNumber, e.target.value)}
              placeholder="Input"
              className="border-b-2 border-slate-500 bg-slate-900/60 focus:border-emerald-500 focus:bg-emerald-950/20 text-slate-100 outline-none text-center px-2 py-0.5 w-28 text-sm font-mono tracking-wide uppercase transition-all rounded-t-md"
            />
            {showAnswerKey && correctAnswer && (
              <span className="block text-[11px] font-mono font-semibold text-amber-400 bg-amber-950/50 px-1.5 py-0.5 rounded border border-amber-500/30 text-center mt-0.5 shadow-sm">
                Ans: {correctAnswer}
              </span>
            )}
          </span>
        );
      }
      return part;
    });
  };

  if (loading) return <DashboardSkeleton />;

  const parts = testData?.parts || testData?.audios || [];
  const videoId = extractYouTubeId(listeningTestYoutubeUrl);
  const questionGroups = testData?.questionGroups || [];

  return (
    <div className="h-screen w-screen bg-slate-900 text-slate-100 flex flex-col overflow-hidden font-sans antialiased select-none">
      
      {/* HEADER RIBBON */}
      <header className="h-16 bg-slate-800 border-b border-slate-700 px-6 flex items-center justify-between shrink-0 shadow-md z-10">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/admin/listening')}
            className="p-2 hover:bg-slate-700 rounded-xl text-slate-300 hover:text-white transition-all mr-1"
            title="Back to Listening Tests List"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2.5 py-1 rounded-md font-bold text-xs tracking-wider uppercase flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" /> Admin Preview Mode
          </div>

          <h1 className="text-lg font-bold tracking-tight text-slate-200 truncate max-w-xs sm:max-w-md">
            {testData?.title || "Listening Test Preview"}
          </h1>
        </div>

        {/* ADMIN ACTION CONTROLS */}
        <div className="flex items-center gap-3">
          {/* Answer Key Toggle */}
          <button 
            onClick={() => setShowAnswerKey(!showAnswerKey)}
            className={`px-4 py-2 rounded-xl text-xs font-bold tracking-wide transition-all border flex items-center gap-2 ${
              showAnswerKey 
                ? "bg-amber-500 text-slate-950 border-amber-400 shadow-md font-extrabold" 
                : "bg-slate-950/60 text-slate-300 border-slate-700 hover:border-slate-500"
            }`}
          >
            {showAnswerKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showAnswerKey ? "Hide Answer Key" : "Reveal Answer Key"}
          </button>

          {/* Edit Test Link */}
          {adminCan("tests:edit") && (
          <button 
            onClick={() => navigate(`/admin/listening/edit/${testData?.id || testData?._id}`)}
            className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl font-semibold text-xs transition-all shadow-md flex items-center gap-2"
          >
            <Edit3 className="w-4 h-4" /> Edit Test
          </button>
          )}
        </div>
      </header>

      {/* MASTER WORKSPACE */}
      <main className="flex-1 flex overflow-hidden bg-slate-950">
        
        {/* LEFT PANE: YOUTUBE AUDIO/VIDEO PLAYER */}
        <section className="w-1/2 h-full flex flex-col bg-slate-950 border-r border-slate-800 overflow-hidden shadow-2xl">
          
          {/* Audio Part Tabs */}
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
              {videoId ? (
                <iframe
                  src={`https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`}
                  title="IELTS Listening Audio Player Preview"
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

            {/* Admin Note Banner */}
            <div className="mt-6 w-full max-w-2xl bg-slate-900/80 border border-slate-800 p-4 rounded-xl flex items-start gap-3">
              <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-300 leading-relaxed">
                <strong className="text-amber-400 block mb-0.5">Admin Preview Info:</strong>
                You are currently viewing the student layout as configured. Use the <span className="text-amber-400 font-bold">Reveal Answer Key</span> button above to verify questions against their saved answer keys.
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT PANE: EXAM QUESTIONS */}
        <section className="w-1/2 h-full flex flex-col bg-slate-900 overflow-hidden">
          <div className="bg-slate-800/50 border-b border-slate-700/60 px-6 py-3 flex items-center justify-between shrink-0">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <CheckSquare className="w-4 h-4 text-emerald-500" /> Answer Sheet Preview
            </span>
            <span className="text-xs font-mono text-slate-400">
              Total Items: <strong className="text-emerald-400">{allQuestionNumbers.length}</strong>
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
                      {group.questions.map((q) => {
                        const correctAnswer = answerKeyMap[q.number] || q.correctAnswer;

                        return (
                          <div 
                            key={q.number} 
                            id={`question-row-${q.number}`}
                            className="flex flex-col gap-2 py-3 px-4 rounded-xl bg-slate-950/20 border border-transparent hover:border-slate-700/50 transition-all"
                          >
                            <div className="flex items-start sm:items-center gap-4">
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

                            {showAnswerKey && correctAnswer && (
                              <div className="ml-11 text-xs font-mono font-semibold text-amber-400 bg-amber-950/40 border border-amber-500/30 px-3 py-1 rounded-lg w-fit">
                                Correct Answer: {correctAnswer}
                              </div>
                            )}
                          </div>
                        );
                      })}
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
    </div>
  );
}