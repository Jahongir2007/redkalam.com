import { Card, CardContent } from "../../components/ui/card.jsx";
import { Button } from "../../components/ui/button.jsx";
import { motion } from "framer-motion";
import { navigate } from "../../Router.jsx";
import { adminCan } from "../../config/adminroles.js";
import { 
  BookOpen, 
  PlusCircle, 
  Search, 
  Edit, 
  Eye, 
  Trash2,
  FileText,
  ArrowLeft,
  X,
  Layers,
  ShieldCheck
} from "lucide-react";
import { useAdminAuth } from "../../hooks/auth.hook.jsx";
import DashboardSkeleton from "../../components/ui/dashboard.skeleton.jsx";
import { useState, useEffect, useRef } from "react";
import { serverHost } from "../../config/serverhost.jsx";
import Swal from "sweetalert2";
import useReadingTestPreviewStore from "../../stores/readingpreview.store.js";

export default function ManageReadingTestsPage() {
    const isAdminAuth = useAdminAuth();
    const canEditTests = adminCan("tests:edit");
    const [tests, setTests] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const LIMIT = 5;
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [searchResultPage, setSearchResultPage] = useState(1);
    const [hasMoreSearchResult, setHasMoreSearchResult] = useState(false);
    const [loadingMoreSearchResult, setLoadingMoreSearchResult] = useState(false);
    const [loadingNavigateToEditPage, setLoadingNavigateToEditPage] = useState(false);
    const cachePageRef = useRef(1);

    // Track if the initial base data has been loaded yet
    const hasInitialFetched = useRef(false);

    // Primary function to fetch paginated database items
    const fetchReadingTests = async (pageNum = 1, append = false) => {
        try {
            if (!append) setLoading(true);
            const adminToken = localStorage.getItem("adminToken");
            const res = await fetch(`${serverHost}/api/admin/reading/tests?page=${pageNum}&limit=${LIMIT}`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                }
            });

            const data = await res.json();
            if (res.ok && data.data?.readingTests) {
                const incomingTests = data.data.readingTests;
                
                cachePageRef.current = pageNum;
                if (append) {
                    setTests(prev => {
                        const combined = [...prev, ...incomingTests];
                        return Array.from(
                            new Map(combined.map(item => [item._id || item.id, item])).values()
                        );
                    });
                } else {
                    setTests(incomingTests);
                }
                
                setHasMore(incomingTests.length === LIMIT);
            } else {
                console.log("Error fetching reading tests:", data);
                if (!append) setTests([]);
            }
        } catch (err) {
            console.log("Error on fetchReadingTests()", err);
            if (!append) setTests([]);
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };

    const fetchMoreSearchResult = async (searchQueryForFetching = searchQuery, pageNum = 1, append = false) => {
        try {
            if (!append) setLoadingMoreSearchResult(true);
            const adminToken = localStorage.getItem("adminToken");
            const res = await fetch(`${serverHost}/api/admin/reading/tests/search?q=${encodeURIComponent(searchQueryForFetching)}&page=${pageNum}&limit=${LIMIT}`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                }
            });

            const data = await res.json();
            if (!res.ok) {
                console.log("Response for fetching search result is not ok", data);
            }

            if (data.message === "Reading test not found" || !data.data?.success) {
                if (!append) setTests([]);
                setHasMore(false);
                setHasMoreSearchResult(false);
            } else if (data.message === "Reading test successfully found" && data.data?.success) {
                const incomingResults = data.data.searchResult || [];
                if (append) {
                    setTests(prev => {
                        const combined = [...prev, ...incomingResults];
                        return Array.from(
                            new Map(combined.map(item => [item._id || item.id, item])).values()
                        );
                    });
                } else {
                    setTests(incomingResults);
                }
                setHasMore(false); 
                setHasMoreSearchResult(incomingResults.length === LIMIT);
            }
        } catch (err) {
            console.error("Error occurred while fetching more search result data", err);
        } finally {
            setLoadingMoreSearchResult(false);
        }
    };

    // Combined Hook: Handles initial fetch and search updates cleanly safely guarded by auth state
    useEffect(() => {
        if (isAdminAuth !== true) return;

        if (!hasInitialFetched.current) {
            hasInitialFetched.current = true;
            fetchReadingTests(1, false);
            return;
        }

        const timer = setTimeout(async () => {
            if (!searchQuery.trim()) {
                setPage(1);
                setSearchResultPage(1);
                setHasMoreSearchResult(false);
                fetchReadingTests(1, false);
                return;
            }

            setSearchResultPage(1); 
            await fetchMoreSearchResult(searchQuery, 1, false);
        }, 500);

        return () => clearTimeout(timer);
    }, [isAdminAuth, searchQuery]);

    const handleLoadMoreReadingTests = async () => {
        if (loadingMore || !hasMore) return;
        setLoadingMore(true);
        const nextPage = page + 1;
        setPage(nextPage);
        await fetchReadingTests(nextPage, true);
    };

    const handleLoadMoreSearchResult = async () => {
        if (loadingMoreSearchResult || !hasMoreSearchResult) return;
        setLoadingMoreSearchResult(true);
        const nextSearchResultPage = searchResultPage + 1;
        setSearchResultPage(nextSearchResultPage);
        await fetchMoreSearchResult(searchQuery, nextSearchResultPage, true);
    };

    const handleDelete = async (id) => {
        Swal.fire({
            title: 'Are you sure?',
            text: "You won't be able to revert this!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#dc2626',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Yes, delete it!'
        }).then(async (result) => {
            if (result.isConfirmed) {
                try {
                    const adminToken = localStorage.getItem("adminToken");
                    const res = await fetch(`${serverHost}/api/admin/reading/tests/${id}`, {
                        method: "DELETE",
                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${adminToken}`
                        },
                        body: JSON.stringify({
                            cachePage: cachePageRef.current,
                            cacheLimit: LIMIT
                        })
                    }); 

                    const data = await res.json();
                    if (!res.ok) {
                        console.error("Error while deleting the reading test", data);
                        Swal.fire(
                            'Error!',
                            data.message || 'An error occurred while deleting the test. Please try again later.',
                            'error'
                        );
                        return;
                    }

                    if(data?.message === "Reading Test successfully deleted" && data?.data?.success){
                        Swal.fire({
                            title: 'Deleted!',
                            text: "Reading Test successfully deleted.",
                            icon: 'success',
                            confirmButtonColor: '#059669'
                        });

                        setTests(tests.filter(test => test.id !== id && test._id !== id));
                    }else{
                        Swal.fire({
                            title: "Failed!",
                            text: data?.message ?? "Something went wrong",
                            icon: "error",
                            confirmButtonColor: "#dc2626"
                        });
                    }
                }catch(err){
                    console.error("Error occurred while deleting the reading test", err);
                    Swal.fire(
                        'Error!',
                        'An error occurred while deleting the test. Please try again later.',
                        'error'
                    );
                }
            }
        });
    };

    const handleNavigateToEditPage = async (readingTestId) => {
        try{
            setLoadingNavigateToEditPage(true);
            localStorage.setItem("readingTestIdForEditing", readingTestId);
            navigate(`/admin/reading/edit`);
        }catch(err){
            console.error("Error occured while navigating to reading test edit page", err);
        }finally{
            setLoadingNavigateToEditPage(false);
        }
    };

    const handleShowPreviewReadingTest = async (testId) => {
        try{
            const setTestId = useReadingTestPreviewStore.getState().setTestId;
            setTestId(testId);
            navigate("/admin/reading/preview");
        }catch(err){
            console.err("Error on handleShowPreviewReadingTest", err);
        }
    }

    if (isAdminAuth === null || (loading && !hasInitialFetched.current)) return <DashboardSkeleton />;
    
    if (!isAdminAuth) {
        navigate("/login");
        return null;
    }

    return (
        <div className="min-h-screen bg-slate-50/50 text-slate-900 pb-20 antialiased">
            {/* Navigation & Header Section */}
            <section className="pt-8 pb-6 px-6 max-w-7xl mx-auto space-y-6">
                {/* Back Button */}
                <div>
                    <button
                        onClick={() => navigate("/admin")}
                        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200/80 px-3.5 py-2 rounded-xl transition-all shadow-sm"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Back to Dashboard
                    </button>
                </div>

                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200/80 pb-8">
                    <div>
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 mb-3">
                            <ShieldCheck className="w-3.5 h-3.5" /> Admin Control
                        </div>
                        <motion.h1
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 flex items-center gap-3"
                        >
                            Reading Tests
                        </motion.h1>
                        <p className="text-slate-500 text-sm mt-1.5 max-w-xl">
                            Create, update, preview, and delete IELTS Reading test modules for student assessments.
                        </p>
                    </div>
                    
                    {canEditTests && (
                    <Button 
                        onClick={() => navigate("/admin/reading/create/test")}
                        className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 !text-white shadow-sm transition-all self-start md:self-auto shrink-0"
                    >
                        <PlusCircle className="w-4 h-4 shrink-0" />
                        Create New Test
                    </Button>
                    )}
                </div>
            </section>

            {/* Search Tool Utilities */}
            <section className="px-6 pb-6 max-w-7xl mx-auto">
                <div className="relative max-w-md">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input 
                        type="text" 
                        placeholder="Search tests by title..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-sm"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery("")}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-md"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </section>

            {/* Tests Item Cards Listing */}
            <section className="px-6 max-w-7xl mx-auto space-y-4">
                {loading && !tests.length ? (
                    <div className="space-y-4 py-2">
                        {[1, 2, 3].map((n) => (
                            <div key={n} className="h-28 bg-slate-200/60 animate-pulse rounded-2xl" />
                        ))}
                    </div>
                ) : tests.length === 0 ? (
                    <div className="text-center py-16 bg-white border border-slate-200/80 rounded-2xl shadow-sm space-y-3">
                        <div className="p-3 bg-slate-100 text-slate-400 rounded-full w-fit mx-auto">
                            <BookOpen className="w-6 h-6" />
                        </div>
                        <p className="text-slate-700 font-semibold text-base">No reading tests found</p>
                        <p className="text-slate-400 text-xs max-w-sm mx-auto">
                            There are currently no reading tests matching your search query or saved in the database.
                        </p>
                    </div>
                ) : (
                    tests.map((test, i) => {
                        const testId = test._id || test.id;
                        const isPublished = test.status?.toLowerCase() === "published";

                        return (
                            <motion.div
                                key={testId || i}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.04 }}
                            >
                                <Card className="border border-slate-200/80 bg-white shadow-sm hover:shadow-md transition-all rounded-2xl overflow-hidden group">
                                    <CardContent className="p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                                        <div className="space-y-2.5">
                                            <div className="flex items-center gap-2.5">
                                                <h3 className="font-bold text-lg md:text-xl text-slate-900 group-hover:text-emerald-600 transition-colors">
                                                    {test.title}
                                                </h3>
                                                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider ${
                                                    isPublished 
                                                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60" 
                                                        : "bg-amber-50 text-amber-700 border border-amber-200/60"
                                                }`}>
                                                    {test.status || "Draft"}
                                                </span>
                                            </div>
                                            
                                            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-500">
                                                <span className="flex items-center gap-1.5 bg-slate-100 px-2.5 py-1 rounded-md text-slate-600">
                                                    <FileText className="w-3.5 h-3.5 text-slate-400" />
                                                    {test.questionsCount ?? 40} Questions
                                                </span>
                                                <span className="flex items-center gap-1.5 bg-slate-100 px-2.5 py-1 rounded-md text-slate-600">
                                                    <Layers className="w-3.5 h-3.5 text-slate-400" />
                                                    {test.passagesCount ?? test.passages?.length ?? 3} Passages
                                                </span>
                                            </div>
                                        </div>

                                        {/* Actions Bar */}
                                        <div className="flex items-center gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 shrink-0">
                                            {canEditTests && (
                                            <Button 
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleNavigateToEditPage(testId)}
                                                className="rounded-xl px-3.5 py-2 text-xs font-semibold bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm transition-all inline-flex items-center gap-1.5"
                                            >
                                                <Edit className="w-3.5 h-3.5 text-slate-500" /> Edit
                                            </Button>
                                            )}

                                            <Button 
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleShowPreviewReadingTest(testId)}
                                                className="rounded-xl px-3.5 py-2 text-xs font-semibold bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm transition-all inline-flex items-center gap-1.5"
                                            >
                                                <Eye className="w-3.5 h-3.5 text-slate-500" /> Preview
                                            </Button>

                                            {canEditTests && (
                                            <Button 
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleDelete(testId)}
                                                className="rounded-xl px-3.5 py-2 text-xs font-semibold bg-rose-50 border-rose-200/80 text-rose-600 hover:bg-rose-100 hover:text-rose-700 shadow-sm transition-all inline-flex items-center gap-1.5"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" /> Delete
                                            </Button>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        );
                    })
                )}

                {/* Pagination Triggers */}
                <div className="pt-6 flex justify-center">
                    {hasMore && (
                        <Button 
                            onClick={handleLoadMoreReadingTests} 
                            variant="outline"
                            className="rounded-xl px-7 py-2.5 text-xs font-semibold bg-white border-slate-200 hover:bg-slate-50 text-slate-700 shadow-sm transition-all"
                        >
                            {loadingMore && (
                                <div className="w-3.5 h-3.5 border-2 border-slate-600 border-t-transparent rounded-full animate-spin mr-2 inline-block" />
                            )}
                            Load More Tests
                        </Button>
                    )}

                    {hasMoreSearchResult && (
                        <Button 
                            onClick={handleLoadMoreSearchResult} 
                            variant="outline"
                            className="rounded-xl px-7 py-2.5 text-xs font-semibold bg-white border-slate-200 hover:bg-slate-50 text-slate-700 shadow-sm transition-all"
                        >
                            {loadingMoreSearchResult && (
                                <div className="w-3.5 h-3.5 border-2 border-slate-600 border-t-transparent rounded-full animate-spin mr-2 inline-block" />
                            )}
                            Load More Results
                        </Button>
                    )}
                </div>
            </section>
        </div>
    );
}