import { useState, useEffect } from "react";
import { Card, CardContent } from "../../components/ui/card.jsx";
import { Button } from "../../components/ui/button.jsx";
import { motion, AnimatePresence } from "framer-motion";
import { navigate } from "../../Router.jsx";
import { 
  Headphones, 
  ArrowLeft, 
  Save, 
  Plus, 
  Trash2, 
  Eye, 
  CheckCircle,
  Layers,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { useAdminAuth } from "../../hooks/auth.hook.jsx";
import DashboardSkeleton from "../../components/ui/dashboard.skeleton.jsx";
import { serverHost } from "../../config/serverhost.jsx";
import Swal from "sweetalert2";
import { FaYoutube } from "react-icons/fa"; 

export default function CreateListeningTestWorkspace() {
    const isAdminAuth = useAdminAuth();
    const [submitting, setSubmitting] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    
    // Core Document States
    const [testTitle, setTestTitle] = useState("Cambridge 19 Listening Test 1");
    const [youtubeUrl, setYoutubeUrl] = useState("");
    
    // Workspace Active Selection Views
    const [activePartIdx, setActivePartIdx] = useState(0);
    const [activeGroupIdx, setActiveGroupIdx] = useState(0);

    // Left Side State (Listening Parts/Transcripts)
    const [parts, setParts] = useState([
        { id: 1, title: "Part 1", transcript: "" },
        { id: 2, title: "Part 2", transcript: "" },
        { id: 3, title: "Part 3", transcript: "" },
        { id: 4, title: "Part 4", transcript: "" }
    ]);

    // Right Side State (Question Groups & Nested Questions)
    const [questionGroups, setQuestionGroups] = useState([
        { 
            id: 1, 
            type: "FITB", 
            instruction: "Complete the notes below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer.",
            questions: [
                { number: 1, text: "Customer's surname", answer: "SMITH" },
                { number: 2, text: "Date of arrival", answer: "14TH JULY" }
            ] 
        },
        { 
            id: 2, 
            type: "Multiple Choice", 
            instruction: "Choose the correct letter, A, B, or C.",
            questions: [
                { number: 3, text: "What is the main purpose of the museum?", answer: "B" }
            ] 
        }
    ]);

    const [testPublished, setTestPublished] = useState(true);
    const [publishedTestId, setpublishedTestId] = useState("");

    const [testSavedAsDraft, setTestSavedAsDraft] = useState(true);
    const [savedAsDraftTestId, setSavedAsDraftTestId] = useState("");

    const [listeningTestVersion, setListeningTestVersion] = useState();
    const [listeningTestCustomId, setListeningTestCustomId] = useState();

    const [loadingListeningTestData, setLoadingListeningTestData] = useState(false);

    const fetchEditingListeningTestData = async () => {
        try{
            setLoadingListeningTestData(true);
            const adminToken = localStorage.getItem("adminToken");
            const testId = localStorage.getItem("listeningTestIdForEditing") ?? "UnknownTestId";

            const res = await fetch(`${serverHost}/api/admin/listening/tests/edit/${testId}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                },
                body: JSON.stringify({ listeningTestId: testId })
            });

            const data = await res.json();
            if(!res.ok){
                console.error("Error occurred while fetching the editing listening test data", data);
            }

            if(data?.message === "Listening Test successfully found" && data?.data?.success){
                const testData = data?.data?.updatingListeningTest;
                setTestTitle(testData?.title || "Untitled Listening Test");
                setYoutubeUrl(testData?.youtubeUrl || "");
                setParts(testData?.parts || []);
                setQuestionGroups(testData?.questionGroups || []);
                setListeningTestVersion(testData?.version);
                setListeningTestCustomId(testData?.testId);
                setSavedAsDraftTestId(testData?._id);
                setpublishedTestId(testData?._id);
            }else{
                console.log("Response of server while fetching editing listening test data", data);
            }
        }catch(err){
            console.error("Error occured while fetching the editing listening test data", err);
        }finally{
            setLoadingListeningTestData(false);
        }
    }

    useEffect(() => {
        fetchEditingListeningTestData();
    }, []);

    if (isAdminAuth === null) return <DashboardSkeleton />;
    if (!isAdminAuth) { navigate("/login"); return null; }

    // Helper Utility: Extract YouTube ID
    const getYoutubeId = (url) => {
        const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&]{11})/);
        return match ? match[1] : null;
    };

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

    // Left Side Handlers: Parts/Transcripts
    const updatePartTranscript = (index, value) => {
        const updated = [...parts];
        updated[index].transcript = value;
        setParts(updated);
    };

    const updatePartTitle = (index, value) => {
        const updated = [...parts];
        updated[index].title = value;
        setParts(updated);
    };

    // Derived Utilities
    const getTotalQuestionsCount = () => {
        return questionGroups.reduce((acc, g) => acc + g.questions.length, 0);
    };

    // Right Side Handlers: Groups & Inner Questions
    const addQuestionGroup = (type) => {
        const baseNum = getTotalQuestionsCount() + 1;
        const defaultInstruction = type === "FITB" 
            ? `Complete the notes below. Write NO MORE THAN TWO WORDS for each answer.\n\nUse square brackets like [${baseNum}] to indicate where the live input block goes.`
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
        updated[groupIdx].questions.push({ number: 0, text: "", answer: "" });
        setQuestionGroups(syncQuestionNumbers(updated));
    };

    const removeQuestionFromGroup = (groupIdx, qIdx) => {
        const updated = [...questionGroups];
        if (updated[groupIdx].questions.length === 1) return;
        updated[groupIdx].questions.splice(qIdx, 1);
        setQuestionGroups(syncQuestionNumbers(updated));
    };

    const updateQuestionField = (groupIdx, qIdx, field, value) => {
        const updated = [...questionGroups];
        updated[groupIdx].questions[qIdx][field] = value;
        setQuestionGroups(updated);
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

    const publishTest = async () => {
        try{
            const adminToken = localStorage.getItem("adminToken");
            const payload = {
                title: testTitle,
                youtubeUrl,
                status: "published",
                parts,
                questionGroups,
                questionsCount: getTotalQuestionsCount()
            };

            const res = await fetch(`${serverHost}/api/admin/listening/tests/publish`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                },
                body: JSON.stringify(payload)
            });

            const data = await res.json();
            if(!res.ok){
                console.log("Response of publishing listening test is NOT OK", data?.message);
            }

            if(data?.message === "Listening test successfully published" && data?.data?.success){
                Swal.fire({
                    icon: "success",
                    title: "Success!",
                    text: "Listening test published successfully.",
                });

                setTestPublished(true);
                setpublishedTestId(data?.data?.savedPublishedTestId);
                setSavedAsDraftTestId(data?.data?.savedPublishedTestId);
                setTestSavedAsDraft(true);
                setListeningTestVersion(data?.data?.version);
                setListeningTestCustomId(data?.data?.customTestId);
            } else {
                Swal.fire({
                    icon: "error",
                    title: "Failed!",
                    text: `${data.message}`,
                });

                console.log("Response of server", data);
            }

        }catch(err){
            console.error("Error occured while publishing listening test", err);
        }
    }

    const handleSave = async (targetStatus) => {
        setSubmitting(true);
        if(targetStatus === "Draft"){
            try {
                const adminToken = localStorage.getItem("adminToken");
                const payload = {
                    title: testTitle,
                    youtubeUrl,
                    status: "draft",
                    parts,
                    questionGroups,
                    questionsCount: getTotalQuestionsCount()
                };

                const res = await fetch(`${serverHost}/api/admin/listening/tests/save`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${adminToken}`
                    },
                    body: JSON.stringify(payload)
                });

                const data = await res.json();
                
                if(!res.ok){
                    console.log("Response of server for saving listening test is NOT OK", data?.message);
                }

                if(data?.message === "Draft listening test saved successfully" && data?.data?.success){
                    Swal.fire({
                        icon: "success",
                        title: "Success!",
                        text: "Draft of Listening test saved successfully.",
                    });

                    setSavedAsDraftTestId(data?.data?.savedDraftTestId);
                    setTestSavedAsDraft(true);
                    setTestPublished(true);
                    setpublishedTestId(data?.data?.savedDraftTestId);

                    setListeningTestVersion(data?.data?.version);
                    setListeningTestCustomId(data?.data?.customTestId);
                } else {
                    Swal.fire({
                        icon: "error",
                        title: "Failed!",
                        text: `${data.message}`,
                    });
                }
            } catch (err) {
                console.error("Workspace save failed:", err);
            } finally {
                setSubmitting(false);
            }
        }else if(targetStatus === "Published"){
            try{
                await publishTest();
            }catch(err){
                console.error("Workspace save failed:", err);
            }finally{
                setSubmitting(false);
            }
        }
    };

    // const publishChanges = async () => {
    //     try{
    //         console.log("Publishing changes for listening test with ID:", publishedTestId);
    //         const testId = publishedTestId;
    //         const adminToken = localStorage.getItem("adminToken");
    //         const payload = {
    //             title: testTitle,
    //             youtubeUrl,
    //             status: "published",
    //             parts,
    //             questionGroups,
    //             questionsCount: getTotalQuestionsCount()
    //         };
    
    //         const sendingData = { testId, payload }
    
    //         const res = await fetch(`${serverHost}/api/admin/listening/test/edit/publish/${testId}`, {
    //             method: "POST",
    //             headers: {
    //                 "Content-Type": "application/json",
    //                 "Authorization": `Bearer ${adminToken}`
    //             },
    //             body: JSON.stringify(sendingData)
    //         });
    
    //         const data = await res.json();

    //         console.log("Response from server for publishing changes listening test:", data);
    
    //         if(!res.ok){
    //             console.log("Response from server for publishing changes listening test is NOT OK", data?.message);
    //         }
    
    //         if(data?.message === "Updated listening test successfully published" && data?.data?.success){
    //             Swal.fire({
    //                 icon: "success",
    //                 title: "Success!",
    //                 text: "Changes successfully published"
    //             });

    //             setListeningTestVersion(data?.data?.version);
    //             setListeningTestCustomId(data?.data?.customTestId);
    //         }else{
    //             Swal.fire({
    //                 icon: "error",
    //                 title: "Fail!",
    //                 text: `${data?.message}`
    //             });
    //         }
    //     }catch(err){
    //         console.error("Error occured while publishing the changes", err);
    //     }
    // }

    const publishChanges = async () => {
        try {
            setSubmitting(true);
            console.log("Publishing changes for listening test with ID:", publishedTestId);
            const testId = publishedTestId;
            const adminToken = localStorage.getItem("adminToken");
            
            // Safety Guard
            if (typeof serverHost === 'undefined') {
                throw new Error("Configuration Error: 'serverHost' is not defined in this scope.");
            }

            const payload = {
                title: testTitle,
                youtubeUrl,
                status: "published",
                parts,
                questionGroups,
                questionsCount: getTotalQuestionsCount(),
                testId: listeningTestCustomId, // Ensure this is the correct identifier for the test being published
                version: listeningTestVersion // Include versioning to handle concurrent edits
            };

            const sendingData = { testId, payload };
            console.log(`${serverHost}/api/admin/listening/test/edit/publish/${testId}`);

            const res = await fetch(`${serverHost}/api/admin/listening/test/edit/publish/${testId}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                },
                body: JSON.stringify(sendingData)
            });

            console.log("Sending data to server", sendingData.payload);

            const data = await res.json();
            console.log("Response from server for publishing changes listening test:", data);

            if (!res.ok) {
                console.log("Response from server for publishing changes listening test is NOT OK", data?.message);
            }

            if (data?.message === "Updated listening test successfully published" && data?.data?.success) {
                Swal.fire({
                    icon: "success",
                    title: "Success!",
                    text: "Changes successfully published"
                });
                setListeningTestVersion(data?.data?.version);
                setListeningTestCustomId(data?.data?.customTestId);
            } else {
                Swal.fire({
                    icon: "error",
                    title: "Fail!",
                    text: `${data?.message || "Unknown error occurred"}`
                });
            }
        } catch (err) {
            console.error("Error occurred while publishing the changes", err);
            // This keeps you aware of exceptions like ReferenceErrors immediately
            Swal.fire({
                icon: "error",
                title: "Execution Error",
                text: err.message || "An unexpected technical error occurred."
            });
        }finally{
            console.log("Finalizing publishChanges operation, resetting submitting state.", submitting);
            setSubmitting(false);
        }
    };

    const saveChangesAsDraft = async () => {
        try{
            setSubmitting(true);
            const testId = savedAsDraftTestId;
            const adminToken = localStorage.getItem("adminToken");
            const payload = {
                title: testTitle,
                youtubeUrl,
                status: "draft",
                parts,
                questionGroups,
                questionsCount: getTotalQuestionsCount(),
                testId: listeningTestCustomId, // Ensure this is the correct identifier for the test being saved as draft
                version: listeningTestVersion // Include versioning to handle concurrent edits
            };
    
            const sendingData = { testId, payload }
    
            const res = await fetch(`${serverHost}/api/admin/listening/test/edit/save/draft/${testId}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                },
                body: JSON.stringify(sendingData)
            });
    
            const data = await res.json();
    
            if(data.message === "Listening test successfully updated" && data.data.success){
                Swal.fire({
                    icon: "success",
                    title: "Success!",
                    text: "Changes successfully saved as a draft"
                });

                setListeningTestVersion(data?.data?.version);
                setListeningTestCustomId(data?.data?.customTestId);
            }else{
                Swal.fire({
                    icon: "error",
                    title: "Fail!",
                    text: `${data.message}`
                });
            }
        }catch(err){
            console.error("Error occured while saving the changes as a draft", err);
        }finally{
            setSubmitting(false);
        }
    }

    const handleSaveUpdate = async (targetStatus) => {
        try {
            console.log("Clicked", targetStatus);

            if (targetStatus === "Draft") {
                await saveChangesAsDraft();
            } else if (targetStatus === "Published") {
                if (!publishedTestId) {
                    throw new Error("No listening test ID is available yet. Save the test first.");
                }
                await publishChanges();
            }
        } catch (err) {
            console.error("Workspace save failed:", err);
            Swal.fire({
                icon: "error",
                title: "Failed!",
                text: err.message || "Unable to save or publish changes."
            });
        }
    };

    if(loadingListeningTestData) return <DashboardSkeleton />

    return (
        <div className="h-screen bg-gray-50/50 text-gray-900 flex flex-col overflow-hidden relative">
            
            {/* Top Command Action Ribbon */}
            <header className="bg-white border-b border-gray-200 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0 shadow-sm z-10">
                <div className="flex items-center gap-4 w-full sm:w-auto">
                    <Button 
                        variant="ghost" 
                        onClick={() => navigate("/admin/listening")}
                        className="p-2 text-gray-400 hover:text-gray-900 rounded-xl"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <div className="flex-1 min-w-0">
                        <input 
                            type="text"
                            value={testTitle}
                            onChange={(e) => setTestTitle(e.target.value)}
                            className="text-2xl font-bold bg-transparent border-b border-transparent hover:border-gray-300 focus:border-blue-500 focus:outline-none transition-all w-full truncate pb-0.5"
                            placeholder="Enter Test Title..."
                        />
                        <div className="flex items-center gap-3 text-xs text-gray-400 mt-0.5">
                            <span className="flex items-center gap-1"><Headphones className="w-3.5 h-3.5" /> 4 Parts Configured</span>
                            <span>•</span>
                            <span className="flex items-center gap-1"><HelpCircle className="w-3.5 h-3.5" /> {getTotalQuestionsCount()} Live Questions</span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                    {!testSavedAsDraft && (
                        <Button 
                            variant="outline"
                            onClick={() => handleSave("Draft")}
                            className="border-gray-200 text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1.5"
                            disabled={submitting}
                        >
                            <Save className="w-4 h-4" /> Save Draft
                        </Button>
                    )}

                    {testSavedAsDraft && (
                        <Button 
                            variant="outline"
                            onClick={() => handleSaveUpdate("Draft")}
                            className="border-gray-200 text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1.5"
                            disabled={submitting}
                        >
                            <Save className="w-4 h-4" /> Save Changes As Draft
                        </Button>
                    )}
                    <Button 
                        variant={showPreview ? "default" : "outline"}
                        onClick={() => setShowPreview(!showPreview)}
                        className={`inline-flex items-center gap-1.5 ${showPreview ? "bg-purple-600 text-white hover:bg-purple-700" : "border-gray-200 text-gray-700 hover:bg-gray-50"}`}
                    >
                        <Eye className="w-4 h-4" /> {showPreview ? "Hide Preview" : "Live Student View"}
                    </Button>
                    {!testPublished && (
                        <Button 
                            onClick={() => handleSave("Published")}
                            className="bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1.5 font-medium shadow-sm"
                            disabled={submitting}
                        >
                            <CheckCircle className="w-4 h-4" /> Publish Test
                        </Button>
                    )}

                    {testPublished && (
                        <Button 
                            onClick={() => handleSaveUpdate("Published")}
                            className="bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-1.5 font-medium shadow-sm"
                            disabled={submitting}
                        >
                            <CheckCircle className="w-4 h-4" /> Publish Changes
                        </Button>
                    )}
                </div>
            </header>

            {/* Split Screen Workspace Panel */}
            <main className="flex-1 flex overflow-hidden relative">
                
                {/* Left Workspace Pane: Audio Setup & Transcripts */}
                <section className="w-1/2 border-r border-gray-200 flex flex-col bg-white overflow-hidden">
                    
                    {/* YouTube URL Injector Area */}
                    <div className="p-4 bg-gray-50/50 border-b border-gray-200 shrink-0">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                            <FaYoutube className="w-4 h-4 text-red-500" /> Master Audio Track (YouTube Video)
                        </label>
                        <input 
                            type="text"
                            value={youtubeUrl}
                            onChange={(e) => setYoutubeUrl(e.target.value)}
                            className="w-full text-sm px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                            placeholder="Paste YouTube Video URL here (e.g. https://www.youtube.com/watch?v=...)"
                        />
                        {getYoutubeId(youtubeUrl) && (
                            <div className="mt-3 aspect-video w-full rounded-xl overflow-hidden border border-gray-200 bg-black">
                                <iframe 
                                    width="100%" 
                                    height="100%" 
                                    src={`https://www.youtube.com/embed/${getYoutubeId(youtubeUrl)}`} 
                                    title="YouTube video player" 
                                    frameBorder="0" 
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                                    allowFullScreen
                                ></iframe>
                            </div>
                        )}
                    </div>

                    <div className="bg-gray-50/70 border-b border-gray-200 p-2 flex items-center gap-1.5 shrink-0 overflow-x-auto">
                        {parts.map((p, idx) => (
                            <button
                                key={p.id}
                                type="button"
                                onClick={() => setActivePartIdx(idx)}
                                className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all whitespace-nowrap ${
                                    activePartIdx === idx 
                                    ? "bg-white text-blue-600 shadow-sm border border-gray-100" 
                                    : "text-gray-500 hover:bg-gray-100/80 hover:text-gray-900"
                                }`}
                            >
                                {p.title || `Part ${idx + 1}`}
                            </button>
                        ))}
                    </div>

                    <div className="flex-1 p-6 flex flex-col gap-4 overflow-y-auto">
                        <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Part Heading</label>
                            <input 
                                type="text"
                                value={parts[activePartIdx].title}
                                onChange={(e) => updatePartTitle(activePartIdx, e.target.value)}
                                className="w-full text-xl font-bold border-b border-gray-200 focus:border-blue-500 focus:outline-none pb-2"
                                placeholder="e.g., Section 1 - Hotel Booking"
                            />
                        </div>

                        <div className="flex-1 flex flex-col min-h-0 space-y-1">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Optional Transcript / Internal Notes</label>
                            <textarea 
                                value={parts[activePartIdx].transcript}
                                onChange={(e) => updatePartTranscript(activePartIdx, e.target.value)}
                                className="w-full flex-1 p-4 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-serif text-base leading-relaxed resize-none bg-gray-50/20"
                                placeholder="Paste transcript here (optional, mostly for reference)..."
                            />
                        </div>
                    </div>
                </section>

                {/* Right Workspace Pane: Interactive Question Configurator */}
                <section className="w-1/2 flex flex-col bg-gray-50/30 overflow-hidden">
                    
                    {/* Question Block Type Ribbon */}
                    <div className="bg-gray-50/70 border-b border-gray-200 p-2 flex items-center justify-between shrink-0 overflow-x-auto gap-4">
                        <div className="flex items-center gap-1.5">
                            {questionGroups.map((g, idx) => (
                                <button
                                    key={g.id}
                                    type="button"
                                    onClick={() => setActiveGroupIdx(idx)}
                                    className={`px-3 py-1.5 text-xs font-bold rounded-lg uppercase tracking-wide border transition-all ${
                                        activeGroupIdx === idx 
                                        ? "bg-blue-50 text-blue-700 border-blue-200 shadow-xs" 
                                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-100"
                                    }`}
                                >
                                    {idx + 1}. {g.type}
                                </button>
                            ))}
                        </div>

                        {/* Fast Injectors */}
                        <div className="flex items-center gap-1 shrink-0">
                            <Button 
                                size="sm" variant="ghost" onClick={() => addQuestionGroup("Multiple Choice")}
                                className="text-blue-600 hover:bg-blue-50 text-xs px-2 h-7 font-bold"
                            >
                                <Plus className="w-3 h-3 mr-0.5" /> +MCQ
                            </Button>
                            <Button 
                                size="sm" variant="ghost" onClick={() => addQuestionGroup("Matching")}
                                className="text-blue-600 hover:bg-blue-50 text-xs px-2 h-7 font-bold"
                            >
                                <Plus className="w-3 h-3 mr-0.5" /> +Match
                            </Button>
                            <Button 
                                size="sm" variant="ghost" onClick={() => addQuestionGroup("FITB")}
                                className="text-purple-600 hover:bg-purple-50 text-xs px-2 h-7 font-bold border border-purple-200/40 rounded-md"
                            >
                                <Sparkles className="w-3 h-3 mr-0.5" /> +Notes/Map
                            </Button>
                        </div>
                    </div>

                    {/* Active Question Set List Container */}
                    <div className="flex-1 p-6 overflow-y-auto space-y-6">
                        {questionGroups[activeGroupIdx] ? (
                            <motion.div 
                                key={questionGroups[activeGroupIdx].id}
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                className="space-y-4"
                            >
                                {/* Group Setup Card */}
                                <Card className="border-gray-100 shadow-sm bg-white">
                                    <CardContent className="p-4 space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className={`text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                                                questionGroups[activeGroupIdx].type === 'FITB' ? 'text-purple-600 bg-purple-50' : 'text-blue-600 bg-blue-50'
                                            }`}>
                                                {questionGroups[activeGroupIdx].type === 'FITB' ? 'Completion/Map Labels' : `${questionGroups[activeGroupIdx].type} Focus Block`}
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
                                                <label className="text-xs font-bold text-gray-400 uppercase">Directions / Context Text</label>
                                                {questionGroups[activeGroupIdx].type === 'FITB' && (
                                                    <span className="text-[10px] text-purple-500 font-mono">Use [number] tokens anywhere below</span>
                                                )}
                                            </div>
                                            <textarea 
                                                rows={5}
                                                value={questionGroups[activeGroupIdx].instruction}
                                                onChange={(e) => {
                                                    const updated = [...questionGroups];
                                                    updated[activeGroupIdx].instruction = e.target.value;
                                                    setQuestionGroups(updated);
                                                }}
                                                className="w-full text-sm px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500 font-sans leading-relaxed"
                                            />
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Live Preview Feature Block Container */}
                                {questionGroups[activeGroupIdx].type === "FITB" && (
                                    <div className="p-4 bg-purple-50/50 border border-purple-100 rounded-xl">
                                        <h4 className="text-xs font-bold text-purple-700 uppercase tracking-wider mb-2 flex items-center gap-1">
                                            <Eye className="w-3.5 h-3.5" /> Contextual Blank Live Preview
                                        </h4>
                                        <div className="p-3 bg-white rounded-lg border border-purple-200/60 text-sm text-gray-700 leading-loose shadow-2xs">
                                            {renderInstructionWithLiveBlanks(questionGroups[activeGroupIdx].instruction)}
                                        </div>
                                    </div>
                                )}

                                {/* Nested Target Keys Configuration */}
                                <div className="space-y-3">
                                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Target Answer Key</h3>
                                    
                                    {questionGroups[activeGroupIdx].questions.map((q, qIdx) => (
                                        <div key={qIdx} className="flex gap-3 items-start bg-white p-3 border border-gray-100 rounded-xl shadow-xs">
                                            <span className="font-bold text-gray-400 text-sm pt-2 w-6 text-center">
                                                {q.number}.
                                            </span>
                                            
                                            {/* Question Prompt/Context field */}
                                            <div className="flex-1 space-y-2">
                                                <input 
                                                    type="text"
                                                    value={q.text}
                                                    onChange={(e) => updateQuestionField(activeGroupIdx, qIdx, "text", e.target.value)}
                                                    placeholder={questionGroups[activeGroupIdx].type === "FITB" ? "Optional label descriptor (e.g. Map point A)" : "Enter prompt (e.g. What is the main purpose...)"}
                                                    className="w-full text-sm px-3 py-1.5 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500"
                                                />
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs text-gray-400 font-medium whitespace-nowrap">Correct Answer:</span>
                                                    <input 
                                                        type="text"
                                                        value={q.answer}
                                                        onChange={(e) => updateQuestionField(activeGroupIdx, qIdx, "answer", e.target.value)}
                                                        placeholder="e.g. SMITH / A / 14TH JULY"
                                                        className="flex-1 text-sm px-3 py-1 bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:border-blue-500 font-semibold uppercase"
                                                    />
                                                </div>
                                            </div>

                                            {questionGroups[activeGroupIdx].questions.length > 1 && (
                                                <Button
                                                    variant="ghost"
                                                    onClick={() => removeQuestionFromGroup(activeGroupIdx, qIdx)}
                                                    className="p-1.5 text-gray-300 hover:text-red-500 mt-1"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            )}
                                        </div>
                                    ))}

                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => addQuestionToGroup(activeGroupIdx)}
                                        className="w-full border-dashed border-gray-300 text-gray-500 hover:bg-gray-50/50 py-5 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
                                    >
                                        <Plus className="w-4 h-4" /> Add Next Sequential Target Question
                                    </Button>
                                </div>
                            </motion.div>
                        ) : (
                            <div className="h-full flex items-center justify-center text-gray-400 text-sm">
                                No Question Sets Configured. Click headers to inject one.
                            </div>
                        )}
                    </div>
                </section>
            </main>

            {/* Global Live Preview Overlay Frame */}
            <AnimatePresence>
                {showPreview && (
                    <motion.div 
                        initial={{ opacity: 0, y: 10 }} 
                        animate={{ opacity: 1, y: 0 }} 
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute inset-0 top-16 bg-white z-50 flex flex-col"
                    >
                        <div className="p-4 bg-purple-900 text-white flex justify-between items-center shrink-0">
                            <span className="text-sm font-bold tracking-wide uppercase flex items-center gap-2">
                                <Eye className="w-4 h-4" /> Interactive Student Sandbox Simulator Mode
                            </span>
                            <Button size="sm" variant="secondary" onClick={() => setShowPreview(false)}>
                                Close Sandbox Environment View
                            </Button>
                        </div>
                        <div className="flex-1 flex overflow-hidden p-6 gap-6 bg-gray-100">
                            {/* Simulator Left Side View - Audio Player */}
                            <div className="w-1/2 bg-white rounded-2xl shadow-md p-6 overflow-y-auto space-y-4">
                                <h1 className="text-2xl font-bold flex items-center gap-2"><Headphones className="w-6 h-6 text-blue-600" /> Audio Player</h1>
                                {getYoutubeId(youtubeUrl) ? (
                                    <div className="aspect-video w-full rounded-xl overflow-hidden border border-gray-200 bg-black">
                                        <iframe 
                                            width="100%" 
                                            height="100%" 
                                            src={`https://www.youtube.com/embed/${getYoutubeId(youtubeUrl)}`} 
                                            title="YouTube video player" 
                                            frameBorder="0" 
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                                            allowFullScreen
                                        ></iframe>
                                    </div>
                                ) : (
                                    <div className="aspect-video w-full rounded-xl bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center text-gray-400 font-medium">
                                        No Audio Track Configured
                                    </div>
                                )}
                                <div className="pt-4">
                                    <h3 className="font-bold text-gray-800 mb-2">{parts[activePartIdx].title || "Transcript"}</h3>
                                    <p className="text-gray-600 leading-relaxed whitespace-pre-wrap">{parts[activePartIdx].transcript || "No transcript provided for this part."}</p>
                                </div>
                            </div>
                            
                            {/* Simulator Right Side View - Questions */}
                            <div className="w-1/2 bg-white rounded-2xl shadow-md p-6 overflow-y-auto space-y-6">
                                {questionGroups.map((group, gIdx) => (
                                    <div key={group.id} className="space-y-4 border-b border-gray-100 pb-6 last:border-0">
                                        <h3 className="font-sans font-bold text-gray-800 text-sm uppercase tracking-wider bg-gray-50 px-3 py-1.5 rounded-lg">
                                            Questions {group.questions[0]?.number || "?"} - {group.questions[group.questions.length - 1]?.number || "?"} ({group.type})
                                        </h3>
                                        <div className="text-sm text-gray-700 leading-relaxed">
                                            {group.type === "FITB" ? renderInstructionWithLiveBlanks(group.instruction) : <p className="whitespace-pre-wrap">{group.instruction}</p>}
                                        </div>
                                        {group.type !== "FITB" && (
                                            <div className="space-y-3">
                                                {group.questions.map((q) => (
                                                    <div key={q.number} className="flex gap-4 items-start bg-gray-50/50 p-3 rounded-xl border border-gray-100">
                                                        <span className="font-bold text-gray-600 text-sm">{q.number}.</span>
                                                        <div className="flex-1 text-sm text-gray-800 font-sans">{q.text || "Empty prompt field..."}</div>
                                                        <input type="text" placeholder="Answer..." className="border border-gray-300 rounded px-2 py-1 text-sm font-semibold uppercase text-center w-36 bg-white outline-none focus:border-blue-500" />
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}