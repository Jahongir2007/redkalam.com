import { Card, CardContent } from "../../components/ui/card.jsx";
import { Button } from "../../components/ui/button.jsx";
import { motion } from "framer-motion";
import { navigate } from "../../Router.jsx";
import {
  BookOpen,
  Search,
  FileText,
  Play,
  Layers,
  Sparkles,
  ArrowRight,
  X
} from "lucide-react";
import DashboardSkeleton from "../../components/ui/dashboard.skeleton.jsx";
import { useState, useEffect, useRef } from "react";
import { serverHost } from "../../config/serverhost.jsx";
import Swal from "sweetalert2";
import { useAuth } from "../../hooks/auth.hook.jsx";
import UserNavbar from "../../components/Navbar/usernavbar.jsx";

export default function GetListeningTestsPage() {
  const isAuth = useAuth();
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
  const cachePageRef = useRef(1);

  // Track if initial base data has been loaded
  const hasInitialFetched = useRef(false);

  // Primary function to fetch paginated database items
  const fetchListeningTests = async (pageNum = 1, append = false) => {
    try {
      if (!append) setLoading(true);
      const userToken = localStorage.getItem("userToken");
      const res = await fetch(`${serverHost}/api/user/listening/tests?page=${pageNum}&limit=${LIMIT}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${userToken}`
        }
      });

      const data = await res.json();
      if (res.ok && data.data?.listeningTests) {
        const incomingTests = data.data.listeningTests;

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
        console.log("Error fetching listening tests:", data);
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
      console.log("Function is running")
      if (!append) setLoadingMoreSearchResult(true);
      const userToken = localStorage.getItem("userToken") ?? "unknown";
      const res = await fetch(`${serverHost}/api/user/listening/tests/search?q=${encodeURIComponent(searchQueryForFetching)}&page=${pageNum}&limit=${LIMIT}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${userToken}`
        }
      });

      const data = await res.json();
      if (!res.ok) {
        console.log("Response for fetching search result is not ok", data);
      }

      console.log(data);

      if (data.message === "Listening test not found" || !data.data?.success) {
        if (!append) setTests([]);
        setHasMore(false);
        setHasMoreSearchResult(false);
      } else if (data.message === "Listening test successfully found" && data.data?.success) {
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
      console.error("Error occurred while fetching search results", err);
    } finally {
      setLoadingMoreSearchResult(false);
    }
  };

  useEffect(() => {
    if (isAuth !== true) return;

    if (!hasInitialFetched.current) {
      hasInitialFetched.current = true;
      fetchListeningTests(1, false);
      return;
    }

    const timer = setTimeout(async () => {
      if (!searchQuery.trim()) {
        setPage(1);
        setSearchResultPage(1);
        setHasMoreSearchResult(false);
        fetchListeningTests(1, false);
        return;
      }

      setSearchResultPage(1);
      await fetchMoreSearchResult(searchQuery, 1, false);
    }, 500);

    return () => clearTimeout(timer);
  }, [isAuth, searchQuery]);

  const handleLoadMoreReadingTests = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    const nextPage = page + 1;
    setPage(nextPage);
    await fetchListeningTests(nextPage, true);
  };

  const handleLoadMoreSearchResult = async () => {
    if (loadingMoreSearchResult || !hasMoreSearchResult) return;
    setLoadingMoreSearchResult(true);
    const nextSearchResultPage = searchResultPage + 1;
    setSearchResultPage(nextSearchResultPage);
    await fetchMoreSearchResult(searchQuery, nextSearchResultPage, true);
  };

  const handleStartTest = async (listeningTestId) => {
    try {
      setLoading(true);
      const userToken = localStorage.getItem("userToken") ?? "unknown";
      const res = await fetch(`${serverHost}/api/user/listening/test/solve/${listeningTestId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${userToken}`
        }
      });

      const data = await res.json();

      if (!res.ok) {
        console.log("Server response for starting test is not OK", data.message ?? data);
      }

      if (data.message === "Listening test successfully found" && data.data.success) {
        localStorage.setItem("solvingListeningTest", listeningTestId);
        navigate("/user/listening/test/solve");
      } else {
        Swal.fire({
          title: 'Something went wrong',
          text: data.message ?? "An error occurred. Please try again later.",
          icon: 'error',
          confirmButtonColor: '#dc2626',
        });
      }
    } catch (err) {
      console.error("Error occurred while starting reading test", err);
    } finally {
      setLoading(false);
    }
  };

  if (isAuth === null) return <DashboardSkeleton />;

  if (!isAuth) {
    navigate("/login");
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-900 pb-20 antialiased">
      <UserNavbar activePage={"listening"} />

      {/* Hero / Header Section */}
      <section className="pt-10 pb-6 px-6 max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200/80 pb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Practice & Assessment
            </div>
            <motion.h1
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 flex items-center gap-3"
            >
              IELTS Listening Practice
            </motion.h1>
            <p className="text-slate-500 text-sm mt-1.5 max-w-xl">
              Sharpen your time management, part analysis, and answer accuracy with authentic listening tests.
            </p>
          </div>

          {/* Quick Counter Badge */}
          <div className="hidden md:flex items-center gap-3 bg-white px-4 py-2.5 rounded-xl border border-slate-200/80 shadow-sm shrink-0">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Available Modules</p>
              <p className="text-sm font-bold text-slate-900">{tests.length} Loaded</p>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Utility Bar */}
      <section className="px-6 pb-6 max-w-6xl mx-auto">
        <div className="relative max-w-lg">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search tests by title or topic..."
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

      {/* Reading Test Cards Grid */}
      <section className="px-6 max-w-6xl mx-auto space-y-4">
        {loading && !tests.length ? (
          <div className="space-y-4 py-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-28 bg-slate-200/60 animate-pulse rounded-2xl" />
            ))}
          </div>
        ) : tests.length === 0 ? (
          <div className="text-center py-16 bg-white border border-slate-200/80 rounded-2xl shadow-sm space-y-3">
            <div className="p-3 bg-slate-100 text-slate-400 rounded-full w-fit mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <p className="text-slate-700 font-semibold text-base">No listening tests found</p>
            <p className="text-slate-400 text-xs max-w-sm mx-auto">
              We couldn't find any practice modules matching your criteria. Try adjusting your search query.
            </p>
          </div>
        ) : (
          tests.map((test, i) => {
            const testId = test._id || test.id;
            const passageCount = test.passages?.length ?? 3;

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
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider ${
                            test.status === "published"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
                              : "bg-amber-50 text-amber-700 border border-amber-200/60"
                          }`}
                        >
                          {test.status || "Ready"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500">
                        <span className="flex items-center gap-1.5 bg-slate-100 px-2.5 py-1 rounded-md text-slate-600">
                          <FileText className="w-3.5 h-3.5 text-slate-400" />
                          {test.questionsCount || 40} Questions
                        </span>
                        <span className="flex items-center gap-1.5 bg-slate-100 px-2.5 py-1 rounded-md text-slate-600">
                          <Layers className="w-3.5 h-3.5 text-slate-400" />
                          {passageCount} Passages
                        </span>
                        <span className="text-slate-400">Approx. 60 mins</span>
                      </div>
                    </div>

                    <div className="flex items-center pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                      <Button
                        onClick={() => handleStartTest(testId)}
                        className="w-full md:w-auto rounded-xl px-5 py-2.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 !text-white shadow-sm transition-all flex items-center justify-center gap-2 group/btn"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Start Test</span>
                        <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover/btn:translate-x-0.5 transition-transform" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })
        )}

        {/* Pagination Trigger Controls */}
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
              Load More Search Results
            </Button>
          )}
        </div>
      </section>
    </div>
  );
}