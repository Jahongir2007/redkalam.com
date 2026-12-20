import { useState } from "react";
import { Link, navigate } from "../../Router.jsx";
import {
    Home,
    PenTool,
    BookOpen,
    LogIn,
    UserPlus,
    Sparkles,
    Headphones
} from "lucide-react";

export default function Navbar({ activePage }) {
    const [active, setActive] = useState(activePage);

    const linkClass = (name) =>
        `flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
            active === name
                ? "bg-white text-slate-900 shadow-sm font-semibold"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
        }`;

    const mobileLinkClass = (name) =>
        `flex flex-col items-center justify-center gap-1 py-1 px-3 text-xs font-medium transition-all ${
            active === name ? "text-red-600 font-semibold" : "text-slate-500 hover:text-slate-900"
        }`;

    const handleNav = (page, path) => {
        setActive(page);
        navigate(path);
    };

    return (
        <>
            {/* TOP BAR */}
            <nav className="w-full flex items-center justify-between px-6 py-3.5 border-b border-slate-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-50 transition-all">
                {/* Brand Logo */}
                <Link
                    to="/"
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
                    <button onClick={() => handleNav("home", "/")} className={linkClass("home")}>
                        <Home className="w-4 h-4" />
                        <span>Home</span>
                    </button>
                    <button onClick={() => handleNav("writing", "/writing")} className={linkClass("writing")}>
                        <PenTool className="w-4 h-4" />
                        <span>Writing</span>
                    </button>
                    <button onClick={() => handleNav("reading", "/user/reading")} className={linkClass("reading")}>
                        <BookOpen className="w-4 h-4" />
                        <span>Reading</span>
                    </button>
                    <button onClick={() => handleNav("listening", "/user/listening")} className={linkClass("listening")}>
                        <Headphones className="w-4 h-4" />
                        <span>Listening</span>
                    </button>
                </div>

                {/* Auth Buttons */}
                <div className="flex items-center gap-2">
                    <Link
                        to="/login"
                        className="flex items-center gap-1.5 px-3 md:px-4 py-1.5 md:py-2 text-xs md:text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-full transition-colors"
                    >
                        <LogIn className="w-3.5 h-3.5 md:w-4 md:h-4 text-slate-500" />
                        <span>Sign In</span>
                    </Link>

                    <Link
                        to="/register"
                        className="flex items-center gap-1.5 px-3.5 md:px-4.5 py-1.5 md:py-2 text-xs md:text-sm font-medium bg-slate-900 text-white rounded-full hover:bg-slate-800 transition-colors shadow-sm active:scale-95"
                    >
                        <UserPlus className="w-3.5 h-3.5 md:w-4 md:h-4" />
                        <span>Sign Up</span>
                    </Link>
                </div>
            </nav>

            {/* MOBILE BOTTOM NAVIGATION BAR */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-lg border-t border-slate-200/80 px-4 py-2 flex items-center justify-around shadow-lg">
                <button onClick={() => handleNav("home", "/")} className={mobileLinkClass("home")}>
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
            </nav>
        </>
    );
}