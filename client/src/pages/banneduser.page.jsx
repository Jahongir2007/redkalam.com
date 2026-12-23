import { Button } from "../components/ui/button.jsx";
import { Card, CardContent } from "../components/ui/card.jsx";
import UserNavbar from "../components/Navbar/usernavbar.jsx";
import { motion } from "framer-motion";
import { 
  FileText, 
  BookOpen, 
  Trophy, 
  ChevronRight, 
  Award, 
  BarChart3, 
  Calendar,
  Headphones,
  Ban,
  AlertTriangle
} from "lucide-react";
import { useAuth } from "../hooks/auth.hook.jsx";
import DashboardSkeleton from "../components/ui/dashboard.skeleton.jsx";
import { navigate } from "../Router.jsx";
import { useEffect } from "react";
import { serverHost } from "../config/serverhost.jsx";
import { useAuthStore } from "../stores/auth.store.js";

export default function BannedUserDashboard({ reason = "Violation of terms of service." }) {
  const essays = [];
  const averageScore = "0.0";
  const bestScore = "0.0";

   const isAuth = useAuth();
  const setBanned = useAuthStore((state) => state.setBanned);

  // The server decides bans. A token from before an unban still says isBanned, so ask once:
  // a refreshed token means the ban was lifted (it carries no isBanned claim), and a 403
  // "Your account is banned" keeps the user here.
  useEffect(() => {
    const token = localStorage.getItem("userToken");
    if (!token) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${serverHost}/api/auth/token/refresh`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (!cancelled && res.ok && data?.data?.success && data?.data?.userToken) {
          localStorage.setItem("userToken", data.data.userToken);
          setBanned(false);
          navigate("/user");
        }
      } catch {
        // Offline or server error: stay on this page
      }
    })();
    return () => { cancelled = true; };
  }, [setBanned]);
  
  if (isAuth === null) return <DashboardSkeleton />;
  
  if (!isAuth) {
    navigate("/login");
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-900 antialiased select-none">
      <UserNavbar activePage={"home"} />

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        
        {/* Account Suspended Banner */}
        <section className="bg-gradient-to-r from-rose-950 via-rose-900 to-slate-900 rounded-3xl p-8 text-white shadow-xl shadow-rose-950/20 border border-rose-800/40">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="max-w-2xl space-y-3"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30">
              <Ban className="w-3.5 h-3.5" /> Account Suspended
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Access Restricted
            </h1>
            <p className="text-rose-200/90 text-sm sm:text-base leading-relaxed">
              Your account has been suspended. You can view your dashboard overview, but all submitting, testing, and interactive features are currently disabled.
            </p>
            {reason && (
              <div className="mt-4 p-3.5 rounded-xl bg-rose-900/40 border border-rose-700/40 text-xs sm:text-sm text-rose-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span><strong className="font-semibold text-white">Reason:</strong> {reason}</span>
              </div>
            )}
          </motion.div>
        </section>

        {/* Disabled Stats Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-5 opacity-60">
          <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-slate-100 text-slate-500 rounded-xl">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Total Essays
                </p>
                <h2 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {essays.length}
                </h2>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-slate-100 text-slate-500 rounded-xl">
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

          <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-slate-100 text-slate-500 rounded-xl">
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

        {/* Disabled Action Bar */}
        <section className="flex flex-wrap items-center gap-3">
          <Button
            disabled
            className="rounded-xl px-5 py-2.5 font-medium flex items-center gap-2 cursor-not-allowed opacity-50 bg-slate-200 text-slate-500 border border-slate-300 shadow-none"
          >
            <FileText className="w-4 h-4" />
            Recent Essays
          </Button>

          <Button
            disabled
            variant="outline"
            className="rounded-xl px-5 py-2.5 font-medium border-slate-200 text-slate-400 bg-slate-100 cursor-not-allowed opacity-50 shadow-none flex items-center gap-2"
          >
            <BookOpen className="w-4 h-4 text-slate-400" />
            Reading Tests
          </Button>

          <Button
            disabled
            variant="outline"
            className="rounded-xl px-5 py-2.5 font-medium border-slate-200 text-slate-400 bg-slate-100 cursor-not-allowed opacity-50 shadow-none flex items-center gap-2"
          >
            <Headphones className="w-4 h-4 text-slate-400" />
            Listening Test
          </Button>

          <Button
            disabled
            variant="outline"
            className="rounded-xl px-5 py-2.5 font-medium border-slate-200 text-slate-400 bg-slate-100 cursor-not-allowed opacity-50 shadow-none flex items-center gap-2"
          >
            <Trophy className="w-4 h-4 text-slate-400" />
            Leaderboard
          </Button>
        </section>

        {/* Essays Section / Banned Notice Card */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Recent Essays
            </h2>
            <span className="text-xs font-medium text-slate-400">
              Feature disabled
            </span>
          </div>

          <Card className="rounded-2xl border border-dashed border-rose-300/80 bg-rose-50/30">
            <CardContent className="p-12 text-center flex flex-col items-center justify-center space-y-3">
              <div className="p-4 bg-rose-100 text-rose-500 rounded-full">
                <Ban className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-semibold text-slate-800">
                Account Actions Disabled
              </h3>
              <p className="text-sm text-slate-500 max-w-sm">
                You cannot submit new essays, practice reading/listening tests, or view leaderboards while your account is suspended.
              </p>
            </CardContent>
          </Card>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-slate-200/80 bg-white py-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} RedKalam. All rights reserved.
      </footer>
    </div>
  );
}