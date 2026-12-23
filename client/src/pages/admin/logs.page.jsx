import { Card, CardContent } from "../../components/ui/card.jsx";
import { Button } from "../../components/ui/button.jsx";
import { motion, AnimatePresence } from "framer-motion";
import { navigate } from "../../Router.jsx";
import { 
  FileText, 
  Search, 
  Eye, 
  Trash2,
  Loader2,
  ListFilter,
  ArrowLeft,
  Activity,
  RefreshCw,
  UserCheck,
  Layers,
  Clock
} from "lucide-react";
import { useAdminAuth } from "../../hooks/auth.hook.jsx";
import DashboardSkeleton from "../../components/ui/dashboard.skeleton.jsx";
import { useState, useEffect, useRef } from "react";
import { serverHost } from "../../config/serverhost.jsx";
import Swal from "sweetalert2";

// SweetAlert2 renders title and html as HTML: escape every value interpolated into them.
const escapeHtml = (value) => String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export default function ManageActivityLogs() {
    const isAdminAuth = useAdminAuth();
    const [logs, setLogs] = useState([]);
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
    const [refreshActivityLogs, setRefreshActivityLogs] = useState(false);

    const hasInitialFetched = useRef(false);

    // Format raw action identifiers into human-readable sentences
    const formatActionText = (actionStr) => {
        if (!actionStr) return "System Action";
        return actionStr
            .replace(/_/g, " ")
            .replace(/\b\w/g, (char) => char.toUpperCase());
    };

    const fetchLogs = async (pageNum = 1, append = false, refresh = false) => {
        try {
             console.log("fetchLogs called:", {
                pageNum,
                append,
                refresh
            });
            if (!append) setLoading(true);

            const adminToken = localStorage.getItem("adminToken");

            const activityLogsUrl =
                `${serverHost}/api/admin/logs?page=${pageNum}&limit=${LIMIT}` +
                (refresh ? "&refreshing=true" : "")  +
                `&_=${Date.now()}`;

            const res = await fetch(activityLogsUrl, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                }
            });

            const data = await res.json();

            if (res.ok && data.data?.activityLogs) {
                const incomingLogs = data.data.activityLogs;

                cachePageRef.current = pageNum;

                if (append) {
                    setLogs(prev => {
                        const combined = [...prev, ...incomingLogs];

                        return Array.from(
                            new Map(
                                combined.map(item => [
                                    item._id || item.id,
                                    item
                                ])
                            ).values()
                        );
                    });
                } else {
                    setLogs(incomingLogs);
                }

                setHasMore(incomingLogs.length === LIMIT);
            } else {
                if (!append) setLogs([]);
            }
        } catch (err) {
            console.error("Error on fetchLogs()", err);

            if (!append) setLogs([]);
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };

    const fetchMoreSearchResult = async (searchQueryForFetching = searchQuery, pageNum = 1, append = false) => {
        try {
            if (!append) setLoadingMoreSearchResult(true);
            const adminToken = localStorage.getItem("adminToken");
            const res = await fetch(`${serverHost}/api/admin/logs/search?q=${encodeURIComponent(searchQueryForFetching)}&page=${pageNum}&limit=${LIMIT}`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                }
            });

            const data = await res.json();
            console.log("Search result", data);
            if (data.message === "Log entry not found" || !data.data?.success) {
                if (!append) setLogs([]);
                setHasMore(false);
                setHasMoreSearchResult(false);
            } else if (data.data?.success) {
                const incomingResults = data.data.searchResult || [];
                if (append) {
                    setLogs(prev => {
                        const combined = [...prev, ...incomingResults];
                        return Array.from(
                            new Map(combined.map(item => [item._id || item.id, item])).values()
                        );
                    });
                } else {
                    setLogs(incomingResults);
                }
                setHasMore(false); 
                setHasMoreSearchResult(incomingResults.length === LIMIT);
            }
        } catch (err) {
            console.error("Error occurred while fetching log search results", err);
        } finally {
            setLoadingMoreSearchResult(false);
        }
    };

    useEffect(() => {
        if (isAdminAuth !== true) return;

        if (!hasInitialFetched.current) {
            hasInitialFetched.current = true;
            fetchLogs(1, false, false);
            return;
        }

        const timer = setTimeout(async () => {
            if (!searchQuery.trim()) {
                setPage(1);
                setSearchResultPage(1);
                setHasMoreSearchResult(false);
                fetchLogs(1, false);
                return;
            }

            setSearchResultPage(1); 
            await fetchMoreSearchResult(searchQuery, 1, false);
        }, 400);

        return () => clearTimeout(timer);
    }, [isAdminAuth, searchQuery]);

    const handleLoadMoreLogs = async () => {
        if (loadingMore || !hasMore) return;
        setLoadingMore(true);
        const nextPage = page + 1;
        setPage(nextPage);
        await fetchLogs(nextPage, true);
    };

    const handleLoadMoreSearchResult = async () => {
        if (loadingMoreSearchResult || !hasMoreSearchResult) return;
        setLoadingMoreSearchResult(true);
        const nextSearchResultPage = searchResultPage + 1;
        setSearchResultPage(nextSearchResultPage);
        await fetchMoreSearchResult(searchQuery, nextSearchResultPage, true);
    };

    const handleViewDetails = (log) => {
        const formattedAction = formatActionText(log.action);
        const createdAtDate = log.createdAt ? new Date(log.createdAt).toLocaleString() : "N/A";
        const updatedAtDate = log.updatedAt ? new Date(log.updatedAt).toLocaleString() : "N/A";

        Swal.fire({
            title: `<div class="text-lg font-bold text-slate-800 flex items-center justify-center gap-2">
                      <span class="p-2 bg-blue-50 text-blue-600 rounded-lg"><i class="lucide-activity"></i></span> Activity Details
                    </div>`,
            html: `
                <div class="text-left space-y-3 pt-2 text-sm text-slate-600 font-sans">
                    <div class="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span class="text-xs uppercase tracking-wider text-slate-400 font-semibold block mb-0.5">Action Executed</span>
                        <p class="font-medium text-slate-800 text-base">${escapeHtml(formattedAction)}</p>
                        <span class="text-xs font-mono text-slate-400">Raw Key: ${escapeHtml(log.action || "N/A")}</span>
                    </div>

                    <div class="grid grid-cols-2 gap-2">
                        <div class="bg-slate-50 p-3 rounded-xl border border-slate-100">
                            <span class="text-xs uppercase tracking-wider text-slate-400 font-semibold block">Role</span>
                            <span class="inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                                ${escapeHtml(log.role || "N/A")}
                            </span>
                        </div>
                        <div class="bg-slate-50 p-3 rounded-xl border border-slate-100">
                            <span class="text-xs uppercase tracking-wider text-slate-400 font-semibold block">Resource Type</span>
                            <p class="font-medium text-slate-800 mt-1">${escapeHtml(log.resourceType || "N/A")}</p>
                        </div>
                    </div>

                    <div class="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1.5">
                        <div class="flex justify-between items-center text-xs">
                            <span class="text-slate-400 font-semibold">LOG ID:</span>
                            <span class="font-mono text-slate-700">${escapeHtml(log._id || log.id || "N/A")}</span>
                        </div>
                        <div class="flex justify-between items-center text-xs">
                            <span class="text-slate-400 font-semibold">ADMIN ID:</span>
                            <span class="font-mono text-slate-700">${escapeHtml(log.admin || "N/A")}</span>
                        </div>
                        <div class="flex justify-between items-center text-xs">
                            <span class="text-slate-400 font-semibold">RESOURCE ID:</span>
                            <span class="font-mono text-slate-700">${escapeHtml(log.resourceId || "N/A")}</span>
                        </div>
                    </div>

                    <div class="grid grid-cols-2 gap-2 text-xs text-slate-500 pt-1">
                        <div>
                            <span class="block text-slate-400">Created At:</span>
                            <span class="font-medium text-slate-700">${escapeHtml(createdAtDate)}</span>
                        </div>
                        <div>
                            <span class="block text-slate-400">Updated At:</span>
                            <span class="font-medium text-slate-700">${escapeHtml(updatedAtDate)}</span>
                        </div>
                    </div>
                </div>
            `,
            showCloseButton: true,
            confirmButtonText: "Close",
            confirmButtonColor: "#2563eb",
            customClass: {
                popup: "rounded-2xl p-6 font-sans",
                confirmButton: "rounded-xl px-5 py-2 font-medium"
            }
        });
    };

    const handleDelete = async (id) => {
        Swal.fire({
            title: 'Delete Activity Log?',
            text: "This action will permanently remove this activity log entry.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Yes, delete log',
            customClass: {
                popup: 'rounded-2xl font-sans',
                confirmButton: 'rounded-xl px-4 py-2 font-medium',
                cancelButton: 'rounded-xl px-4 py-2 font-medium'
            }
        }).then(async (result) => {
            if (result.isConfirmed) {
                try {
                    const adminToken = localStorage.getItem("adminToken");
                    const res = await fetch(`${serverHost}/api/admin/logs/${id}`, {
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
                        Swal.fire('Error!', data.message || 'Unable to delete log entry.', 'error');
                        return;
                    }

                    if (data?.data?.success) {
                        Swal.fire({
                            title: 'Deleted!',
                            text: "Activity log successfully removed.",
                            icon: 'success',
                            confirmButtonText: 'OK',
                            customClass: { popup: 'rounded-2xl' }
                        });
                        setLogs(logs.filter(log => log.id !== id && log._id !== id));
                    } else {
                        Swal.fire('Failed!', data?.message ?? "Something went wrong", 'error');
                    }
                } catch (err) {
                    Swal.fire('Error!', 'An error occurred while deleting the log entry.', 'error');
                }
            }
        });
    };

    if (isAdminAuth === null || (loading && !hasInitialFetched.current)) return <DashboardSkeleton />;
    
    if (!isAdminAuth) {
        navigate("/login");
        return null;
    }

    return (
        <div className="min-h-screen bg-slate-50/60 text-slate-900 pb-20 font-sans">
            {/* Header Area */}
            <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-20">
                <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <motion.div 
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="flex items-center gap-3"
                        >
                            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl ring-1 ring-blue-500/10">
                                <Activity className="w-6 h-6" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                                    Activity Logs
                                </h1>
                                <p className="text-sm text-slate-500 mt-0.5">
                                    Track admin actions, test publications, and system modifications
                                </p>
                            </div>
                        </motion.div>
                    </div>
                    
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
                             onClick={() => {
                                console.log("REFRESH CLICKED");
                                fetchLogs(1, false, true);
                            }}
                            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white shadow-sm hover:shadow-blue-500/20 hover:shadow-md transition-all rounded-xl px-4 py-2.5 font-medium text-sm"
                        >
                            <RefreshCw className="w-4 h-4 shrink-0" /> 
                            <span>Refresh Logs</span>
                        </Button>
                    </motion.div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 pt-8 space-y-6">
                {/* Search & Toolbar */}
                <section className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div className="relative w-full sm:max-w-md">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                        <input 
                            type="text" 
                            placeholder="Search logs by action, role, or resource..." 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm"
                        />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-medium px-2">
                        <ListFilter className="w-4 h-4 text-slate-400" />
                        <span>Total loaded: <strong className="text-slate-800">{logs.length}</strong></span>
                    </div>
                </section>

                {/* Log Cards List */}
                <section className="space-y-3">
                    <AnimatePresence mode="popLayout">
                        {logs.length === 0 ? (
                            <motion.div 
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200"
                            >
                                <div className="p-3 bg-slate-100 text-slate-400 rounded-full inline-block mb-3">
                                    <FileText className="w-6 h-6" />
                                </div>
                                <h3 className="text-base font-semibold text-slate-800">No activity logs found</h3>
                                <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1">
                                    Try adjusting your search query or trigger a log refresh to check for new activities.
                                </p>
                            </motion.div>
                        ) : (
                            logs.map((log, i) => {
                                const logId = log._id || log.id;

                                return (
                                    <motion.div
                                        key={logId || i}
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.98 }}
                                        transition={{ duration: 0.2, delay: i * 0.03 }}
                                    >
                                        <Card className="group border-slate-200/80 hover:border-slate-300 shadow-xs hover:shadow-md transition-all duration-200 rounded-2xl overflow-hidden bg-white">
                                            <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                                                
                                                {/* Log Info */}
                                                <div className="space-y-2.5">
                                                    <div className="flex items-center gap-2.5">
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200/60">
                                                            <UserCheck className="w-3 h-3 text-purple-600" />
                                                            {log.role || "Admin"}
                                                        </span>
                                                        <span className="text-xs text-slate-400 font-mono">
                                                            ID: {String(logId).slice(-6)}
                                                        </span>
                                                    </div>

                                                    <h3 className="font-semibold text-base text-slate-900 group-hover:text-blue-600 transition-colors tracking-tight">
                                                        {formatActionText(log.action)}
                                                    </h3>
                                                    
                                                    {/* Key Stats Bar */}
                                                    <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-500">
                                                        {log.resourceType && (
                                                            <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
                                                                <Layers className="w-3.5 h-3.5 text-slate-400" />
                                                                <span>Resource: {log.resourceType}</span>
                                                            </div>
                                                        )}
                                                        <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
                                                            <Clock className="w-3.5 h-3.5 text-blue-500" />
                                                            <span>{log.createdAt ? new Date(log.createdAt).toLocaleString() : "Just now"}</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Actions */}
                                                <div className="flex flex-row flex-nowrap items-center gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 shrink-0 overflow-x-auto">
                                                    <Button 
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleViewDetails(log)}
                                                        className="h-9 px-3 border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-medium text-xs flex items-center gap-1.5 whitespace-nowrap"
                                                    >
                                                        <Eye className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                                        <span>View Details</span>
                                                    </Button>

                                                    {/* <Button 
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleDelete(logId)}
                                                        className="h-9 px-3 border-red-100 bg-red-50/50 hover:bg-red-100/80 text-red-600 rounded-xl font-medium text-xs flex items-center gap-1.5 whitespace-nowrap"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                                        <span>Delete</span>
                                                    </Button> */}
                                                </div>

                                            </CardContent>
                                        </Card>
                                    </motion.div>
                                );
                            })
                        )}
                    </AnimatePresence>

                    {/* Pagination Load More Controls */}
                    <div className="pt-4 flex justify-center">
                        {hasMore && (
                            <button
                                onClick={handleLoadMoreLogs} 
                                disabled={loadingMore}
                                className="rounded-xl px-6 py-2.5 bg-white border border-slate-200 text-gray-700 hover:border-slate-300 hover:bg-slate-50 font-medium text-sm shadow-xs transition-all flex items-center gap-2"
                            >
                                {loadingMore && <Loader2 className="w-4 h-4 animate-spin text-blue-600" />}
                                Load More Logs
                            </button>
                        )}

                        {hasMoreSearchResult && (
                            <button 
                                type="button"
                                onClick={handleLoadMoreSearchResult} 
                                disabled={loadingMoreSearchResult}
                                className="rounded-xl px-6 py-2.5 bg-white border border-slate-300 hover:border-slate-400 text-slate-800 hover:bg-slate-50 font-medium text-sm shadow-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                                {loadingMoreSearchResult && <Loader2 className="w-4 h-4 animate-spin text-blue-600" />}
                                <span>Load More Search Results</span>
                            </button>
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
}