import { ActionButton } from './components/ActionControls'
import WcmAccess from './components/wcm/WcmAccess';
import LoadingState from '../components/LoadingState';
import { PastorOverview, PastorCongregations, PastorCongregationDetail, PastorCalendar, PastorReports } from './pages/Pastor';
import { DepartmentAttendance } from './pages/DepartmentDashboard';
import { Navigate, Routes, Route, useLocation, Outlet } from 'react-router-dom';
import Login from './pages/Login';
import { PasswordReset } from './components/PasswordSecurity';
import Dashboard from './pages/Dashboard';
import Members, { MemberDetails } from './pages/Members';
import MemberEditor from './membership/MemberEditor';
import ImportUpload from './membership/ImportUpload';
import ImportHistory from './membership/ImportHistory';
import ImportReview from './membership/ImportReview';
import MemberDocumentPage from './membership/MemberDocumentPage';
import Events from './pages/Events';
import Finance from './pages/Finance';
import Ministries from './pages/Ministries';
import Reports from './pages/Reports';
import NotFound from '../website/pages/NotFound';
import WebsiteContent from './pages/WebsiteContent';
import CustomPages from './pages/CustomPages';
import Programmes from './pages/Programmes';
import { Churches } from './pages/Ministries';
import DashboardLayout from './components/DashboardLayout';
import { Notifications, Profile, ReportingPeriods } from './pages/SharedScreens';
import { AddRoleAssignment, OfficerDetail, OfficerDirectory, OfficerRoles, RoleAssignments, UserAccounts } from './pages/admin/Accounts';
import { CongregationDetail } from './pages/admin/Congregations';
import { AdminSettings, AuditLog, DepartmentDetail } from './pages/admin/SystemPages';
import { Attendance, Baptisms, MembershipTransfers, TransferTracker } from './pages/clerk/LocalRecords';
import { DistrictReportDetail, DistrictReports, LocalClerkReports, LocalReportDetail, MembershipStatistics, ReportInbox } from './pages/clerk/QuarterlyReports';
import { ConsolidatedReports, CongregationSummaries, DistrictTreasuryOverview, LocalTreasuryOverview, LocalTreasuryReportDetail, LocalTreasuryReports, ReceiptsAndGiving, SupportingDocuments, TreasuryExpenses, TreasuryReportInbox, TreasuryReportReview } from './pages/treasury/Treasury';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { useWorkspace, WorkspaceProvider } from './workspace/WorkspaceContext';

function AuthenticatedView({ component: Component }) {
  const { assignment } = useAuth();
  const { status, error, refresh } = useWorkspace();
  const location = useLocation();
  if (status === 'loading' || status === 'idle') return <LoadingState title="Preparing your dashboard" description="Bringing together your latest records and summaries." />;
  if (status === 'error') return <section className="m-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"><p>{error}</p><ActionButton className="mt-3 font-semibold underline" onClick={() => refresh().catch(() => {})}>Retry</ActionButton></section>;
  const role = assignment.role;
  const section = location.pathname.replace(/^\/cdsdac\/?/, '').split('/')[0];
  const View = role === 'district-pastor'
    ? ({ dashboard: PastorOverview, churches: location.pathname.includes('/churches/') ? PastorCongregationDetail : PastorCongregations, programmes: PastorCalendar, reports: PastorReports }[section] || Component)
    : Component;
  return <View key={`${assignment.id}:${location.pathname}:${location.search}`} />;
}

function ProtectedLayout() {
  const { status, error, assignment, refresh } = useAuth();
  if (status === 'loading') return <LoadingState fullScreen description="Checking your session and preparing your dashboard." />;
  if (status === 'error') return <section className="m-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"><p>{error}</p><ActionButton className="mt-3 font-semibold underline" onClick={() => refresh().catch(() => {})}>Retry</ActionButton></section>;
  if (status === 'unauthenticated') return <Navigate to="/cdsdac/login" replace />;
  if (!assignment) return <p role="alert" className="m-6 rounded-xl border border-amber-200 bg-amber-50 p-5">Your account has no active assignment. Contact a system administrator.</p>;
  return <Outlet />;
}

function AppRoutes() {
  return (
    <div className="dashboard-app">
      <Routes><Route path="/reset-password" element={<PasswordReset />} />
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Navigate to="/cdsdac/dashboard" replace />} />
        <Route element={<ProtectedLayout />}>
          <Route element={<DashboardLayout />}>
        <Route path="/dashboard" element={<AuthenticatedView component={Dashboard} />} />
        <Route path="/churches" element={<AuthenticatedView component={Churches} />} />
        <Route path="/churches/:id" element={<AuthenticatedView component={CongregationDetail} />} />
        <Route path="/members" element={<AuthenticatedView component={Members} />} />
        <Route path="/members/new" element={<AuthenticatedView component={MemberEditor} />} />
        <Route path="/members/:id/edit" element={<AuthenticatedView component={MemberEditor} />} />
        <Route path="/members/imports" element={<AuthenticatedView component={ImportHistory} />} />
        <Route path="/members/imports/new" element={<AuthenticatedView component={ImportUpload} />} />
        <Route path="/members/imports/:id" element={<AuthenticatedView component={ImportReview} />} />
        <Route path="/members/documents/:id" element={<AuthenticatedView component={MemberDocumentPage} />} />
        <Route path="/members/:id" element={<AuthenticatedView component={MemberDetails} />} />
        <Route path="/baptisms" element={<AuthenticatedView component={Baptisms} />} />
        <Route path="/transfers" element={<AuthenticatedView component={MembershipTransfers} />} />
        <Route path="/attendance" element={<AuthenticatedView component={Attendance} />} />
        <Route path="/clerk-reports" element={<AuthenticatedView component={LocalClerkReports} />} />
        <Route path="/clerk-reports/:id" element={<AuthenticatedView component={LocalReportDetail} />} />
        <Route path="/membership-statistics" element={<AuthenticatedView component={MembershipStatistics} />} />
        <Route path="/clerk-inbox" element={<AuthenticatedView component={ReportInbox} />} />
        <Route path="/clerk-inbox/:id" element={<AuthenticatedView component={DistrictReportDetail} />} />
        <Route path="/district-reports" element={<AuthenticatedView component={DistrictReports} />} />
        <Route path="/transfer-tracker" element={<AuthenticatedView component={TransferTracker} />} />
        <Route path="/treasury-receipts" element={<AuthenticatedView component={ReceiptsAndGiving} />} />
        <Route path="/treasury-expenses" element={<AuthenticatedView component={TreasuryExpenses} />} />
        <Route path="/treasury-documents" element={<AuthenticatedView component={SupportingDocuments} />} />
        <Route path="/treasury-reports" element={<AuthenticatedView component={LocalTreasuryReports} />} />
        <Route path="/treasury-reports/:id" element={<AuthenticatedView component={LocalTreasuryReportDetail} />} />
        <Route path="/treasury-summaries" element={<AuthenticatedView component={CongregationSummaries} />} />
        <Route path="/treasury-inbox" element={<AuthenticatedView component={TreasuryReportInbox} />} />
        <Route path="/treasury-inbox/:id" element={<AuthenticatedView component={TreasuryReportReview} />} />
        <Route path="/consolidated-reports" element={<AuthenticatedView component={ConsolidatedReports} />} />
        <Route path="/department-attendance" element={<AuthenticatedView component={DepartmentAttendance} />} />
        <Route path="/department-district-reports" element={<AuthenticatedView component={Reports} />} />
        <Route path="/district-calendar" element={<AuthenticatedView component={PastorCalendar} />} />
        <Route path="/events" element={<AuthenticatedView component={Events} />} />
        <Route path="/programmes" element={<AuthenticatedView component={Programmes} />} />
        <Route path="/finance" element={<AuthenticatedView component={Finance} />} />
        <Route path="/ministries" element={<AuthenticatedView component={Ministries} />} />
        <Route path="/departments" element={<AuthenticatedView component={Ministries} />} />
        <Route path="/departments/:id" element={<AuthenticatedView component={DepartmentDetail} />} />
        <Route path="/reports" element={<AuthenticatedView component={Reports} />} />
        <Route path="/officers" element={<AuthenticatedView component={OfficerDirectory} />} />
        <Route path="/officers/:id" element={<AuthenticatedView component={OfficerDetail} />} />
        <Route path="/users" element={<AuthenticatedView component={UserAccounts} />} />
        <Route path="/users/:id" element={<AuthenticatedView component={OfficerDetail} />} />
        <Route path="/assignments" element={<AuthenticatedView component={RoleAssignments} />} />
        <Route path="/assignments/new" element={<AuthenticatedView component={AddRoleAssignment} />} />
        <Route path="/assignments/officers/:id" element={<AuthenticatedView component={OfficerRoles} />} />
        <Route path="/audit" element={<AuthenticatedView component={AuditLog} />} />
        <Route path="/settings" element={<AuthenticatedView component={AdminSettings} />} />
        <Route path="/periods" element={<AuthenticatedView component={ReportingPeriods} />} />
        <Route path="/profile" element={<AuthenticatedView component={Profile} />} />
        <Route path="/notifications" element={<AuthenticatedView component={Notifications} />} />
        <Route path="/wcm" element={<Navigate to="/cdsdac/wcm/home" replace />} />
        <Route path="/wcm/pages" element={<WcmAccess><CustomPages /></WcmAccess>} />
        <Route path="/wcm/pages/:id" element={<WcmAccess><CustomPages /></WcmAccess>} />
        <Route path="/wcm/:page" element={<WcmAccess><WebsiteContent /></WcmAccess>} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
}

export default function DashboardApp() {
  return <AuthProvider><WorkspaceProvider><AppRoutes /></WorkspaceProvider></AuthProvider>
}
