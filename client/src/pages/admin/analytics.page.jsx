import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card.jsx";
import { Button } from "../../components/ui/button.jsx";
import { motion, AnimatePresence } from "framer-motion";
import { navigate } from "../../Router.jsx";
import { 
  BarChart3, 
  Users, 
  CheckCircle2, 
  Activity, 
  TrendingUp, 
  ArrowLeft, 
  Clock, 
  Server, 
  Zap, 
  Award,
  Calendar,
  RefreshCw,
  BookOpen,
  Headphones,
  PenTool,
  MessageSquare,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { useAdminAuth } from "../../hooks/auth.hook.jsx";
import DashboardSkeleton from "../../components/ui/dashboard.skeleton.jsx";
import { useState, useEffect } from "react";
import { serverHost } from "../../config/serverhost.jsx";

export default function ManagePlatformAnalyticsPage() {
    const isAdminAuth = useAdminAuth();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [timeRange, setTimeRange] = useState("7d");
    const [analytics, setAnalytics] = useState(null);

    const fetchAnalytics = async (isManualRefresh = false) => {
        try {
            let refreshingValue = "false";
            if (isManualRefresh){
                refreshingValue = 'true';
                setRefreshing(true);
            } 
            else setLoading(true);

            const adminToken = localStorage.getItem("adminToken");
            const res = await fetch(`${serverHost}/api/admin/analytics?range=${timeRange}&refreshing=${refreshingValue}`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                }
            });

            const data = await res.json();
            console.log(data);
            if (res.ok && data.data) {
                const getAnalyticsData = () => ({
                    userEngagement: {
                        activeUsers: data?.data?.current?.activeUsers,
                        growthRate: `${data?.data?.engagementGrowth} %`,
                        avgSessionDuration: data?.data?.averageSessionDuration,
                        dailyActive: data?.data?.current?.averageDailyActiveUsers
                    },
                    testCompletion: {
                        completionRate: `${data?.data?.completionRate} %`,
                        totalCompleted: `${data?.data?.totalCompleted}`,
                        avgScoreOverall: `${data?.data?.overallAverageResult} Band` ?? "6.5 Band",
                        avgScoreReading: `${data?.data?.readingAverageBandScore} Band` ?? "6.5 Band",
                        avgScoreListening: `${data?.data?.listeningAverageBandScore} Band` ?? "7.0 Band",
                        avgScoreWriting: `${data?.data?.writingAverageBandScore} Band` ?? "6.0 Band",
                        avgScoreSpeaking: `${data?.data?.averageScore?.speaking ?? 0} Band` ?? "6.5 Band",
                        dropOffRate: `${100 - data?.data?.completionRate} %`
                    },
                    systemPerformance: {
                        serverUptime: `${data?.data?.server?.uptime}`,
                        avgResponseTime: `${data?.data?.server?.responseTime?.average} ms`,
                        errorRate: `${data?.data?.server?.requests?.errorRate}%`,
                        activeConnections: `${data?.data?.server?.activeConnections}`
                    }
                });

                setAnalytics(getAnalyticsData());
            } else {
                setAnalytics(getFallbackData());
            }
        } catch (err) {
            console.error("Error fetching platform analytics", err);
            setAnalytics(getFallbackData());
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        if (isAdminAuth === true) {
            fetchAnalytics();
        }
    }, [isAdminAuth, timeRange]);

    const getFallbackData = () => ({
        userEngagement: {
            activeUsers: "1,248",
            growthRate: "+14.2%",
            avgSessionDuration: "24m 12s",
            dailyActive: "412"
        },
        testCompletion: {
            completionRate: "88.5%",
            totalCompleted: "3,890",
            avgScoreOverall: "6.5 Band",
            avgScoreReading: "6.5 Band",
            avgScoreListening: "7.0 Band",
            avgScoreWriting: "6.0 Band",
            avgScoreSpeaking: "6.5 Band",
            dropOffRate: "11.5%"
        },
        systemPerformance: {
            serverUptime: "99.98%",
            avgResponseTime: "142ms",
            errorRate: "0.04%",
            activeConnections: "84"
        }
    });

    if (isAdminAuth === null || (loading && !analytics)) return <DashboardSkeleton />;
    
    if (!isAdminAuth) {
        navigate("/login");
        return null;
    }

    const currentData = analytics || getFallbackData();

    // Prepare modules for the carousel score card
    const scoreSlides = [
        { title: "Avg Overall Band", value: currentData.testCompletion.avgScoreOverall, icon: Award, description: "Combined band score average" },
        { title: "Avg Listening Band", value: currentData.testCompletion.avgScoreListening, icon: Headphones, description: "Listening module average" },
        { title: "Avg Reading Band", value: currentData.testCompletion.avgScoreReading, icon: BookOpen, description: "Reading module average" },
        { title: "Avg Writing Band", value: currentData.testCompletion.avgScoreWriting, icon: PenTool, description: "Writing module average" },
        { title: "Avg Speaking Band", value: currentData.testCompletion.avgScoreSpeaking, icon: MessageSquare, description: "Speaking module average" }
    ];

    return (
        <div className="min-h-screen bg-slate-50/60 text-slate-900 pb-20 font-sans">
            {/* Header Area */}
            <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-20">
                <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <motion.div 
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-3"
                    >
                        <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl ring-1 ring-blue-500/10">
                            <BarChart3 className="w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                                Platform Analytics
                            </h1>
                            <p className="text-sm text-slate-500 mt-0.5">
                                Monitor engagement metrics, completion rates, and system health
                            </p>
                        </div>
                    </motion.div>
                    
                    {/* Action buttons row in header */}
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex items-center gap-3"
                    >
                        <Button 
                            variant="outline"
                            onClick={() => navigate("/admin")}
                            className="inline-flex items-center gap-2 border-slate-200 text-slate-700 hover:bg-slate-100 transition-all rounded-xl px-4 py-2.5 font-medium text-sm"
                        >
                            <ArrowLeft className="w-4 h-4 shrink-0" />
                            <span>Dashboard</span>
                        </Button>

                        <Button 
                            onClick={() => fetchAnalytics(true)}
                            disabled={refreshing}
                            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white shadow-sm hover:shadow-blue-500/20 hover:shadow-md transition-all rounded-xl px-4 py-2.5 font-medium text-sm"
                        >
                            <RefreshCw className={`w-4 h-4 shrink-0 ${refreshing ? "animate-spin" : ""}`} /> 
                            <span>Refresh Data</span>
                        </Button>
                    </motion.div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 pt-8 space-y-8">
                {/* Time Range Filter Bar */}
                <section className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 px-2">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        <span>Filter Period:</span>
                    </div>
                    <div className="flex items-center gap-2 bg-slate-100/80 p-1 rounded-xl w-full sm:w-auto">
                        {[
                            { label: "24 Hours", value: "24h" },
                            { label: "7 Days", value: "7d" },
                            { label: "30 Days", value: "30d" },
                            { label: "All Time", value: "all" }
                        ].map((range) => (
                            <button
                                key={range.value}
                                onClick={() => setTimeRange(range.value)}
                                className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                                    timeRange === range.value
                                        ? "bg-white text-blue-600 shadow-xs font-semibold"
                                        : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                {range.label}
                            </button>
                        ))}
                    </div>
                </section>

                {/* Section 1: User Engagement */}
                <section className="space-y-4">
                    <div className="flex items-center gap-2">
                        <Users className="w-5 h-5 text-blue-600" />
                        <h2 className="text-lg font-bold text-slate-800 tracking-tight">User Engagement</h2>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <StatCard 
                            title="Active Users" 
                            value={currentData.userEngagement.activeUsers} 
                            badge={currentData.userEngagement.growthRate}
                            isPositive={true}
                            icon={Users}
                            description="Total active users in period"
                        />
                        <StatCard 
                            title="Daily Active" 
                            value={currentData.userEngagement.dailyActive} 
                            icon={Activity}
                            description="Average daily unique visits"
                        />
                        <StatCard 
                            title="Avg Session Duration" 
                            value={currentData.userEngagement.avgSessionDuration} 
                            icon={Clock}
                            description="Time spent per session"
                        />
                        <StatCard 
                            title="Engagement Growth" 
                            value={currentData.userEngagement.growthRate} 
                            icon={TrendingUp}
                            description="Compared to previous period"
                        />
                    </div>
                </section>

                {/* Section 2: Test Completion Rates */}
                <section className="space-y-4">
                    <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        <h2 className="text-lg font-bold text-slate-800 tracking-tight">Test Completion Rates</h2>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <StatCard 
                            title="Completion Rate" 
                            value={currentData.testCompletion.completionRate} 
                            badge="High"
                            isPositive={true}
                            icon={CheckCircle2}
                            description="Tests finished vs started"
                        />
                        <StatCard 
                            title="Total Completed" 
                            value={currentData.totalCompleted || currentData.testCompletion.totalCompleted} 
                            icon={Award}
                            description="Total submissions"
                        />
                        {/* Interactive Carousel Card for Module Scores */}
                        <ScoreCarouselCard slides={scoreSlides} />
                        <StatCard 
                            title="Drop-off Rate" 
                            value={currentData.testCompletion.dropOffRate} 
                            badge="Low"
                            isPositive={false}
                            icon={Activity}
                            description="Abandoned tests midway"
                        />
                    </div>
                </section>

                {/* Section 3: System Performance */}
                <section className="space-y-4">
                    <div className="flex items-center gap-2">
                        <Server className="w-5 h-5 text-violet-600" />
                        <h2 className="text-lg font-bold text-slate-800 tracking-tight">System Performance</h2>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <StatCard 
                            title="Server Uptime" 
                            value={currentData.systemPerformance.serverUptime} 
                            badge="Optimal"
                            isPositive={true}
                            icon={Server}
                            description="Operational status"
                        />
                        <StatCard 
                            title="Response Time" 
                            value={currentData.systemPerformance.avgResponseTime} 
                            icon={Zap}
                            description="API response latency"
                        />
                        <StatCard 
                            title="Error Rate" 
                            value={currentData.systemPerformance.errorRate} 
                            icon={Activity}
                            description="Failed requests percentage"
                        />
                        <StatCard 
                            title="Active Connections" 
                            value={currentData.systemPerformance.activeConnections} 
                            icon={Users}
                            description="Concurrent socket sessions"
                        />
                    </div>
                </section>
            </main>
        </div>
    );
}

function StatCard({ title, value, badge, isPositive, icon: Icon, description }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
        >
            <Card className="border-slate-200/80 hover:border-slate-300 shadow-xs hover:shadow-md transition-all duration-200 rounded-2xl overflow-hidden bg-white">
                <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        {title}
                    </CardTitle>
                    {Icon && <Icon className="w-4 h-4 text-slate-400" />}
                </CardHeader>
                <CardContent className="p-4 pt-0">
                    <div className="flex items-baseline justify-between gap-2 mt-1">
                        <div className="text-2xl font-bold text-slate-900 tracking-tight">
                            {value}
                        </div>
                        {badge && (
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                                isPositive 
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60" 
                                    : "bg-amber-50 text-amber-700 border border-amber-200/60"
                            }`}>
                                {badge}
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-slate-400 mt-1 font-medium">
                        {description}
                    </p>
                </CardContent>
            </Card>
        </motion.div>
    );
}

function ScoreCarouselCard({ slides }) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [direction, setDirection] = useState(1); // 1 = right, -1 = left

    // Auto-advance every 4 seconds
    useEffect(() => {
        const timer = setInterval(() => {
            handleNext();
        }, 4000);
        return () => clearInterval(timer);
    }, [currentIndex]);

    const handleNext = () => {
        setDirection(1);
        setCurrentIndex((prev) => (prev + 1) % slides.length);
    };

    const handlePrev = () => {
        setDirection(-1);
        setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
    };

    const currentSlide = slides[currentIndex];
    const Icon = currentSlide.icon;

    const variants = {
        enter: (dir) => ({
            x: dir > 0 ? 50 : -50,
            opacity: 0
        }),
        center: {
            x: 0,
            opacity: 1
        },
        exit: (dir) => ({
            x: dir > 0 ? -50 : 50,
            opacity: 0
        })
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
        >
            <Card className="border-slate-200/80 hover:border-slate-300 shadow-xs hover:shadow-md transition-all duration-200 rounded-2xl overflow-hidden bg-white relative group">
                <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        {currentSlide.title}
                    </CardTitle>
                    <div className="flex items-center gap-1 text-slate-400">
                        {Icon && <Icon className="w-4 h-4 text-blue-500" />}
                    </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                    <div className="relative h-14 overflow-hidden">
                        <AnimatePresence initial={false} custom={direction} mode="wait">
                            <motion.div
                                key={currentIndex}
                                custom={direction}
                                variants={variants}
                                initial="enter"
                                animate="center"
                                exit="exit"
                                transition={{ duration: 0.25, ease: "easeInOut" }}
                                className="absolute inset-0 flex flex-col justify-between"
                            >
                                <div className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
                                    {currentSlide.value}
                                </div>
                                <p className="text-xs text-slate-400 font-medium">
                                    {currentSlide.description}
                                </p>
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    {/* Bottom controls: dots and manual navigation buttons */}
                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100">
                        <div className="flex items-center gap-1">
                            {slides.map((_, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => {
                                        setDirection(idx > currentIndex ? 1 : -1);
                                        setCurrentIndex(idx);
                                    }}
                                    className={`h-1.5 rounded-full transition-all duration-300 ${
                                        idx === currentIndex ? "w-4 bg-blue-600" : "w-1.5 bg-slate-200 hover:bg-slate-300"
                                    }`}
                                    aria-label={`Go to slide ${idx + 1}`}
                                />
                            ))}
                        </div>

                        <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                            <button
                                onClick={handlePrev}
                                className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-all"
                            >
                                <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                                onClick={handleNext}
                                className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-all"
                            >
                                <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}