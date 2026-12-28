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
  LogOut,
  Sparkles,
  Activity,
  ChevronRight,
  ShieldAlert,
  Lock,
  AlertTriangle
} from "lucide-react";
import Swal from "sweetalert2";

export default function InactivatedAdminPage() {
  // Logout Handler (Remains functional so deactivated admins can sign out)
  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Log out of Admin Panel?",
      text: "You will be redirected to the sign-in page.",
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

  // Static grayed-out metrics
  const stats = [
    {
      title: "Total Users",
      value: "—",
      icon: Users,
      badge: "Disabled",
      gradient: "from-slate-200/20 via-slate-100/10 to-transparent",
      iconBg: "bg-slate-100 text-slate-400 border-slate-200"
    },
    {
      title: "Submitted Essays",
      value: "—",
      icon: FileText,
      badge: "Disabled",
      gradient: "from-slate-200/20 via-slate-100/10 to-transparent",
      iconBg: "bg-slate-100 text-slate-400 border-slate-200"
    },
    {
      title: "Reading Modules",
      value: "—",
      icon: BookOpen,
      badge: "Disabled",
      gradient: "from-slate-200/20 via-slate-100/10 to-transparent",
      iconBg: "bg-slate-100 text-slate-400 border-slate-200"
    },
    {
      title: "Listening Modules",
      value: "—",
      icon: Headphones,
      badge: "Disabled",
      gradient: "from-slate-200/20 via-slate-100/10 to-transparent",
      iconBg: "bg-slate-100 text-slate-400 border-slate-200"
    }
  ];

  const managementCards = [
    {
      title: "Reading Tests",
      description: "Build, configure, edit, and publish IELTS Reading passages and question sets.",
      icon: BookOpen,
      badge: "Restricted",
    },
    {
      title: "Listening Tests",
      description: "Upload audio files, manage transcripts, and construct listening section modules.",
      icon: Headphones,
      badge: "Restricted",
    },
    {
      title: "User Accounts",
      description: "Monitor registered students, inspect submitted essays, and check user progression.",
      icon: Users,
      badge: "Restricted",
    },
    {
      title: "Admin Access",
      description: "Assign roles, invite new staff members, and configure administrative privileges.",
      icon: ShieldCheck,
      badge: "Restricted",
    },
    // ANALYTICS OFF
    // {
    //   title: "Platform Analytics",
    //   description: "In-depth insights on user engagement, test completion rates, and system performance.",
    //   icon: BarChart3,
    //   badge: "Restricted",
    // },
    // ACTIVITY LOGS OFF
    // {
    //   title: "Activity Logs",
    //   description: "Review audit trails, admin modifications, test updates, and real-time operations.",
    //   icon: History,
    //   badge: "Restricted",
    // },
  ];

  return (
    <div className="min-h-screen bg-slate-50/60 text-slate-900 pb-20 antialiased select-none">
      
      {/* Top Warning Lock Banner */}
      <div className="bg-rose-500 text-white text-xs font-semibold px-4 py-2.5 text-center flex items-center justify-center gap-2 border-b border-rose-600 shadow-sm">
        <ShieldAlert className="w-4 h-4 shrink-0" />
        <span>Account Inactive — Administrative controls are restricted for this profile. Please contact a Super Admin to reinstate permissions.</span>
      </div>

      {/* Top Banner / Header */}
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-30 opacity-80">
        <div className="px-6 py-5 max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase bg-rose-50 text-rose-700 border border-rose-200/80">
                <Lock className="w-3 h-3 text-rose-500" /> Account Inactive
              </span>
              <span className="text-xs text-slate-400 font-medium">• RedKalam Control Center</span>
            </div>
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-2xl md:text-3xl font-black tracking-tight text-slate-400 flex items-center gap-2"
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
        
        {/* Account Deactivation Notice Banner */}
        <section className="bg-amber-500/10 border border-amber-300/60 rounded-3xl p-6 md:p-8 text-amber-900 shadow-sm relative overflow-hidden flex items-start gap-4">
          <div className="p-3 bg-amber-100 text-amber-700 rounded-2xl shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold tracking-tight text-amber-950">
              Access Restricted
            </h2>
            <p className="text-xs md:text-sm text-amber-800/90 leading-relaxed">
              Your account is currently inactive. Interactive features, test creation, data mutations, and logs are temporarily disabled.
            </p>
          </div>
        </section>

        {/* Real-time Stats Grid (Disabled) */}
        <section className="space-y-3 opacity-60">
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
                  <Card className="relative overflow-hidden border border-slate-200 bg-slate-100/50 shadow-none rounded-2xl cursor-not-allowed">
                    <CardContent className="p-5 relative z-10 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className={`p-2.5 rounded-xl border ${item.iconBg} shadow-none shrink-0`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-[11px] font-semibold text-slate-400 bg-slate-200/60 px-2.5 py-0.5 rounded-full border border-slate-300/40">
                          {item.badge}
                        </span>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-slate-400">
                          {item.title}
                        </p>
                        <h3 className="text-3xl font-extrabold text-slate-400 mt-1 tracking-tight">
                          {item.value}
                        </h3>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Quick Actions Callout (Disabled) */}
        <section className="bg-gradient-to-r from-slate-800/60 via-slate-700/60 to-slate-800/60 rounded-3xl p-6 md:p-8 text-white shadow-none relative overflow-hidden opacity-60 cursor-not-allowed">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-700 text-slate-300 border border-slate-600">
                <Sparkles className="w-3.5 h-3.5" /> Content Creation
              </div>
              <h2 className="text-2xl md:text-3xl font-black tracking-tight text-slate-300">
                Ready to publish a test?
              </h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                Directly build new Reading or Listening assessments with intuitive step-by-step passage and audio editors.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button 
                disabled
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold bg-slate-700 text-slate-400 border border-slate-600 cursor-not-allowed"
              >
                <PlusCircle className="w-4 h-4 shrink-0" />
                Create Reading Test
              </Button>
              <Button 
                disabled
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold bg-slate-700 text-slate-400 border border-slate-600 cursor-not-allowed"
              >
                <PlusCircle className="w-4 h-4 shrink-0" />
                Create Listening Test
              </Button>
            </div>
          </div>
        </section>

        {/* Management Hub Grid (Disabled) */}
        <section className="space-y-4 opacity-60">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Platform Management Hub
            </h2>
            <p className="text-slate-400 text-xs mt-0.5">
              Manage users, admin privileges, test contents, and monitor metrics.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {managementCards.map((card, i) => {
              const CardIcon = card.icon;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card className="cursor-not-allowed border border-slate-200/80 bg-slate-100/40 shadow-none rounded-2xl overflow-hidden">
                    <CardContent className="p-6 flex flex-col justify-between h-full min-h-[200px]">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="p-2.5 bg-slate-200/60 text-slate-400 rounded-xl">
                            <CardIcon className="w-5 h-5" />
                          </div>
                          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                            {card.badge}
                          </span>
                        </div>

                        <div>
                          <h3 className="font-bold text-lg text-slate-400 flex items-center justify-between">
                            {card.title}
                          </h3>
                          <p className="text-slate-400 text-xs leading-relaxed mt-2">
                            {card.description}
                          </p>
                        </div>
                      </div>

                      <div className="pt-4 mt-4 border-t border-slate-200/60 flex items-center justify-between text-xs font-bold text-slate-400">
                        <span>Manage Section</span>
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Audit & Logs Preview (Disabled) */}
        <section className="space-y-4 opacity-60">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Live Audit Trail
              </h2>
              <p className="text-slate-400 text-xs mt-0.5">
                Automatic system logs and administrative updates.
              </p>
            </div>
            <Button 
              disabled
              variant="ghost" 
              size="sm"
              className="text-xs font-bold text-slate-400 rounded-xl cursor-not-allowed"
            >
              View All Logs
            </Button>
          </div>

          <Card className="border border-slate-200/80 bg-slate-50/50 shadow-none rounded-2xl overflow-hidden cursor-not-allowed">
            <CardContent className="p-0 divide-y divide-slate-100">
              <div className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300 ring-4 ring-slate-100 shrink-0" />
                  <div className="text-xs font-medium text-slate-400">
                    Audit log viewing suspended
                  </div>
                </div>
                <span className="text-[11px] font-medium text-slate-400">—</span>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
}