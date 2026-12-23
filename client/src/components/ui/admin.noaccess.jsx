import { ShieldAlert, ArrowLeft } from "lucide-react";
import { Button } from "./button.jsx";
import { navigate } from "../../Router.jsx";

// Shown when an admin opens a page their role can't use (for example by typing the URL).
export default function AdminNoAccess() {
    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
            <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl shadow-sm p-8 text-center">
                <div className="mx-auto w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <ShieldAlert className="w-6 h-6" />
                </div>
                <h1 className="mt-4 text-xl font-bold text-slate-900">You don't have access to this page</h1>
                <p className="mt-2 text-sm text-slate-500">
                    Your admin role can't use this section. Ask a super admin if you need access.
                </p>
                <Button
                    onClick={() => navigate("/admin")}
                    className="mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to dashboard</span>
                </Button>
            </div>
        </div>
    );
}
