import { Card, CardContent } from "../../components/ui/card.jsx";
import { Button } from "../../components/ui/button.jsx";
import { motion } from "framer-motion";
import { navigate } from "../../Router.jsx";
import { 
  Users, 
  FileText, 
  BookOpen, 
  Headphones, 
  ShieldCheck, 
  // ANALYTICS OFF
  // BarChart3, 
  // ACTIVITY LOGS OFF
  // History, 
  PlusCircle,
  // ACTIVITY LOGS OFF
  // ArrowRight,
  Crown,
  LogOut,
  Sparkles,
  Activity,
  ChevronRight
} from "lucide-react";
import { useAdminAuth } from "../../hooks/auth.hook.jsx";
import DashboardSkeleton from "../../components/ui/dashboard.skeleton.jsx";
import { useState, useEffect } from "react";
import { serverHost } from "../../config/serverhost.jsx";
import Swal from "sweetalert2";
import { jwtDecode } from "jwt-decode";
import { adminCan } from "../../config/adminroles.js";

export default function SuperAdminDashboardPage() {
    const isAdminAuth = useAdminAuth();
    const [essayCount, setEssayCount] = useState(0);
    const [userCount, setUserCount] = useState(0);
    const [readingTestCount, setReadingTestCount] = useState(0);
    const [listeningTestCount, setListeningTestCount] = useState(0);
    const [loadingData, setLoadingData] = useState(true);
    // ACTIVITY LOGS OFF
    // const [activityLogs, setActivityLogs] = useState([]);

    // Redirect unauthenticated users safely inside an effect
    useEffect(() => {
        if (isAdminAuth === false) {
            navigate("/login");
        }
    }, [isAdminAuth]);

    // Fetch Dashboard Data
    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                setLoadingData(true);
                const adminToken = localStorage.getItem("adminToken");
                const res = await fetch(`${serverHost}/api/admin/dashboard`, {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${adminToken}`
                    }
                });

                const data = await res.json();
                if (!res.ok) {
                    console.error("Error fetching dashboard data:", data);
                    return;
                }

                if (data?.data) {
                    setEssayCount(data.data.essayCount ?? 0);
                    setUserCount(data.data.userCount ?? 0);
                    setReadingTestCount(data.data.readingTestCount ?? 0);
                    setListeningTestCount(data.data.listeningTestCount ?? 0);
                }
            } catch (err) {
                console.error("Error on fetchDashboardData()", err);
            } finally {
                setLoadingData(false);
            }
        };

        if (isAdminAuth === true) {
            fetchDashboardData();
        }
    }, [isAdminAuth]);

    // ACTIVITY LOGS OFF
    // const formatActionText = (actionStr) => {
    //     if (!actionStr) return "System Action";
    //     return actionStr
    //         .replace(/_/g, " ")
    //         .replace(/\b\w/g, (char) => char.toUpperCase());
    // };

    // ACTIVITY LOGS OFF
    // const fetchActivityLogs = async () => {
    //     try{
    //         const adminToken = localStorage.getItem("adminToken");
    //         const PAGE_ACTIVITY_LOGS = 1;
    //         const LIMIT_ACTIVITY_LOGS = 4;
    //         const res = await fetch(`${serverHost}/api/admin/logs?page=${PAGE_ACTIVITY_LOGS}&limit=${LIMIT_ACTIVITY_LOGS}`, {
    //             method: "GET",
    //             headers: {
    //                 "Content-Type": "application/json",
    //                 "Authorization": `Bearer ${adminToken}`
    //             }
    //         });
    //
    //         const data = await res.json();
    //         if(res.ok && data?.data?.activityLogs){
    //             setActivityLogs(data?.data?.activityLogs);
    //         }
    //         console.log("Activity logs data:", data);
    //     }catch(err){
    //         console.error("Error on fetchActivityLogs:", err);
    //     }
    // }

    // ACTIVITY LOGS OFF
    // useEffect(() => {
    //     if (adminCan("people:manage")) fetchActivityLogs();
    // }, []);

    // Logout Handler
    const handleLogout = async () => {
        const result = await Swal.fire({
            title: "Log out of SuperAdmin?",
            text: "You will need to sign in again to access administrative controls.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Yes, Log Out",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#64748b",
            customClass: {
                popup: 'rounded-2xl',
                confirmButton: 'rounded-xl px-4 py-2 font-semibold text-xs',
                cancelButton: 'rounded-xl px-4 py-2 font-semibold text-xs'
            }
        });

        if (result.isConfirmed) {
            navigate("/admin/logout");   
        }
    };

    if (isAdminAuth === null) return <DashboardSkeleton />;
    if (isAdminAuth === false) return null;

    const stats = [
        {
            title: "Total Users",
            value: userCount,
            icon: Users,
            badge: "Active Community",
            gradient: "from-blue-500/10 via-indigo-500/5 to-transparent",
            iconBg: "bg-blue-50 text-blue-600 border-blue-200/60"
        },
        {
            title: "Submitted Essays",
            value: essayCount,
            icon: FileText,
            badge: "Evaluations",
            gradient: "from-amber-500/10 via-orange-500/5 to-transparent",
            iconBg: "bg-amber-50 text-amber-600 border-amber-200/60"
        },
        {
            title: "Reading Modules",
            value: readingTestCount,
            icon: BookOpen,
            badge: "Tests Ready",
            gradient: "from-emerald-500/10 via-teal-500/5 to-transparent",
            iconBg: "bg-emerald-50 text-emerald-600 border-emerald-200/60"
        },
        {
            title: "Listening Modules",
            value: listeningTestCount,
            icon: Headphones,
            badge: "Audio Practice",
            gradient: "from-indigo-500/10 via-purple-500/5 to-transparent",
            iconBg: "bg-indigo-50 text-indigo-600 border-indigo-200/60"
        }
    ];

    const managementCards = [
        {
            title: "Reading Tests",
            description: "Build, configure, edit, and publish IELTS Reading passages and question sets.",
            path: "/admin/reading",
            icon: BookOpen,
            badge: "Core Feature",
            accentColor: "group-hover:border-emerald-500/40"
        },
        {
            title: "Listening Tests",
            description: "Upload audio files, manage transcripts, and construct listening section modules.",
            path: "/admin/listening",
            icon: Headphones,
            badge: "Audio Lab",
            accentColor: "group-hover:border-indigo-500/40"
        },
        {
            title: "User Accounts",
            description: "Monitor registered students, inspect submitted essays, and check user progression.",
            path: "/admin/users",
            permission: "people:manage",
            icon: Users,
            badge: "Community",
            accentColor: "group-hover:border-blue-500/40"
        },
        {
            title: "Admin Access",
            description: "Assign roles, invite new staff members, and configure administrative privileges.",
            path: "/admin/admins",
            permission: "people:manage",
            icon: ShieldCheck,
            badge: "Security",
            accentColor: "group-hover:border-purple-500/40"
        },
        // ANALYTICS OFF
        // {
        //     title: "Platform Analytics",
        //     description: "In-depth insights on user engagement, test completion rates, and system performance.",
        //     path: "/admin/analytics",
        //     permission: "people:manage",
        //     icon: BarChart3,
        //     badge: "Insights",
        //     accentColor: "group-hover:border-sky-500/40"
        // },
        // ACTIVITY LOGS OFF
        // {
        //     title: "Activity Logs",
        //     description: "Review audit trails, admin modifications, test updates, and real-time operations.",
        //     path: "/admin/logs",
        //     permission: "people:manage",
        //     icon: History,
        //     badge: "Audit Trail",
        //     accentColor: "group-hover:border-slate-400/40"
        // },
    ];

    let adminRole = "";

    try{
        const adminToken = localStorage.getItem("adminToken") ?? "unknown";
        const decoded = jwtDecode(adminToken);
        if(decoded.role === "super_admin") adminRole = "SUPER ADMIN"
        else if(decoded.role === "admin") adminRole = "ADMIN"
        else if(decoded.role === "content_manager") adminRole = "CONTENT MANAGER"
        else if(decoded.role === "reviewer") adminRole = "REVIEWER"
    }catch(err){
        console.error("Error on decoding admin token", err);
    }

    // ACTIVITY LOGS OFF
    // const formatDateTime = (date) => {
    //     return new Intl.DateTimeFormat('en-US', {
    //         year: 'numeric',
    //         month: 'short',
    //         day: 'numeric',
    //         hour: 'numeric',
    //         minute: '2-digit',
    //         hour12: true,
    //     }).format(new Date(date));
    // };

    return (
        <div className="min-h-screen bg-slate-50/60 text-slate-900 pb-20 antialiased selection:bg-amber-100 selection:text-amber-900">
            {/* Top Banner / Header */}
            <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-30">
                <div className="px-6 py-5 max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase bg-amber-50 text-amber-700 border border-amber-200/80">
                                <Crown className="w-3 h-3 text-amber-500" /> {adminRole}
                            </span>
                            <span className="text-xs text-slate-400 font-medium">• RedKalam Control Center</span>
                        </div>
                        <motion.h1
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 flex items-center gap-2"
                        >
                            Platform Overview
                        </motion.h1>
                    </div>

                    <div className="flex items-center gap-3">
                        <Button 
                            variant="outline"
                            onClick={handleLogout}
                            className="inline-flex items-center gap-2 rounded-xl text-xs font-semibold px-4 py-2 bg-white border-slate-200/90 text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-all shadow-sm"
                        >
                            <LogOut className="w-3.5 h-3.5 shrink-0" />
                            Log Out
                        </Button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 pt-8 space-y-10">
                
                {/* Real-time Stats Grid */}
                <section className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                            <Activity className="w-3.5 h-3.5 text-slate-400" /> Real-Time Metrics
                        </h2>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        {stats.map((item, i) => {
                            const Icon = item.icon;
                            return (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                >
                                    <Card className="relative overflow-hidden border border-slate-200/80 bg-white shadow-sm hover:shadow-md transition-all rounded-2xl group">
                                        {/* Subtle background glow gradient */}
                                        <div className={`absolute inset-0 bg-gradient-to-br ${item.gradient} opacity-50 group-hover:opacity-100 transition-opacity`} />

                                        <CardContent className="p-5 relative z-10 space-y-4">
                                            <div className="flex items-center justify-between">
                                                <div className={`p-2.5 rounded-xl border ${item.iconBg} shadow-sm shrink-0`}>
                                                    <Icon className="w-5 h-5" />
                                                </div>
                                                <span className="text-[11px] font-semibold text-slate-500 bg-slate-100/80 px-2.5 py-0.5 rounded-full border border-slate-200/50">
                                                    {item.badge}
                                                </span>
                                            </div>

                                            <div>
                                                <p className="text-xs font-medium text-slate-500">
                                                    {item.title}
                                                </p>
                                                <h3 className="text-3xl font-extrabold text-slate-900 mt-1 tracking-tight">
                                                    {loadingData ? (
                                                        <span className="inline-block w-12 h-7 bg-slate-200/60 animate-pulse rounded-md" />
                                                    ) : (
                                                        item.value.toLocaleString()
                                                    )}
                                                </h3>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </motion.div>
                            );
                        })}
                    </div>
                </section>

                {/* Quick Actions Callout */}
                {adminCan("tests:edit") && (
                <section className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden">
                    {/* Background Glow */}
                    <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
                    <div className="absolute bottom-0 left-1/3 -mb-8 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

                    <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                        <div className="space-y-2 max-w-xl">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-400/10 text-amber-300 border border-amber-400/20">
                                <Sparkles className="w-3.5 h-3.5" /> Content Creation
                            </div>
                            <h2 className="text-2xl md:text-3xl font-black tracking-tight text-white">
                                Ready to publish a test?
                            </h2>
                            <p className="text-slate-300 text-sm leading-relaxed">
                                Directly build new Reading or Listening assessments with intuitive step-by-step passage and audio editors.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 shrink-0">
                            <Button 
                                onClick={() => navigate("/admin/reading/create/test")}
                                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/20 border border-emerald-400/30 transition-all"
                            >
                                <PlusCircle className="w-4 h-4 shrink-0" />
                                Create Reading Test
                            </Button>
                            <Button 
                                onClick={() => navigate("/admin/listening/create/test")}
                                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold bg-indigo-500 hover:bg-indigo-600 text-white shadow-lg shadow-indigo-500/20 border border-indigo-400/30 transition-all"
                            >
                                <PlusCircle className="w-4 h-4 shrink-0" />
                                Create Listening Test
                            </Button>
                        </div>
                    </div>
                </section>
                )}

                {/* Management Hub Grid */}
                <section className="space-y-4">
                    <div>
                        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                            Platform Management Hub
                        </h2>
                        <p className="text-slate-500 text-xs mt-0.5">
                            Manage users, admin privileges, test contents, and monitor metrics.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {managementCards.filter((card) => !card.permission || adminCan(card.permission)).map((card, i) => {
                            const CardIcon = card.icon;
                            return (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                >
                                    <Card 
                                        onClick={() => {
                                            console.log(card.path);
                                            navigate(card.path);
                                        }}
                                        className={`group cursor-pointer border border-slate-200/80 bg-white shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all rounded-2xl overflow-hidden ${card.accentColor}`}
                                    >
                                        <CardContent className="p-6 flex flex-col justify-between h-full min-h-[200px]">
                                            <div className="space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <div className="p-2.5 bg-slate-100/80 text-slate-700 rounded-xl group-hover:bg-slate-900 group-hover:text-white transition-colors">
                                                        <CardIcon className="w-5 h-5" />
                                                    </div>
                                                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                                                        {card.badge}
                                                    </span>
                                                </div>

                                                <div>
                                                    <h3 className="font-bold text-lg text-slate-900 group-hover:text-emerald-600 transition-colors flex items-center justify-between">
                                                        {card.title}
                                                    </h3>
                                                    <p className="text-slate-500 text-xs leading-relaxed mt-2">
                                                        {card.description}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-700 group-hover:text-emerald-600 transition-colors">
                                                <span>Manage Section</span>
                                                <ChevronRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                                            </div>
                                        </CardContent>
                                    </Card>
                                </motion.div>
                            );
                        })}
                    </div>
                </section>

                {/* Audit & Logs Preview */}
                {/* ACTIVITY LOGS OFF
                {adminCan("people:manage") && (
                <section className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Live Audit Trail
                            </h2>
                            <p className="text-slate-500 text-xs mt-0.5">
                                Automatic system logs and administrative updates.
                            </p>
                        </div>
                        <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => navigate("/admin/logs")}
                            className="text-xs font-bold text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl"
                        >
                            View All Logs <ArrowRight className="w-3.5 h-3.5 ml-1" />
                        </Button>
                    </div>

                    <Card className="border border-slate-200/80 bg-white shadow-sm rounded-2xl overflow-hidden">
                        <CardContent className="p-0 divide-y divide-slate-100">
                            {activityLogs.map(activityLog => (
                                <div
                                    key={activityLog._id}
                                    className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors"
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-50 shrink-0" />

                                        <div className="text-xs font-medium text-slate-700">
                                            {formatActionText(activityLog.action)}
                                        </div>
                                    </div>

                                    <span className="text-[11px] font-medium text-slate-400">
                                        {formatDateTime(activityLog.createdAt)}
                                    </span>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </section>
                )}
                */}
            </main>
        </div>
    );
}