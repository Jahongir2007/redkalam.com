import { Card, CardContent } from "../../components/ui/card.jsx";
import { Button } from "../../components/ui/button.jsx";
import { motion, AnimatePresence } from "framer-motion";
import { navigate } from "../../Router.jsx";
import { adminCan, canDeleteAdmin } from "../../config/adminroles.js";
import { 
  ShieldCheck, 
  UserPlus, 
  Search, 
  Edit3, 
  Trash2, 
  Loader2, 
  ListFilter, 
  ArrowLeft,
  Mail,
  Shield,
  User,
  PowerOff, 
  Power
} from "lucide-react";
import { useAdminAuth } from "../../hooks/auth.hook.jsx";
import DashboardSkeleton from "../../components/ui/dashboard.skeleton.jsx";
import { useState, useEffect, useRef } from "react";
import { serverHost } from "../../config/serverhost.jsx";
import Swal from "sweetalert2";
import { jwtDecode } from "jwt-decode";
import { useAdminPaginationStore } from "../../stores/adminpagination.store.js";

export default function ManageAdminsPage() {
    const isAdminAuth = useAdminAuth();
    const [admins, setAdmins] = useState([]);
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
    const [selfDecodedAdminToken, setSelfDecodedAdminToken] = useState({});

    const hasInitialFetched = useRef(false);

    const {
        setPageForCache,
        setLimitForCache,
    } = useAdminPaginationStore();

    const fetchAdmins = async (pageNum = 1, append = false) => {
        try {
            if (!append) setLoading(true);
            const adminToken = localStorage.getItem("adminToken");
            setSelfDecodedAdminToken(jwtDecode(adminToken));
            const res = await fetch(`${serverHost}/api/admin/admins?page=${pageNum}&limit=${LIMIT}`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                }
            });

            const data = await res.json();
            if (res.ok && data.data?.admins) {
                const incomingAdmins = data.data.admins;
                
                cachePageRef.current = pageNum;
                if (append) {
                    setAdmins(prev => {
                        const combined = [...prev, ...incomingAdmins];
                        return Array.from(
                            new Map(combined.map(item => [item._id || item.id, item])).values()
                        );
                    });
                } else {
                    setAdmins(incomingAdmins);
                }
                
                setHasMore(incomingAdmins.length === LIMIT);
            } else {
                if (!append) setAdmins([]);
            }
        } catch (err) {
            console.error("Error on fetchAdmins()", err);
            if (!append) setAdmins([]);
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };

    const fetchMoreSearchResult = async (searchQueryForFetching = searchQuery, pageNum = 1, append = false) => {
        try {
            if (!append) setLoadingMoreSearchResult(true);
            const adminToken = localStorage.getItem("adminToken");
            const res = await fetch(`${serverHost}/api/admin/admins/search?q=${encodeURIComponent(searchQueryForFetching)}&page=${pageNum}&limit=${LIMIT}`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                }
            });

            const data = await res.json();
            console.log(data);
            if (data.message === "Admin not found" || !data.data?.success) {
                if (!append) setAdmins([]);
                setHasMore(false);
                setHasMoreSearchResult(false);
            } else if (data.data?.success) {
                const incomingResults = data.data.searchResult || [];
                if (append) {
                    setAdmins(prev => {
                        const combined = [...prev, ...incomingResults];
                        return Array.from(
                            new Map(combined.map(item => [item._id || item.id, item])).values()
                        );
                    });
                } else {
                    setAdmins(incomingResults);
                }
                setHasMore(false); 
                setHasMoreSearchResult(incomingResults.length === LIMIT);
            }
        } catch (err) {
            console.error("Error occurred while fetching search result data", err);
        } finally {
            setLoadingMoreSearchResult(false);
        }
    };

    useEffect(() => {
        if (isAdminAuth !== true) return;

        if (!hasInitialFetched.current) {
            hasInitialFetched.current = true;
            fetchAdmins(1, false);
            return;
        }

        const timer = setTimeout(async () => {
            if (!searchQuery.trim()) {
                setPage(1);
                setSearchResultPage(1);
                setHasMoreSearchResult(false);
                fetchAdmins(1, false);
                return;
            }

            setSearchResultPage(1); 
            await fetchMoreSearchResult(searchQuery, 1, false);
        }, 400);

        return () => clearTimeout(timer);
    }, [isAdminAuth, searchQuery]);

    const handleLoadMoreAdmins = async () => {
        if (loadingMore || !hasMore) return;
        setLoadingMore(true);
        const nextPage = page + 1;
        setPage(nextPage);
        await fetchAdmins(nextPage, true);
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
            title: 'Remove Administrator?',
            text: "This action will revoke all permissions for this administrator account.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Yes, remove admin',
            customClass: {
                popup: 'rounded-2xl font-sans',
                confirmButton: 'rounded-xl px-4 py-2 font-medium',
                cancelButton: 'rounded-xl px-4 py-2 font-medium'
            }
        }).then(async (result) => {
            if (result.isConfirmed) {
                try {
                    const adminToken = localStorage.getItem("adminToken");
                    const res = await fetch(`${serverHost}/api/admin/admin/${id}`, {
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
                        Swal.fire('Error!', data.message || 'Unable to remove administrator.', 'error');
                        return;
                    }

                    if (data?.data?.success) {
                        Swal.fire({
                            title: 'Removed!',
                            text: "Administrator successfully removed.",
                            icon: 'success',
                            confirmButtonText: 'OK',
                            customClass: { popup: 'rounded-2xl' }
                        });
                        setAdmins(admins.filter(admin => admin.id !== id && admin._id !== id));
                    } else {
                        Swal.fire('Failed!', data?.message ?? "Something went wrong", 'error');
                    }
                } catch (err) {
                    Swal.fire('Error!', 'An error occurred while deleting the user.', 'error');
                }
            }
        });
    };

    const handleToggleActivationAdmin = async (adminId) => {
        try{
            const adminToken = localStorage.getItem("adminToken");
            const res = await fetch(`${serverHost}/api/admin/admin/activation/${adminId}`, {
                method: "PATCH",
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
            if(!res.ok){
                Swal.fire('Error!', data.message || 'Unable to inactivate administrator.', 'error');
                return;
            }

            if(data?.data?.success){
                Swal.fire({
                    title: data?.data?.isActive === false ? 'Inactivated!' : 'Activated!',
                    text: data?.data?.isActive === false ? "Administrator successfully inactivated." : "Administrator successfully activated.",
                    icon: 'success',
                    confirmButtonText: 'OK',
                    customClass: { popup: 'rounded-2xl' }
                });
                setAdmins(prevAdmins =>
                    prevAdmins.map(admin =>
                        admin._id === adminId
                            ? { ...admin, isActive: data?.data?.isActive }
                            : admin
                    )
                );
            }
        }catch(err){
            Swal.fire('Error!', 'An error occurred while inactivating the admin.', 'error');
            console.error("Error on handleInactivateAdmin", err);
        }
    }

    const handleAddNewAdmin = () => {
        try{
            setPageForCache(cachePageRef.current);
            setLimitForCache(LIMIT);
            navigate("/admin/admin/create");
        }catch(err){
            console.error("Error on handleAddNewAdmin:", err);
        }
    }

    const showAdminRole = (role) => {
        if(role === "super_admin") return "Super Admin"
        else if(role === "admin") return "Admin"
        else if(role === "content_manager") return "Content manager"
        else if(role === "reviewer") return "Reviewer"
    }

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
                                <ShieldCheck className="w-6 h-6" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                                    Manage Administrators
                                </h1>
                                <p className="text-sm text-slate-500 mt-0.5">
                                    Manage admin users, roles, and administrative access permissions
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

                        {adminCan("managePeople", selfDecodedAdminToken.role) && (
                            <Button 
                                onClick={() => handleAddNewAdmin()}
                                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white shadow-sm hover:shadow-blue-500/20 hover:shadow-md transition-all rounded-xl px-4 py-2.5 font-medium text-sm"
                            >
                                <UserPlus className="w-4 h-4 shrink-0" /> 
                                <span>Add New Admin</span>
                            </Button>
                        )}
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
                            placeholder="Search admins by name or email..." 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm"
                        />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-medium px-2">
                        <ListFilter className="w-4 h-4 text-slate-400" />
                        <span>Total loaded: <strong className="text-slate-800">{admins.length}</strong></span>
                    </div>
                </section>

                {/* Admins List */}
                <section className="space-y-3">
                    <AnimatePresence mode="popLayout">
                        {admins.length === 0 ? (
                            <motion.div 
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200"
                            >
                                <div className="p-3 bg-slate-100 text-slate-400 rounded-full inline-block mb-3">
                                    <User className="w-6 h-6" />
                                </div>
                                <h3 className="text-base font-semibold text-slate-800">No administrators found</h3>
                                <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1">
                                    Try adjusting your search query or register a new admin account.
                                </p>
                            </motion.div>
                        ) : (
                            admins.map((admin, i) => {
                                const adminId = admin._id || admin.id;
                                const isSuperAdmin = admin.role === "super_admin" || admin.isSuperAdmin;
                                const isActive = admin.isActive !== false;

                                return (
                                    <motion.div
                                        key={adminId || i}
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.98 }}
                                        transition={{ duration: 0.2, delay: i * 0.03 }}
                                    >
                                        <Card className="group border-slate-200/80 hover:border-slate-300 shadow-xs hover:shadow-md transition-all duration-200 rounded-2xl overflow-hidden bg-white">
                                            <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                                                
                                                {/* Admin Info */}
                                                <div className="space-y-3">
                                                    <div className="flex items-center gap-2.5">
                                                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                                                            isActive 
                                                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60" 
                                                                : "bg-rose-50 text-rose-700 border border-rose-200/60"
                                                        }`}>
                                                            <span className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-emerald-500" : "bg-rose-500"}`} />
                                                            {isActive ? "Active" : "Inactive"}
                                                        </span>
                                                        <span className="text-xs text-slate-400 font-mono">
                                                            ID: {String(adminId).slice(-6)}
                                                        </span>
                                                    </div>

                                                    <h3 className="font-semibold text-lg text-slate-900 group-hover:text-blue-600 transition-colors tracking-tight">
                                                        {admin.username || "Administrator"}
                                                    </h3>
                                                    
                                                    {/* Details Bar */}
                                                    <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500">
                                                        <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
                                                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                                                            <span>{admin.email}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
                                                            <Shield className="w-3.5 h-3.5 text-blue-500" />
                                                            <span>{showAdminRole(admin.role)}</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Actions forced into a single row */}
                                                <div className="flex flex-row flex-nowrap items-center gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 shrink-0 overflow-x-auto">
                                                    {canDeleteAdmin(selfDecodedAdminToken, admin) && (
                                                        <>
                                                            {adminCan("toggleAdmins", selfDecodedAdminToken.role) && (
                                                            <Button 
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => handleToggleActivationAdmin(adminId)}
                                                                className="h-9 px-3 border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-medium text-xs flex items-center gap-1.5 whitespace-nowrap"
                                                            >
                                                                {isActive ? (
                                                                    <PowerOff className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                                                ) : (
                                                                    <Power className="w-3.5 h-3.5 text-sl" />
                                                                )}
                                                                <span>{isActive ? "Inactivate" : "Activate" }</span>
                                                            </Button>
                                                            )}

                                                            <Button 
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => handleDelete(adminId)}
                                                                className="h-9 px-3 border-red-100 bg-red-50/50 hover:bg-red-100/80 text-red-600 rounded-xl font-medium text-xs flex items-center gap-1.5 whitespace-nowrap"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                                                <span>Delete</span>
                                                            </Button>
                                                        </>
                                                    )}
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
                            <Button 
                                onClick={handleLoadMoreAdmins} 
                                disabled={loadingMore}
                                className="rounded-xl px-6 py-2.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50 font-medium text-sm shadow-xs transition-all flex items-center gap-2"
                            >
                                {loadingMore && <Loader2 className="w-4 h-4 animate-spin text-blue-600" />}
                                Load More Admins
                            </Button>
                        )}

                        {hasMoreSearchResult && (
                            <Button 
                                onClick={handleLoadMoreSearchResult} 
                                disabled={loadingMoreSearchResult}
                                className="rounded-xl px-6 py-2.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50 font-medium text-sm shadow-xs transition-all flex items-center gap-2"
                            >
                                {loadingMoreSearchResult && <Loader2 className="w-4 h-4 animate-spin text-blue-600" />}
                                Load More Search Results
                            </Button>
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
}