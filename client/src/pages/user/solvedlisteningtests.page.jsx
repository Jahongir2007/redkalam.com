import { Button } from "../../components/ui/button.jsx";
import { Card, CardContent } from "../../components/ui/card.jsx";
import UserNavbar from "../../components/Navbar/usernavbar.jsx";
import { motion } from "framer-motion";
import { useAuth } from "../../hooks/auth.hook.jsx";
import { navigate } from "../../Router.jsx";
import DashboardSkeleton from "../../components/ui/dashboard.skeleton.jsx";
import { useState, useEffect } from "react";
import { 
  FileText, 
  BookOpen, 
  Trophy, 
  ChevronRight, 
  Award, 
  BarChart3, 
  Sparkles, 
  Loader2,
  Calendar,
  Headphones
} from "lucide-react";
import {serverHost} from "../../config/serverhost.jsx";
import { isEstimatedBand, estimatedBandNote } from "../../config/band.js";
import useTestStore from "../../stores/testStore.js";

export default function UserSolvedListeningTestsPage() {
  const [listeningTests, setListeningTests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const LIMIT = 5;
  const [loadingMore, setLoadingMore] = useState(false);
  const setTestId = useTestStore((state) => state.setTestId);

  useEffect(() => {
    const getUserSolvedListeningTests = async () => {
      try {
        if (loading) return;
        setLoading(true);
        const userToken = localStorage.getItem("userToken") ?? "Unknown";
        const res = await fetch(`${serverHost}/api/user/listening/tests/results?page=${page}&limit=${LIMIT}`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${userToken}`
          }
        });
        const data = await res.json();
        if (!res.ok) {
          console.log("Error getting user listening tests results data.", data);
        }

        if (data?.message === "User listening test results found" && data?.data?.success) {
          setListeningTests(data?.data?.userListeningTestResults);

          if (data?.data?.userListeningTestResults.length < LIMIT) {
            setHasMore(false);
          }
        } else if (page === 1 && data.message === "User listening test not found" && !data.data.success) {
          setReadingTests([]);
        } else if (page !== 1 && data.message === "User listening test not found" && !data.data.success) {
          setHasMore(false);
        }
      } catch (err) {
        console.log("Error on getUserSolvedListeningTests", err);
      } finally {
        setLoading(false);
      }
    };

    getUserSolvedListeningTests();
  }, []);

  const isAuth = useAuth();

  if (isAuth === null) return <DashboardSkeleton />;

  if (!isAuth) {
    navigate("/login");
    return null;
  }

  const handleLoadMoreUSerReadingTests = async () => {
    try {
      if (loadingMore) return;

      setLoadingMore(true);
      const nextPage = page + 1;
      setPage(nextPage);
      const userToken = localStorage.getItem("userToken") ?? "Unknown";
      const res = await fetch(`${serverHost}/api/user/listening/tests/results?page=${nextPage}&limit=${LIMIT}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${userToken}`
        }
      });

      const data = await res.json();
      if (!res.ok) {
        console.log("Error loading more user listening data.", data);
      }

      if (data.message === "User listening test results found" && data.data.success) {
        setReadingTests(prev => {
          const combined = [...prev, ...data.data.userListeningTestResults];
          return Array.from(
            new Map(combined.map(item => [item._id, item])).values()
          );
        });

        if (data?.data?.userListeningTestResults.length < LIMIT) {
          setHasMore(false);
        }
      } else if (page === 1 && data.message === "User listening test not found" && !data.data.success) {
        setReadingTests([]);
      } else if (page !== 1 && data.message === "User listening test not found" && !data.data.success) {
        setHasMore(false);
      }
    } catch (err) {
      console.log("Error loading more user listening tests data", err);
    } finally {
      setLoadingMore(false);
    }
  };

  const handleShowTestResultFeedback = async (testId) => {
    try{
      setTestId(testId);
      navigate("/user/listening/feedback");
    }catch(err){
      console.error("Error occured while getting user listening test feedback", err);
    }
  }

  if (loading) {
    return <DashboardSkeleton />;
  }

  const averageScore = listeningTests.length
    ? (
        listeningTests.reduce((acc, readingTest) => acc + (readingTest?.bandScore || 0), 0) /
        listeningTests.length
      ).toFixed(1)
    : "0.0";

  const bestScore = listeningTests.length
    ? Math.max(...listeningTests.map((r) => r?.bandScore || 0)).toFixed(1)
    : "0.0";

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-900 antialiased">
      <UserNavbar activePage={"home"} />

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Welcome Header */}
        <section className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-3xl p-8 text-white shadow-xl shadow-slate-900/10">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="max-w-2xl space-y-2"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <Sparkles className="w-3.5 h-3.5" /> IELTS Progress Hub
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Welcome back
            </h1>
            <p className="text-slate-300 text-sm sm:text-base">
              Track your IELTS writing progress, review AI feedback, and accelerate your overall band target.
            </p>
          </motion.div>
        </section>

        {/* Stats Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Solved Listening Tests
                </p>
                <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {listeningTests.length}
                </h2>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                <BarChart3 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Average Band Score
                </p>
                <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {averageScore}
                </h2>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Best Band Score
                </p>
                <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {bestScore}
                </h2>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Action Bar */}
        <section className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            className="relative rounded-xl px-5 py-2.5 font-medium bg-white hover:bg-slate-50 border-slate-200 text-slate-700 shadow-sm flex items-center gap-2"
            onClick={() => navigate("/user")}
          >
            <FileText className="w-4 h-4" />
            Recent Essays
          </Button>

          <Button
            variant="outline"
            className="rounded-xl px-5 py-2.5 font-medium bg-white hover:bg-slate-50 border-slate-200 text-slate-700 shadow-sm flex items-center gap-2"
            onClick={() => navigate("/user/reading/solved")}
          >
            <BookOpen className="w-4 h-4" />
            Reading Tests
          </Button>

          <Button
            className="rounded-xl px-5 py-2.5 font-medium shadow-sm transition-all flex items-center gap-2"
            onClick={() => navigate("/user/listening/solved")}
          >
            <Headphones className="w-4 h-4" />
            Listening Test
          </Button>

          <Button
            variant="outline"
            className="relative rounded-xl px-5 py-2.5 font-medium bg-white hover:bg-slate-50 border-slate-200 text-slate-700 shadow-sm flex items-center gap-2"
            onClick={() => navigate("/leaderboard")}
          >
            <Trophy className="w-4 h-4 text-amber-500" />
            Leaderboard
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white uppercase tracking-wider ml-1">
              New
            </span>
          </Button>
        </section>

        {/* Essays List Section */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Recent Listening tests
            </h2>
            <span className="text-xs font-medium text-slate-500">
              Showing {listeningTests.length} entries
            </span>
          </div>

          {listeningTests.length === 0 ? (
            <Card className="rounded-2xl border border-dashed border-slate-300 bg-white">
              <CardContent className="p-12 text-center flex flex-col items-center justify-center space-y-3">
                <div className="p-4 bg-slate-100 text-slate-400 rounded-full">
                  <FileText className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-semibold text-slate-800">
                  No solved listening tests found
                </h3>
                <p className="text-sm text-slate-500 max-w-sm">
                  You haven't submitted any listening test yet. Submit your first listening test to get instant band scores.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {listeningTests.map((listeningTest) => (
                <Card
                  key={listeningTest?._id}
                  className="rounded-2xl border border-slate-200/80 bg-white shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <CardContent className="p-6 flex flex-col justify-between h-full space-y-4">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-semibold text-base text-slate-900 line-clamp-2 leading-snug">
                          {listeningTest?.listeningTest?.title || "Untitled Reading Test"}
                        </h3>
                        <span
                          className="shrink-0 px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200"
                          title={isEstimatedBand(listeningTest?.totalQuestions) ? estimatedBandNote(listeningTest.totalQuestions) : undefined}
                        >
                          {isEstimatedBand(listeningTest?.totalQuestions) ? "Est. band" : "Band"} {listeningTest?.bandScore ?? "N/A"}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-4 pt-2 border-t border-slate-100">
                      <div className="flex items-center text-xs text-slate-500 gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {listeningTest?.createdAt
                          ? new Date(listeningTest.createdAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric"
                            })
                          : "Unknown date"}
                      </div>

                     <Button
                        variant="outline"
                        className="w-full flex items-center justify-between rounded-xl border-slate-200 font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 group"
                        onClick={() => {
                          // window.location.href = `/feedback?id=${listeningTest._id}`;
                          handleShowTestResultFeedback(listeningTest._id);
                        }}
                      >
                        <span>View Result</span>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Load More Pagination Trigger */}
          {hasMore && listeningTests.length > 0 && (
            <div className="flex justify-center pt-4">
              <Button
                onClick={handleLoadMoreUSerReadingTests}
                disabled={loadingMore}
                variant="outline"
                className="rounded-xl px-8 py-2.5 font-medium border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-sm flex items-center gap-2"
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
                    <span>Loading...</span>
                  </>
                ) : (
                  <span>Load More Listening Tests</span>
                )}
              </Button>
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-slate-200/80 bg-white py-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} RedKalam. All rights reserved.
      </footer>
    </div>
  );
}