import { useState } from "react";
import { Card, CardContent } from "../../components/ui/card.jsx";
import { Button } from "../../components/ui/button.jsx";
import { motion } from "framer-motion";
import { navigate } from "../../Router.jsx";
import { 
  UserPlus, 
  ArrowLeft, 
  User, 
  Mail, 
  Lock, 
  Shield, 
  Loader2, 
  Eye, 
  EyeOff,
  CheckCircle2,
} from "lucide-react";
import { useAdminAuth } from "../../hooks/auth.hook.jsx";
import DashboardSkeleton from "../../components/ui/dashboard.skeleton.jsx";
import { serverHost } from "../../config/serverhost.jsx";
import Swal from "sweetalert2";
import { jwtDecode } from "jwt-decode";
import { useAdminPaginationStore } from "../../stores/adminpagination.store.js";

export default function AddNewAdminPage() {
    const isAdminAuth = useAdminAuth();
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const {pageForCache, limitForCache} = useAdminPaginationStore();
    const [formData, setFormData] = useState({
        username: "",
        email: "",
        password: "",
        role: "content_manager",
        cachePage: pageForCache,
        cacheLimit: limitForCache
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.username.trim() || !formData.email.trim() || !formData.password.trim()) {
            Swal.fire({
                title: "Validation Error",
                text: "Please fill in all required fields.",
                icon: "warning",
                customClass: { popup: "rounded-2xl font-sans" }
            });
            return;
        }

        try {
            setLoading(true);
            const adminToken = localStorage.getItem("adminToken");

            const res = await fetch(`${serverHost}/api/admin/admins`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                },
                body: JSON.stringify(formData)
            });

            const data = await res.json();

            if (res.ok && (data.success || data.data?.success)) {
                await Swal.fire({
                    title: "Administrator Created!",
                    text: "New administrator account has been successfully created.",
                    icon: "success",
                    confirmButtonText: "Return to Admins",
                    customClass: { 
                        popup: "rounded-2xl font-sans",
                        confirmButton: "rounded-xl px-4 py-2 font-medium"
                    }
                });
                navigate("/admin/admins");
            } else {
                Swal.fire({
                    title: "Error!",
                    text: data.message || "Failed to create administrator account.",
                    icon: "error",
                    customClass: { popup: "rounded-2xl font-sans" }
                });
            }
        } catch (err) {
            console.error("Error creating admin:", err);
            Swal.fire({
                title: "Error!",
                text: "An error occurred while attempting to create the administrator.",
                icon: "error",
                customClass: { popup: "rounded-2xl font-sans" }
            });
        } finally {
            setLoading(false);
        }
    };

    const adminToken = localStorage.getItem("adminToken");

    let isSuperAdmin = false;

    try {
        if (adminToken) {
            const decoded = jwtDecode(adminToken);
            isSuperAdmin = decoded.role === "super_admin";
        }
    } catch (err) {
        console.error("Error decoding admin token", err);
    }

    if (isAdminAuth === null) return <DashboardSkeleton />;

    if (!isAdminAuth) {
        navigate("/login");
        return null;
    }

    return (
        <div className="min-h-screen bg-slate-50/60 text-slate-900 pb-20 font-sans">
            {/* Header Area */}
            <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-20">
                <div className="max-w-4xl mx-auto px-6 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <motion.div 
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-3"
                    >
                        <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl ring-1 ring-blue-500/10">
                            <UserPlus className="w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                                Add New Administrator
                            </h1>
                            <p className="text-sm text-slate-500 mt-0.5">
                                Create a new administrative user and assign system access privileges
                            </p>
                        </div>
                    </motion.div>

                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        <Button 
                            variant="outline"
                            onClick={() => navigate("/admin/admins")}
                            className="inline-flex items-center gap-2 border-slate-200 text-slate-700 hover:bg-slate-100 transition-all rounded-xl px-4 py-2.5 font-medium text-sm"
                        >
                            <ArrowLeft className="w-4 h-4 shrink-0" />
                            <span>Back to Admins</span>
                        </Button>
                    </motion.div>
                </div>
            </header>

            {/* Main Form Content */}
            <main className="max-w-4xl mx-auto px-6 pt-8">
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                >
                    <Card className="border-slate-200/80 shadow-xs rounded-2xl overflow-hidden bg-white">
                        <CardContent className="p-6 md:p-8">
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    
                                    {/* Username Field */}
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                                            <User className="w-3.5 h-3.5 text-slate-400" />
                                            Username
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                name="username"
                                                placeholder="e.g. john_doe"
                                                value={formData.username}
                                                onChange={handleChange}
                                                required
                                                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm font-medium"
                                            />
                                        </div>
                                    </div>

                                    {/* Email Field */}
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                                            Email Address
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="email"
                                                name="email"
                                                placeholder="admin@redkalam.com"
                                                value={formData.email}
                                                onChange={handleChange}
                                                required
                                                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm font-medium"
                                            />
                                        </div>
                                    </div>

                                    {/* Password Field */}
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                                            <Lock className="w-3.5 h-3.5 text-slate-400" />
                                            Password
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                name="password"
                                                placeholder="••••••••••••"
                                                value={formData.password}
                                                onChange={handleChange}
                                                required
                                                className="w-full pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm font-medium"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                                            >
                                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Role Selection Dropdown */}
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                                            <Shield className="w-3.5 h-3.5 text-blue-500" />
                                            Administrative Role
                                        </label>
                                        <div className="relative">
                                            <select
                                                name="role"
                                                value={formData.role}
                                                onChange={handleChange}
                                                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm font-medium appearance-none cursor-pointer"
                                            >
                                                {/* <option value="super_admin">Super Admin</option> */}
                                                <option value="content_manager">Content Manager</option>
                                                <option value="reviewer">Reviewer</option>
                                                {isSuperAdmin && (
                                                    <option value="admin">Admin</option>
                                                )}
                                            </select>
                                            <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                                                </svg>
                                            </div>
                                        </div>
                                    </div>

                                </div>

                                {/* Submit & Cancel Controls */}
                                <div className="pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => navigate("/admin/users")}
                                        className="w-full sm:w-auto px-5 py-2.5 border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl font-medium text-sm transition-all"
                                    >
                                        Cancel
                                    </Button>

                                    <Button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full sm:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white shadow-sm hover:shadow-blue-500/20 hover:shadow-md transition-all rounded-xl font-medium text-sm flex items-center justify-center gap-2"
                                    >
                                        {loading ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                <span>Creating Admin...</span>
                                            </>
                                        ) : (
                                            <>
                                                <CheckCircle2 className="w-4 h-4" />
                                                <span>Save Administrator</span>
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </motion.div>
            </main>
        </div>
    );
}