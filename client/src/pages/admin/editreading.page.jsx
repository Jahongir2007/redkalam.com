import { useState, useEffect } from "react";
import { Card, CardContent } from "../../components/ui/card.jsx";
import { Button } from "../../components/ui/button.jsx";
import { motion, AnimatePresence } from "framer-motion";
import { navigate } from "../../Router.jsx";
import { 
  ArrowLeft, 
  Save, 
  Trash2, 
  Eye, 
  CheckCircle,
  Layers,
  HelpCircle,
  Sparkles,
  Plus
} from "lucide-react";
import { useAdminAuth } from "../../hooks/auth.hook.jsx";
import DashboardSkeleton from "../../components/ui/dashboard.skeleton.jsx";
import { serverHost } from "../../config/serverhost.jsx";
import Swal from "sweetalert2";
import PassageBody from "../../components/ui/passage.body.jsx";

export default function EditReadingTestWorkspace() {
    const isAdminAuth = useAdminAuth();
    const [submitting, setSubmitting] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const [loading, setLoading] = useState(true);
    
    // Core Document States
    const [testTitle, setTestTitle] = useState("");
    
    // Workspace Active Selection Views
    const [activePassageIdx, setActivePassageIdx] = useState(0);
    const [activeGroupIdx, setActiveGroupIdx] = useState(0);

    // Left & Right Side State
    const [passages, setPassages] = useState([]);
    const [questionGroups, setQuestionGroups] = useState([]);

    const fetchEditingReadingTestData = async (readingTestId) => {
        try {
            setLoading(true);
            const adminToken = localStorage.getItem("adminToken");
            const res = await fetch(`${serverHost}/api/admin/reading/tests/edit/${readingTestId}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                },
                body: JSON.stringify({ readingId: readingTestId })
            });

            const data = await res.json();
            if (!res.ok) {
                console.error("Fetching response is not OK for editing reading test", data);
                return;
            }

            const testData = data.data.updatingReadingTest;
            setTestTitle(testData.title || "");
            setPassages(testData.passages || []);
            setQuestionGroups(testData.questionGroups || []);
            
            // Reset active views to ensure safe index access after data loads
            setActivePassageIdx(0);
            setActiveGroupIdx(0);
        } catch (err) {
            console.error("Error occurred while fetching editing reading test data", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const getEditingReadingTestDataOnInitialLoad = async () => {
            const readingTestId = localStorage.getItem("readingTestIdForEditing") ?? "Unknown";
            await fetchEditingReadingTestData(readingTestId);
        };
        getEditingReadingTestDataOnInitialLoad();
    }, []);

    if (isAdminAuth === null || loading) return <DashboardSkeleton />;
    if (!isAdminAuth) { navigate("/login"); return null; }

    // Helper Utility: Recalculate all question numbers sequentially across all groups
    const syncQuestionNumbers = (groups) => {
        let currentNumber = 1;
        return groups.map(group => {
            const updatedQuestions = group.questions.map(q => {
                const updatedQ = { ...q, number: currentNumber };
                currentNumber++;
                return updatedQ;
            });
            return { ...group, questions: updatedQuestions };
        });
    };

    // Left Side Handlers: Passages
    const updatePassageText = (index, value) => {
        const updated = [...passages];
        if (updated[index]) {
            updated[index].text = value;
            setPassages(updated);
        }
    };

    const updatePassageTitle = (index, value) => {
        const updated = [...passages];
        if (updated[index]) {
            updated[index].title = value;
            setPassages(updated);
        }
    };

    // Derived Utilities
    const getTotalQuestionsCount = () => {
        return questionGroups.reduce((acc, g) => acc + (g.questions?.length || 0), 0);
    };

    // Right Side Handlers: Groups & Inner Questions
    const addQuestionGroup = (type) => {
        const baseNum = getTotalQuestionsCount() + 1;
        const defaultInstruction = type === "FITB" 
            ? `Complete the sentences below. Write NO MORE THAN TWO WORDS from the text for each answer.\n\nType your summary paragraph or sentences here. Use square brackets like [${baseNum}] to indicate where the live input block goes.`
            : `Instructions for ${type} block...`;

        const newGroup = {
            id: Date.now(),
            type,
            instruction: defaultInstruction,
            questions: [{ number: baseNum, text: "", answer: "" }]
        };

        const updatedGroups = [...questionGroups, newGroup];
        setQuestionGroups(syncQuestionNumbers(updatedGroups));
        setActiveGroupIdx(questionGroups.length);
    };

    const removeQuestionGroup = (index) => {
        if (questionGroups.length === 1) return;
        const filteredGroups = questionGroups.filter((_, i) => i !== index);
        setQuestionGroups(syncQuestionNumbers(filteredGroups));
        setActiveGroupIdx(0);
    };

    const addQuestionToGroup = (groupIdx) => {
        const updated = [...questionGroups];
        if (updated[groupIdx]) {
            updated[groupIdx].questions.push({ number: 0, text: "", answer: "" });
            setQuestionGroups(syncQuestionNumbers(updated));
        }
    };

    const updateQuestionField = (groupIdx, qIdx, field, value) => {
        const updated = [...questionGroups];
        if (updated[groupIdx] && updated[groupIdx].questions[qIdx]) {
            updated[groupIdx].questions[qIdx][field] = value;
            setQuestionGroups(updated);
        }
    };

    // Utility: Parse dynamic blanks into HTML inputs for Live Preview 
    const renderInstructionWithLiveBlanks = (text) => {
        if (!text) return "";
        const parts = text.split(/(\[\d+\])/g);
        return parts.map((part, index) => {
            const match = part.match(/\[(\d+)\]/);
            if (match) {
                const qNum = match[1];
                return (
                    <input
                        key={index}
                        type="text"
                        placeholder={`(${qNum})`}
                        className="mx-1 px-2 py-0.5 border-b-2 border-emerald-500 focus:border-emerald-600 bg-emerald-50/40 font-semibold text-sm outline-none text-emerald-800 rounded text-center w-28 inline-block"
                        readOnly
                    />
                );
            }
            return <span key={index} className="whitespace-pre-wrap">{part}</span>;
        });
    };

    const saveChangesAsDraft = async () => {
        try{
            const readingTestId = localStorage.getItem("readingTestIdForEditing")
            const adminToken = localStorage.getItem("adminToken");
            const payload = {
                title: testTitle,
                status: "draft",
                passages,
                questionGroups,
                questionsCount: getTotalQuestionsCount()
            };

            const sendingData = {
                readingTestId,
                payload
            }

            const res = await fetch(`${serverHost}/api/admin/reading/test/edit/save/draft/${readingTestId}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                },
                body: JSON.stringify(sendingData)
            });

            const data = await res.json();
            if(!res.ok){
                console.log("Response for saving edited tests is not OK", data);
            }

            if(data.message === "Reading test successfully updated" && data.data.success){
                Swal.fire({
                    icon: "success",
                    title: "Success!",
                    text: "Changes on essay successfully saved as a draft"
                });
            }else{
                Swal.fire({
                    icon: "error",
                    title: "Fail!",
                    text: `${data.message}`
                });
            }
        }catch(err){
            console.error("Error occured while saving the changes as a draft", err);
        }
    }

    const publishChanges = async () => {
        try{
            const readingTestId = localStorage.getItem("readingTestIdForEditing")
            const adminToken = localStorage.getItem("adminToken");
            const payload = {
                title: testTitle,
                status: "published",
                passages,
                questionGroups,
                questionsCount: getTotalQuestionsCount()
            };

            const sendingData = {
                readingTestId,
                payload
            }

            const res = await fetch(`${serverHost}/api/admin/reading/test/edit/publish/${readingTestId}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                },
                body: JSON.stringify(sendingData)
            });

            const data = await res.json();

            if(!res.ok){
                console.log("Response from server for publishing changes reading test is NOT OK", data?.message);
            }

            if(data?.message === "Updated reading test successfully published" && data?.data?.success){
                Swal.fire({
                    icon: "success",
                    title: "Success!",
                    text: "Changes on essay successfully published"
                });
            }else{
                Swal.fire({
                    icon: "error",
                    title: "Fail!",
                    text: `${data?.message}`
                });
            }
        }catch(err){
            console.error("Error occured while publishing the changes", err);
        }
    }

    const handleSaveUpdate = async (targetStatus) => {
        try{
            setSubmitting(true);
            if(targetStatus === "Draft"){
                await saveChangesAsDraft();
            }else if(targetStatus === "Published"){
                await publishChanges();
            }
        }catch(err){
            console.error("Workspace save failed:", err);
        }finally{
            setSubmitting(false);
        }
        // setSubmitting(true);
        // try {
        //     const adminToken = localStorage.getItem("adminToken");
        //     const payload = {
        //         title: testTitle,
        //         status: targetStatus,
        //         passages,
        //         questionGroups,
        //         questionsCount: getTotalQuestionsCount()
        //     };

        //     const res = await fetch(`${serverHost}/api/admin/reading/tests/save`, {
        //         method: "POST",
        //         headers: {
        //             "Content-Type": "application/json",
        //             "Authorization": `Bearer ${adminToken}`
        //         },
        //         body: JSON.stringify(payload)
        //     });

        //     if (res.ok) {
        //         alert(`Test successfully saved as ${targetStatus}!`);
        //         if (targetStatus === "Published") navigate("/admin/reading");
        //     }
        // } catch (err) {
        //     console.error("Workspace save failed:", err);
        // } finally {
        //     setSubmitting(false);
        // }
    };

    // Guaranteed safely controlled dynamic fallbacks
    const currentPassage = passages[activePassageIdx] || { title: "", text: "" };
    const currentGroup = questionGroups[activeGroupIdx] || null;

    return (
        <div className="h-screen bg-gray-50/50 text-gray-900 flex flex-col overflow-hidden relative">
            
            {/* Top Command Action Ribbon */}
            <header className="bg-white border-b border-gray-200 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0 shadow-sm z-10">
                <div className="flex items-center gap-4 w-full sm:w-auto">
                    <Button 
                        variant="ghost" 
                        onClick={() => navigate("/admin/reading")}
                        className="p-2 text-gray-400 hover:text-gray-900 rounded-xl"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <div className="flex-1 min-w-0">
                        <input 
                            type="text"
                            value={testTitle}
                            onChange={(e) => setTestTitle(e.target.value)}
                            className="text-2xl font-bold bg-transparent border-b border-transparent hover:border-gray-300 focus:border-emerald-500 focus:outline-none transition-all w-full truncate pb-0.5"
                            placeholder="Enter Test Title..."
                        />
                        <div className="flex items-center gap-3 text-xs text-gray-400 mt-0.5">
                            <span className="flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> {passages.length} Passages Configured</span>
                            <span>•</span>
                            <span className="flex items-center gap-1"><HelpCircle className="w-3.5 h-3.5" /> {getTotalQuestionsCount()} Live Questions</span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                    <Button 
                        variant="outline"
                        onClick={() => handleSaveUpdate("Draft")}
                        className="border-gray-200 text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1.5"
                        disabled={submitting}
                    >
                        <Save className="w-4 h-4" /> Save Changes As a Draft
                    </Button>
                    <Button 
                        variant={showPreview ? "default" : "outline"}
                        onClick={() => setShowPreview(!showPreview)}
                        className={`inline-flex items-center gap-1.5 ${showPreview ? "bg-purple-600 text-white hover:bg-purple-700" : "border-gray-200 text-gray-700 hover:bg-gray-50"}`}
                    >
                        <Eye className="w-4 h-4" /> {showPreview ? "Hide Preview" : "Live Student View"}
                    </Button>
                    <Button 
                        onClick={() => handleSaveUpdate("Published")}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center gap-1.5 font-medium shadow-sm"
                        disabled={submitting}
                    >
                        <CheckCircle className="w-4 h-4" /> Publish Changes
                    </Button>
                </div>
            </header>

            {/* Split Screen Workspace Panel */}
            <main className="flex-1 flex overflow-hidden relative">
                
                {/* Left Workspace Pane: Passages */}
                <section className="w-1/2 border-r border-gray-200 flex flex-col bg-white overflow-hidden">
                    <div className="bg-gray-50/70 border-b border-gray-200 p-2 flex items-center gap-1.5 shrink-0">
                        {passages.map((p, idx) => (
                            <button
                                key={p.id || idx}
                                type="button"
                                onClick={() => setActivePassageIdx(idx)}
                                className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                                    activePassageIdx === idx 
                                    ? "bg-white text-emerald-600 shadow-sm border border-gray-100" 
                                    : "text-gray-500 hover:bg-gray-100/80 hover:text-gray-900"
                                }`}
                            >
                                {p.title || `Passage ${idx + 1}`}
                            </button>
                        ))}
                    </div>

                    <div className="flex-1 p-6 flex flex-col gap-4 overflow-y-auto">
                        <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Passage Heading</label>
                            <input 
                                type="text"
                                value={currentPassage.title}
                                onChange={(e) => updatePassageTitle(activePassageIdx, e.target.value)}
                                className="w-full text-xl font-bold border-b border-gray-200 focus:border-emerald-500 focus:outline-none pb-2"
                                placeholder="e.g., The Rise of Artificial Intelligence"
                            />
                        </div>

                        <div className="flex-1 flex flex-col min-h-0 space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Text Content (plain text, leave a blank line between paragraphs)</label>
                            <textarea 
                                value={currentPassage.text}
                                onChange={(e) => updatePassageText(activePassageIdx, e.target.value)}
                                className="w-full flex-1 p-4 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-serif text-base leading-relaxed resize-none bg-gray-50/20"
                                placeholder="Paste the passage text here. Leave a blank line between paragraphs."
                            />
                        </div>
                    </div>
                </section>

                {/* Right Workspace Pane: Interactive Question Configurator */}
                <section className="w-1/2 flex flex-col bg-gray-50/30 overflow-hidden">
                    <div className="bg-gray-50/70 border-b border-gray-200 p-2 flex items-center justify-between shrink-0 overflow-x-auto gap-4">
                        <div className="flex items-center gap-1.5">
                            {questionGroups.map((g, idx) => (
                                <button
                                    key={g.id || idx}
                                    type="button"
                                    onClick={() => setActiveGroupIdx(idx)}
                                    className={`px-3 py-1.5 text-xs font-bold rounded-lg uppercase tracking-wide border transition-all ${
                                        activeGroupIdx === idx 
                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200 shadow-xs" 
                                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-100"
                                    }`}
                                >
                                    {idx + 1}. {g.type}
                                </button>
                            ))}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                            <Button 
                                size="sm" variant="ghost" onClick={() => addQuestionGroup("TFNG")}
                                className="text-emerald-600 hover:bg-emerald-50 text-xs px-2 h-7 font-bold"
                            >
                                <Plus className="w-3 h-3 mr-0.5" /> +TFNG
                            </Button>
                            <Button 
                                size="sm" variant="ghost" onClick={() => addQuestionGroup("Matching")}
                                className="text-emerald-600 hover:bg-emerald-50 text-xs px-2 h-7 font-bold"
                            >
                                <Plus className="w-3 h-3 mr-0.5" /> +Match
                            </Button>
                            <Button 
                                size="sm" variant="ghost" onClick={() => addQuestionGroup("FITB")}
                                className="text-purple-600 hover:bg-purple-50 text-xs px-2 h-7 font-bold border border-purple-200/40 rounded-md"
                            >
                                <Sparkles className="w-3 h-3 mr-0.5" /> +Fill Blanks
                            </Button>
                        </div>
                    </div>

                    <div className="flex-1 p-6 overflow-y-auto space-y-6">
                        {currentGroup ? (
                            <motion.div 
                                key={currentGroup.id}
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                className="space-y-4"
                            >
                                <Card className="border-gray-100 shadow-sm bg-white">
                                    <CardContent className="p-4 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className={`text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                                                currentGroup.type === 'FITB' ? 'text-purple-600 bg-purple-50' : 'text-emerald-600 bg-emerald-50'
                                            }`}>
                                                {currentGroup.type === 'FITB' ? 'Fill In Blanks (Summary/Sentence)' : `${currentGroup.type} Focus Block`}
                                            </span>
                                            {questionGroups.length > 1 && (
                                                <Button
                                                    variant="ghost" onClick={() => removeQuestionGroup(activeGroupIdx)}
                                                    className="p-1 h-auto text-gray-400 hover:text-red-500 rounded"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            )}
                                        </div>
                                        <div className="space-y-1">
                                            <div className="flex items-center justify-between">
                                                <label className="text-xs font-bold text-gray-400 uppercase">Directions / Core Block Context Text</label>
                                                {currentGroup.type === 'FITB' && (
                                                    <span className="text-[10px] text-purple-500 font-mono">Use [number] tokens anywhere below</span>
                                                )}
                                            </div>
                                            <textarea 
                                                rows={5}
                                                value={currentGroup.instruction || ""}
                                                onChange={(e) => {
                                                    const updated = [...questionGroups];
                                                    updated[activeGroupIdx].instruction = e.target.value;
                                                    setQuestionGroups(updated);
                                                }}
                                                className="w-full text-sm px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 font-sans leading-relaxed"
                                            />
                                        </div>
                                    </CardContent>
                                </Card>

                                {currentGroup.type === "FITB" && (
                                    <div className="p-4 bg-purple-50/50 border border-purple-100 rounded-xl">
                                        <h4 className="text-xs font-bold text-purple-700 uppercase tracking-wider mb-2 flex items-center gap-1">
                                            <Eye className="w-3.5 h-3.5" /> Contextual Blank Live Preview
                                        </h4>
                                        <div className="p-3 bg-white rounded-lg border border-purple-200/60 text-sm text-gray-700 leading-loose shadow-2xs">
                                            {renderInstructionWithLiveBlanks(currentGroup.instruction)}
                                        </div>
                                    </div>
                                )}

                                <div className="space-y-3">
                                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Target Blanks Answer Key</h3>
                                    
                                    {currentGroup.questions?.map((q, qIdx) => (
                                        <div key={qIdx} className="flex gap-3 items-start bg-white p-3 border border-gray-100 rounded-xl shadow-xs">
                                            <span className="font-bold text-gray-400 text-sm pt-2 w-6 text-center">
                                                {q.number}.
                                            </span>
                                            <div className="flex-1 space-y-2">
                                                <input 
                                                    type="text" 
                                                    value={q.text || ""} 
                                                    placeholder={currentGroup.type === "FITB" ? "Optional: Clue / Hint or reference label..." : "Question text statement..."}
                                                    onChange={(e) => updateQuestionField(activeGroupIdx, qIdx, "text", e.target.value)}
                                                    className="w-full text-sm border-none focus:ring-0 focus:outline-none bg-transparent"
                                                />
                                                <div className="flex items-center gap-2">
                                                    <label className="text-[11px] font-bold text-gray-400 uppercase">Answer Key Text:</label>
                                                    <input 
                                                        type="text" 
                                                        value={q.answer || ""} 
                                                        placeholder="e.g. UNDERGROUND / VOLCANO"
                                                        onChange={(e) => updateQuestionField(activeGroupIdx, qIdx, "answer", e.target.value)}
                                                        className="border border-gray-200 rounded px-2 py-0.5 text-xs font-mono uppercase bg-gray-50 focus:bg-white w-52"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}

                                    <Button
                                        type="button" variant="outline" onClick={() => addQuestionToGroup(activeGroupIdx)}
                                        className="w-full border-dashed border-gray-200 hover:border-emerald-300 text-gray-500 hover:text-emerald-600 text-xs py-2 mt-2"
                                    >
                                        <Plus className="w-3.5 h-3.5 mr-1 inline-block" /> Add Next Blank Item Answer
                                    </Button>
                                </div>
                            </motion.div>
                        ) : (
                            <p className="text-gray-400 italic text-sm text-center pt-8">No question blocks created yet.</p>
                        )}
                    </div>
                </section>
            </main>

            {/* FULL COMPREHENSIVE LIVE STUDENT SLIDE-OVER PREVIEW */}
            <AnimatePresence>
                {showPreview && (
                    <motion.div 
                        initial={{ opacity: 0, x: "100%" }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: "100%" }}
                        className="absolute inset-0 top-[73px] bg-white z-50 flex overflow-hidden"
                    >
                        {/* Student View: Passage Panel */}
                        <div className="w-1/2 h-full border-r border-gray-200 p-8 overflow-y-auto bg-white">
                            <span className="text-xs font-bold uppercase px-2 py-1 bg-gray-100 rounded text-gray-500">Student Reading Panel</span>
                            <h2 className="text-3xl font-serif font-bold mt-4 mb-6 text-gray-900 border-b pb-3">
                                {passages[activePassageIdx]?.title || "Untitled Passage"}
                            </h2>
                            <div className="font-serif text-lg text-gray-800 leading-relaxed space-y-4">
                                <PassageBody text={passages[activePassageIdx]?.text} emptyText="No passage body text written yet." />
                            </div>
                        </div>

                        {/* Student View: Interactive Question Sheet */}
                        <div className="w-1/2 h-full p-8 overflow-y-auto bg-gray-50/60">
                            <div className="flex justify-between items-center mb-6">
                                <span className="text-xs font-bold uppercase px-2 py-1 bg-purple-100 rounded text-purple-700">Student Answer Sheet</span>
                                <Button variant="ghost" size="sm" onClick={() => setShowPreview(false)} className="text-xs text-gray-500">✕ Close Preview</Button>
                            </div>

                            {questionGroups.map((group, gIdx) => (
                                <div key={group.id || gIdx} className="mb-8 p-6 bg-white border border-gray-200/80 rounded-2xl shadow-sm">
                                    <h3 className="text-sm font-bold text-gray-400 mb-3 tracking-wide uppercase">SECTION {gIdx + 1}</h3>
                                    
                                    {group.type === "FITB" ? (
                                        <div className="text-base text-gray-800 leading-loose bg-purple-50/20 p-4 border border-purple-100/50 rounded-xl font-sans">
                                            {renderInstructionWithLiveBlanks(group.instruction)}
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            <p className="text-sm text-gray-600 italic mb-4 font-medium">{group.instruction}</p>
                                            {group.questions?.map((q) => (
                                                <div key={q.number} className="flex items-center gap-4 py-2 border-b border-gray-100 last:border-0">
                                                    <span className="font-bold text-gray-700 w-6">{q.number}.</span>
                                                    <p className="flex-1 text-sm text-gray-800">{q.text || <span className="text-gray-400 italic">Empty statement rule configuration</span>}</p>
                                                    <input 
                                                        type="text" placeholder="Answer..." 
                                                        className="border border-gray-300 rounded-lg px-3 py-1 text-sm w-40 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none uppercase font-mono"
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}