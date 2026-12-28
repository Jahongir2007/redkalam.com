import { Button } from "../../components/ui/button.jsx";
import { Card, CardContent } from "../../components/ui/card.jsx";
import UserNavbar from "../../components/Navbar/usernavbar.jsx";
import { motion } from "framer-motion";
import { useAuth } from "../../hooks/auth.hook.jsx";
import { navigate } from "../../Router.jsx";
import DashboardSkeleton from "../../components/ui/dashboard.skeleton.jsx";
import { useState, useEffect } from "react";
import { 
  BookOpen, 
  Award, 
  ArrowLeft, 
  Sparkles, 
  CheckCircle2, 
  XCircle, 
  Target,
  Clock,
  AlertCircle
} from "lucide-react";
import { serverHost } from "../../config/serverhost.jsx";
import { isEstimatedBand, estimatedBandNote } from "../../config/band.js";
import useTestStore from "../../stores/testStore.js";

export default function UserSolvedListeningTestFeedbackPage() {
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const isAuth = useAuth();
  const storeTestId = useTestStore((state) => state.testId);

  useEffect(() => {
    const fetchFeedback = async () => {
      try {
        setLoading(true);
        // Fallback to URL search params if store state is cleared on hard refresh
        const urlParams = new URLSearchParams(window.location.search);
        const urlTestId = urlParams.get("id");
        const activeTestId = storeTestId || urlTestId;

        if (!activeTestId) {
          navigate("/user/reading/solved");
          return;
        }

        const userToken = localStorage.getItem("userToken") ?? "Unknown";
        const res = await fetch(`${serverHost}/api/user/listening/test/feedback/${activeTestId}`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${userToken}`
          }
        });
        
        const data = await res.json();
        
        if (!res.ok) {
          throw new Error(data.message || "Failed to fetch feedback");
        }
        console.log(data);
        if (data?.data?.success) {
          setFeedback(data.data.listeningTestFeedback);
        } else {
          setError("Feedback not found.");
        }
      } catch (err) {
        console.error("Error on fetching listening test feedback", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (isAuth) {
      fetchFeedback();
    }
  }, [isAuth, storeTestId]);

  if (isAuth === null || loading) return <DashboardSkeleton />;

  if (!isAuth) {
    navigate("/login");
    return null;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50/50 flex flex-col items-center justify-center p-4">
        <AlertCircle className="w-12 h-12 text-rose-500 mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Something went wrong</h2>
        <p className="text-slate-500 mb-6">{error}</p>
        <Button onClick={() => navigate("/user/reading/solved")} variant="outline">
          Go Back
        </Button>
      </div>
    );
  }

  const {
    title = feedback.listeningTest.title,
    bandScore = feedback.bandScore,
    correctAnswers = feedback.score,
    totalQuestions = feedback.totalQuestions,
    timeTaken = "60:00",
    answers = feedback.answers
  } = feedback || {};

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-900 antialiased">
      <UserNavbar activePage={"home"} />

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        
        {/* Navigation / Back Button */}
        <button 
          onClick={() => navigate("/user/reading/solved")}
          className="flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
          Back to Solved Tests
        </button>

        {/* Header Section */}
        <section className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-3xl p-8 text-white shadow-xl shadow-slate-900/10">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="max-w-3xl space-y-3"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30">
              <Sparkles className="w-3.5 h-3.5" /> Detailed Feedback
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-snug">
              {title}
            </h1>
            <p className="text-slate-300 text-sm sm:text-base">
              Review your performance below. Check the explanations for incorrect answers to improve your strategy.
            </p>
          </motion.div>
        </section>

        {/* Stats Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-4 gap-5">
          <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  {isEstimatedBand(totalQuestions) ? "Estimated Band" : "Band Score"}
                </p>
                <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {bandScore.toFixed(1)}
                </h2>
                {isEstimatedBand(totalQuestions) && (
                  <p className="text-[11px] text-slate-500 mt-0.5" title={estimatedBandNote(totalQuestions)}>
                    Scaled from {totalQuestions} questions
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                <Target className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Correct Answers
                </p>
                <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {correctAnswers} <span className="text-base text-slate-400 font-medium">/ {totalQuestions}</span>
                </h2>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
                <XCircle className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Incorrect
                </p>
                <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {totalQuestions - correctAnswers}
                </h2>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Time Taken
                </p>
                <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {timeTaken}
                </h2>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Answers Breakdown Section */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-slate-500" />
              Question Breakdown
            </h2>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="grid grid-cols-12 gap-4 p-4 bg-slate-50 border-b border-slate-200/80 text-xs font-bold text-slate-500 uppercase tracking-wider">
              <div className="col-span-2 text-center">Q #</div>
              <div className="col-span-4">Your Answer</div>
              <div className="col-span-4">Correct Answer</div>
              <div className="col-span-2 text-center">Status</div>
            </div>

            <div className="divide-y divide-slate-100">
              {answers.length > 0 ? (
                answers.map((ans, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-4 p-4 items-center hover:bg-slate-50/50 transition-colors">
                    <div className="col-span-2 text-center font-semibold text-slate-700">
                      {ans.number || idx + 1}
                    </div>
                    <div className="col-span-4">
                      <span className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                        ans.correct 
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60" 
                          : "bg-rose-50 text-rose-700 border border-rose-200/60"
                      }`}>
                        {ans.userAnswer || "Not Answered"}
                      </span>
                    </div>
                    <div className="col-span-4">
                      <span className="px-3 py-1.5 rounded-lg text-sm font-medium bg-slate-100 text-slate-700 border border-slate-200/60">
                        {ans.correctAnswer}
                      </span>
                    </div>
                    <div className="col-span-2 flex justify-center">
                      {ans.correct ? (
                        <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                      ) : (
                        <XCircle className="w-6 h-6 text-rose-500" />
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-slate-500">
                  No detailed answer breakdown available for this test.
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-slate-200/80 bg-white py-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} RedKalam. All rights reserved.
      </footer>
    </div>
  );
}