import { useState, useEffect, useMemo } from 'react';
import { 
  Clock, 
  ChevronLeft, 
  ChevronRight, 
  BookOpen, 
  CheckSquare, 
  ArrowLeft,
  Eye,
  CheckCircle2,
  HelpCircle,
  Hash
} from 'lucide-react';
import { serverHost } from '../../config/serverhost';
import DashboardSkeleton from '../../components/ui/dashboard.skeleton';
import { navigate } from '../../Router';
import useReadingTestPreviewStore from '../../stores/readingpreview.store';

export default function PreviewReadingTest() {
  const [testData, setTestData] = useState(null);
  const [activePassageIdx, setActivePassageIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showAnswers, setShowAnswers] = useState(true);

  // Fetch complete reading test data (including correct answers for admin view)
  const id = useReadingTestPreviewStore((state) => state.testId);
  console.log("Reading test preview id:", id);
  useEffect(() => {
    const fetchAdminPreview = async () => {
      try {
        const adminToken = localStorage.getItem('adminToken') || '';

        const res = await fetch(`${serverHost}/api/admin/reading/test/preview/${id}`, {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${adminToken}`
          }
        });

        const data = await res.json();
        if (!res.ok) {
          console.error("Failed to fetch test preview:", data?.message || data);
          return;
        }

        const rawTest = data?.data?.readingTest || data?.data || data;
        setTestData(rawTest);
      } catch (err) {
        console.error("Error loading test preview:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAdminPreview();
  }, []);

  // Extract total questions and numbers across all groups
  const { allQuestionNumbers, totalQuestionsCount } = useMemo(() => {
    if (!testData?.questionGroups) return { allQuestionNumbers: [], totalQuestionsCount: 0 };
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

    const sorted = Array.from(new Set(numbers)).sort((a, b) => a - b);
    return { allQuestionNumbers: sorted, totalQuestionsCount: sorted.length };
  }, [testData]);

  // Format body text with paragraphs
  const renderPassageBody = (text) => {
    if (!text) return null;
    return text.split('\n\n').map((paragraph, idx) => (
      <p key={idx} className="mb-4 leading-relaxed">
        {paragraph}
      </p>
    ));
  };

  // Render bracket tokens [1], [2] with answers revealed in Admin Mode
  const renderInstructionWithAnswers = (instructionText, answerKey = {}) => {
    if (!instructionText) return null;
    const parts = instructionText.split(/(\[\d+\])/g);

    return parts.map((part, index) => {
      const match = part.match(/\[(\d+)\]/);
      if (match) {
        const qNumber = match[1];
        const answer = answerKey[qNumber] || qNumber;
        return (
          <span key={index} className="inline-flex items-center gap-1 mx-1 px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/40 font-mono text-emerald-300 text-xs font-semibold">
            <span className="text-[10px] text-emerald-500">[{qNumber}]</span>
            {showAnswers ? (answerKey[qNumber] || "—") : "______"}
          </span>
        );
      }
      return part;
    });
  };

  if (loading) return <DashboardSkeleton />;

  const passages = testData?.passages || [];
  const questionGroups = testData?.questionGroups || [];
  const currentPassage = passages[activePassageIdx] || { title: 'Passage', text: '' };

  return (
    <div className="h-screen w-screen bg-slate-900 text-slate-100 flex flex-col overflow-hidden font-sans antialiased">
      
      {/* ADMIN HEADER BAR */}
      <header className="h-16 bg-slate-800 border-b border-slate-700 px-6 flex items-center justify-between shrink-0 shadow-md">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/admin/reading')} 
            className="p-2 bg-slate-700 hover:bg-slate-600 rounded-xl text-slate-300 transition-all"
            title="Back to Admin Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2.5 py-1 rounded-md font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" /> Admin Preview Mode
          </div>
          <h1 className="text-lg font-bold tracking-tight text-slate-200 truncate max-w-md">
            {testData?.title || "Untitled Reading Test"}
          </h1>
        </div>

        {/* ADMIN CONTROLS & STATS */}
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-4 text-xs font-mono bg-slate-950/60 border border-slate-700 px-4 py-2 rounded-xl">
            <div className="flex items-center gap-1.5 text-slate-300">
              <Hash className="w-3.5 h-3.5 text-emerald-400" />
              <span>Questions: <strong className="text-white">{totalQuestionsCount}</strong></span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-300">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Duration: <strong className="text-white">{testData?.duration || 60}m</strong></span>
            </div>
          </div>

          <button
            onClick={() => setShowAnswers(prev => !prev)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-2 ${
              showAnswers 
                ? "bg-emerald-600 border-emerald-500 text-white shadow-md" 
                : "bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600"
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {showAnswers ? "Hide Answer Keys" : "Reveal Answer Keys"}
          </button>
        </div>
      </header>

      {/* WORKSPACE PANELS */}
      <main className="flex-1 flex overflow-hidden bg-slate-950">
        
        {/* LEFT PANE: PASSAGE TEXT */}
        <section className="w-1/2 h-full flex flex-col bg-white text-slate-900 border-r border-slate-200 overflow-hidden shadow-2xl">
          <div className="bg-slate-100 border-b border-slate-200 p-2 flex items-center gap-1 shrink-0">
            {passages.map((p, idx) => (
              <button
                key={p.id || idx}
                onClick={() => setActivePassageIdx(idx)}
                className={`px-5 py-2.5 text-xs font-bold rounded-lg uppercase tracking-wider border transition-all ${
                  activePassageIdx === idx 
                    ? "bg-white text-emerald-700 border-slate-200 shadow-sm" 
                    : "text-slate-500 border-transparent hover:bg-slate-200/60 hover:text-slate-800"
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" /> Passage {idx + 1}
                </span>
              </button>
            ))}
          </div>

          <div className="flex-1 p-10 overflow-y-auto selection:bg-emerald-200 text-justify">
            <h2 className="text-3xl font-serif font-black text-slate-900 mb-6 pb-4 border-b border-slate-100 leading-snug">
              {currentPassage.title || `Passage ${activePassageIdx + 1}`}
            </h2>
            <div className="font-serif text-[17px] text-slate-800 leading-relaxed">
              {renderPassageBody(currentPassage.text)}
            </div>
          </div>
        </section>

        {/* RIGHT PANE: QUESTION GROUPS & ANSWERS */}
        <section className="w-1/2 h-full flex flex-col bg-slate-900 overflow-hidden">
          <div className="bg-slate-800/50 border-b border-slate-700/60 px-6 py-3 flex items-center justify-between shrink-0">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <CheckSquare className="w-4 h-4 text-emerald-500" /> Test Structure & Keys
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
                    <span className="text-[10px] bg-emerald-950/80 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-md font-mono font-semibold uppercase">
                      {group.type}
                    </span>
                  </div>

                  {/* Context Block */}
                  <div className="text-sm text-slate-200 leading-relaxed mb-4 bg-slate-950/40 p-4 rounded-xl border border-slate-700/40 font-sans">
                    {isFITB 
                      ? renderInstructionWithAnswers(group.instruction, group.answerKey) 
                      : group.instruction
                    }
                  </div>

                  {/* Questions List */}
                  {Array.isArray(group.questions) && group.questions.length > 0 && (
                    <div className="space-y-3.5">
                      {group.questions.map((q) => (
                        <div 
                          key={q.number} 
                          id={`question-row-${q.number}`}
                          className="flex items-center gap-4 py-3 px-4 rounded-xl bg-slate-950/30 border border-slate-700/50"
                        >
                          <span className="font-mono font-bold text-slate-300 bg-slate-900 border border-slate-700 w-7 h-7 flex items-center justify-center rounded-lg text-xs shrink-0">
                            {q.number}
                          </span>
                          
                          <p className="flex-1 text-sm text-slate-200 leading-normal font-medium">
                            {q.text}
                          </p>
                          
                          {/* Revealed Correct Answer */}
                          <div className="shrink-0 flex items-center gap-2">
                            <span className="text-[10px] uppercase font-bold text-slate-400">Key:</span>
                            <div className="bg-emerald-950 border border-emerald-500/40 text-emerald-400 font-mono text-sm px-3 py-1 rounded-lg min-w-[5rem] text-center font-bold">
                              {showAnswers ? (q.answer || group.answerKey?.[q.number] || "N/A") : "••••"}
                            </div>
                          </div>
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

      {/* FOOTER NAV BAR */}
      <footer className="h-16 bg-slate-800 border-t border-slate-700 px-6 flex items-center justify-between shrink-0 shadow-2xl z-20">
        <div className="flex items-center gap-2 overflow-x-auto max-w-4xl no-scrollbar py-1">
          {allQuestionNumbers.map((num) => (
            <button
              key={num}
              onClick={() => {
                const element = document.getElementById(`question-row-${num}`);
                if (element) {
                  element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
              }}
              className="w-8 h-8 font-mono text-xs font-bold rounded-lg flex items-center justify-center tracking-tighter bg-slate-950 text-slate-300 border border-slate-700 hover:border-emerald-500 hover:text-emerald-400 transition-all shrink-0"
            >
              {num}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button 
            disabled={activePassageIdx === 0}
            onClick={() => setActivePassageIdx(prev => prev - 1)}
            className="p-2 border border-slate-700 rounded-xl text-slate-400 hover:text-slate-200 disabled:opacity-30 bg-slate-950/40 transition-all"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-xs font-bold text-slate-400 tracking-wider px-2 uppercase">
            PASSAGE {activePassageIdx + 1} OF {passages.length || 1}
          </span>
          <button 
            disabled={activePassageIdx === passages.length - 1 || passages.length === 0}
            onClick={() => setActivePassageIdx(prev => prev + 1)}
            className="p-2 border border-slate-700 rounded-xl text-slate-400 hover:text-slate-200 disabled:opacity-30 bg-slate-950/40 transition-all"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </footer>
    </div>
  );
}