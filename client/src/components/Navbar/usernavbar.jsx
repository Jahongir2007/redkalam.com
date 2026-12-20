import { useState, useEffect } from "react";
import { Link, navigate } from "../../Router.jsx";
import { jwtDecode } from "jwt-decode";
import {
    Home,
    PenTool,
    BookOpen,
    User,
    LogOut,
    Sparkles,
    Headphones
} from "lucide-react";
import Swal from "sweetalert2";
import { useAuthStore } from "../../stores/auth.store.js";

export default function UserNavbar({ activePage }) {
    const [active, setActive] = useState(activePage);
    const [user, setUser] = useState({});

    const isBanned = useAuthStore((state) => state.isBanned);

    const linkClass = (name) =>
        `flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
            active === name
                ? "bg-white text-slate-900 shadow-sm font-semibold"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
        }`;

    // Mobile specific link style (stacked vertically or compact)
    const mobileLinkClass = (name) =>
        `flex flex-col items-center justify-center gap-1 py-1 px-3 text-xs font-medium transition-all ${
            active === name ? "text-red-600 font-semibold" : "text-slate-500 hover:text-slate-900"
        }`;

    useEffect(() => {
        const token = localStorage.getItem("userToken");
        if (token) {
            try {
                setUser(jwtDecode(token));
            } catch (err) {
                console.error("Invalid token", err);
            }
        }
    }, []);

    const handleNav = (page, path) => {
        setActive(page);
        navigate(path);
    };

    const handleLogout = async () => {
            const result = await Swal.fire({
            title: "Log out of Profile?",
            text: "You will need to sign in again to access your profile.",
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
            navigate("/logout");   
        }
    };

    return (
        <>
            {/* TOP BAR (Brand & Profile on Mobile, Full Nav on Desktop) */}
            <nav className="w-full flex items-center justify-between px-6 py-3.5 border-b border-slate-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-50 transition-all">
                {/* Brand Logo */}
                <Link
                    to="/user"
                    className="flex items-center gap-2 group transition-transform active:scale-95"
                >
                    <div className="w-8 h-8 rounded-xl bg-red-600 flex items-center justify-center text-white shadow-md shadow-red-200 group-hover:bg-red-700 transition-colors">
                        <Sparkles className="w-4 h-4" />
                    </div>
                    <span className="text-lg font-bold tracking-tight text-slate-900">
                        Red<span className="text-red-600">Kalam</span>
                    </span>
                </Link>

                {/* Desktop Navigation Links */}
                <div className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1.5 rounded-full border border-slate-200/60 shadow-inner">
                    <button disabled={isBanned} onClick={() => handleNav("home", "/user")} className={linkClass("home")}>
                        <Home className="w-4 h-4" />
                        <span>Home</span>
                    </button>
                    <button disabled={isBanned} onClick={() => handleNav("writing", "/writing")} className={linkClass("writing")}>
                        <PenTool className="w-4 h-4" />
                        <span>Writing</span>
                    </button>
                    <button disabled={isBanned} onClick={() => handleNav("reading", "/user/reading")} className={linkClass("reading")}>
                        <BookOpen className="w-4 h-4" />
                        <span>Reading</span>
                    </button>
                    <button disabled={isBanned} onClick={() => handleNav("listening", "/user/listening")} className={linkClass("listening")}>
                        <Headphones className="w-4 h-4" />
                        <span>Listening</span>
                    </button>
                </div>

                {/* User Profile Controls */}
                <div className="flex items-center gap-2 md:gap-3">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200/80 text-xs md:text-sm font-medium text-slate-700">
                        <div className="w-5 h-5 md:w-6 md:h-6 rounded-full bg-slate-200 flex items-center justify-center text-slate-600">
                            <User className="w-3 h-3 md:w-3.5 md:h-3.5" />
                        </div>
                        <span>{user?.username || "Account"}</span>
                    </div>

                    {/* <Link
                        to="/logout"
                        className="hidden md:flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors border border-transparent hover:border-red-100"
                    > */}
                    <button onClick={()=> handleLogout()}>
                        <LogOut className="w-4 h-4" />
                        <span>Log Out</span>
                    </button>
                    {/* </Link> */}
                </div>
            </nav>

            {/* MOBILE BOTTOM NAVIGATION BAR */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-lg border-t border-slate-200/80 px-6 py-2 flex items-center justify-around shadow-lg">
                <button onClick={() => handleNav("home", "/user")} className={mobileLinkClass("home")}>
                    <Home className="w-5 h-5" />
                    <span>Home</span>
                </button>

                <button onClick={() => handleNav("writing", "/writing")} className={mobileLinkClass("writing")}>
                    <PenTool className="w-5 h-5" />
                    <span>Writing</span>
                </button>

                <button onClick={() => handleNav("reading", "/user/reading")} className={mobileLinkClass("reading")}>
                    <BookOpen className="w-5 h-5" />
                    <span>Reading</span>
                </button>

                <button onClick={() => handleNav("listening", "/user/listening")} className={mobileLinkClass("listening")}>
                    <Headphones className="w-5 h-5" />
                    <span>Listening</span>
                </button>

                {/* <Link to="/logout" className="flex flex-col items-center justify-center gap-1 py-1 px-3 text-xs font-medium text-slate-500 hover:text-red-600">
                    <LogOut className="w-5 h-5" />
                    <span>Logout</span>
                </Link> */}
            </nav>
        </>
    );
}