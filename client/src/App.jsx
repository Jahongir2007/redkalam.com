import {Router} from "./Router.jsx";
import LandingPage from "./pages/landing.page.jsx";
import LoginPage from "./pages/login.page.jsx";
import RegisterPage from "./pages/register.page.jsx";
import OtpVerificationPage from "./pages/otp.page.jsx";
import UserDashboard from "./pages/user.page.jsx";
import ResendOtpVerificationPage from "./pages/resendotp.page.jsx";
import ForgotPasswordOtpVerificationPage from "./pages/forgotpasswordotp.page.jsx";
import ForgotPasswordPage from "./pages/forgotpassword.page.jsx";
import ResetPasswordPage from "./pages/resetpassword.pages.jsx";
import LogoutPage from "./pages/logout.page.jsx";
import WritePage from "./pages/writing.page.jsx";
import UserVerificationPage from "./pages/user.verification.page.jsx";
import FeedbackPage from "./pages/feedback.page.jsx";
import ProgressPage from "./pages/progress.page.jsx";
import LeaderboardPage from "./pages/leaderboard.page.jsx";
import ExampleFeedbackPage from "./pages/example.page.jsx";
import NotFoundPage from "./pages/notfound.jsx";
import WriteAnonymouslyPage from "./pages/writinganonymously.page.jsx";
// import AdminRegisterPage from "./pages/admin/register.page.jsx";
import AdminLoginPage from "./pages/admin/login.page.jsx";
import SuperAdminDashboardPage from "./pages/admin/admin.page.jsx";
import ManageReadingTestsPage from "./pages/admin/reading.page.jsx";
import CreateReadingTestPage from "./pages/admin/createreading.page.jsx";
import EditReadingTestPage from "./pages/admin/editreading.page.jsx";
import AdminLogoutPage from "./pages/admin/logoutadmin.page.jsx";
import CreateListeningTestWorkspace from "./pages/admin/createlistening.page.jsx";
import ManageListeningTestsPage from "./pages/admin/listening.page.jsx";
import EditListeningTestPage from "./pages/admin/editlistening.page.jsx";
import getReadingTestsPage from "./pages/user/readinglist.page.jsx";
import ReadingTestPage from "./pages/user/readingtest.page.jsx";
import UserSolvedReadingTestsPage from "./pages/user/solvedreadingtests.page.jsx";
import GetListeningTestsPage from "./pages/user/listeninglist.page.jsx";
import ListeningTestPage from "./pages/user/listeningtest.page.jsx";
import UserSolvedListeningTestsPage from "./pages/user/solvedlisteningtests.page.jsx";
import UserSolvedReadingTestFeedbackPage from "./pages/user/readingfeedback.page.jsx";
import UserSolvedListeningTestFeedbackPage from "./pages/user/listeningfeedback.page.jsx";
import ManageUsersPage from "./pages/admin/user.page.jsx";
import BannedUserDashboard from "./pages/banneduser.page.jsx";
import ManageAdminsPage from "./pages/admin/admins.page.jsx";
import AddNewAdminPage from "./pages/admin/newadmin.page.jsx";
import InactivatedAdminPage from "./pages/admin/inactivateadmin.page.jsx";
// ANALYTICS OFF
// import ManagePlatformAnalyticsPage from "./pages/admin/analytics.page.jsx";
// ACTIVITY LOGS OFF
// import ManageLogsPage from "./pages/admin/logs.page.jsx";
import PreviewReadingTest from "./pages/admin/readingtestpreview.page.jsx";
import PreviewListeningTest from "./pages/admin/listeningtestpreview.page.jsx";
import { requireAdminPermission } from "./components/ui/admin.guard.jsx";

const routes = {
    "/": LandingPage,
    "/login": LoginPage,
    "/register": RegisterPage,
    "/otp/verification": OtpVerificationPage,
    "/user": UserDashboard,
    "/resend/otp": ResendOtpVerificationPage,
    "/forgot/password/otp/verification": ForgotPasswordOtpVerificationPage,
    "/forgot/password": ForgotPasswordPage,
    "/reset/password": ResetPasswordPage,
    "/logout": LogoutPage,
    "/writing": WritePage,
    "/auth/google/callback": UserVerificationPage,
    "/feedback": FeedbackPage,
    "/progress": ProgressPage,
    "/leaderboard": LeaderboardPage,
    "/example": ExampleFeedbackPage,
    "/writing/anonymously": WriteAnonymouslyPage,
    "/404": NotFoundPage,
    // "/admin/register": AdminRegisterPage,
    "/admin/login": AdminLoginPage,
    "/admin": SuperAdminDashboardPage,
    "/admin/reading": ManageReadingTestsPage,
    "/admin/reading/create/test": requireAdminPermission(CreateReadingTestPage, "tests:edit"),
    "/admin/reading/edit": requireAdminPermission(EditReadingTestPage, "tests:edit"),
    "/admin/logout": AdminLogoutPage,
    "/admin/listening/create/test": requireAdminPermission(CreateListeningTestWorkspace, "tests:edit"),
    "/admin/listening": ManageListeningTestsPage,
    "/admin/listening/edit": requireAdminPermission(EditListeningTestPage, "tests:edit"),
    "/user/reading": getReadingTestsPage,
    "/user/reading/test/solve": ReadingTestPage,
    "/user/reading/solved": UserSolvedReadingTestsPage,
    "/user/listening": GetListeningTestsPage,
    "/user/listening/test/solve": ListeningTestPage,
    "/user/listening/solved": UserSolvedListeningTestsPage,
    "/user/reading/feedback": UserSolvedReadingTestFeedbackPage,
    "/user/listening/feedback": UserSolvedListeningTestFeedbackPage,
    "/admin/users": requireAdminPermission(ManageUsersPage, "people:manage"),
    "/banned": BannedUserDashboard,
    "/admin/admins": requireAdminPermission(ManageAdminsPage, "people:manage"),
    "/admin/admin/create": requireAdminPermission(AddNewAdminPage, "people:manage"),
    "/inactivated": InactivatedAdminPage,
    // ANALYTICS OFF
    // "/admin/analytics": requireAdminPermission(ManagePlatformAnalyticsPage, "people:manage"),
    // ACTIVITY LOGS OFF
    // "/admin/logs": requireAdminPermission(ManageLogsPage, "people:manage"),
    "/admin/reading/preview": PreviewReadingTest,
    "/admin/listening/preview": PreviewListeningTest,
};

export default function App() {
    return (
        <div>
            <Router routes={routes} />
        </div>
    );
}