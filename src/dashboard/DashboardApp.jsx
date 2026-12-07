import { Navigate, Routes, Route, useLocation } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Members, { MemberDetails } from './pages/Members';
import Events from './pages/Events';
import Finance from './pages/Finance';
import Ministries from './pages/Ministries';
import Reports from './pages/Reports';
import NotFound from '../website/pages/NotFound';
import WebsiteContent from './pages/WebsiteContent';
import CustomPages from './pages/CustomPages';
import Programmes from './pages/Programmes';
import { Churches } from './pages/Ministries';
import { useDemo } from './demo/demoStore';
import { canDemoVisit } from './demo/demoData';
import DashboardLayout from './components/DashboardLayout';
import { Notifications, Profile, ReportingPeriods } from './pages/SharedScreens';
import { OfficerDetail, OfficerDirectory, RoleAssignments, UserAccounts } from './pages/admin/Accounts';
import { CongregationDetail } from './pages/admin/Congregations';
import { AdminSettings, AuditLog, DepartmentDetail } from './pages/admin/SystemPages';
import { Attendance, Baptisms, MembershipTransfers, TransferTracker } from './pages/clerk/LocalRecords';
import { DistrictReportDetail, DistrictReports, LocalClerkReports, LocalReportDetail, MembershipStatistics, ReportInbox } from './pages/clerk/QuarterlyReports';
import { ConsolidatedReports, CongregationSummaries, DistrictTreasuryOverview, LocalTreasuryOverview, LocalTreasuryReportDetail, LocalTreasuryReports, ReceiptsAndGiving, SupportingDocuments, TreasuryExpenses, TreasuryReportInbox, TreasuryReportReview } from './pages/treasury/Treasury';
import { DemoRestricted } from './components/DemoUi';

function DemoView({ component: Component, section }) {
  const { session } = useDemo();
  const location = useLocation();
  if (!canDemoVisit(session.role, section)) return <DemoRestricted />;
  return <Component key={`${session.role}:${session.churchId}:${session.departmentId}:${session.periodId}:${location.pathname}:${location.search}`} />;
}

function App() {
  return (
    <div className="dashboard-app">
      <Routes>
        <Route path="/" element={<Login />} />
        <Route element={<DashboardLayout />}>
        <Route path="/dashboard" element={<DemoView component={Dashboard} section="dashboard" />} />
        <Route path="/churches" element={<DemoView component={Churches} section="churches" />} />
        <Route path="/churches/:id" element={<DemoView component={CongregationDetail} section="churches" />} />
        <Route path="/members" element={<DemoView component={Members} section="members" />} />
        <Route path="/members/:id" element={<DemoView component={MemberDetails} section="members" />} />
        <Route path="/baptisms" element={<DemoView component={Baptisms} section="baptisms" />} />
        <Route path="/transfers" element={<DemoView component={MembershipTransfers} section="transfers" />} />
        <Route path="/attendance" element={<DemoView component={Attendance} section="attendance" />} />
        <Route path="/clerk-reports" element={<DemoView component={LocalClerkReports} section="clerk-reports" />} />
        <Route path="/clerk-reports/:id" element={<DemoView component={LocalReportDetail} section="clerk-reports" />} />
        <Route path="/membership-statistics" element={<DemoView component={MembershipStatistics} section="membership-statistics" />} />
        <Route path="/clerk-inbox" element={<DemoView component={ReportInbox} section="clerk-inbox" />} />
        <Route path="/clerk-inbox/:id" element={<DemoView component={DistrictReportDetail} section="clerk-inbox" />} />
        <Route path="/district-reports" element={<DemoView component={DistrictReports} section="district-reports" />} />
        <Route path="/transfer-tracker" element={<DemoView component={TransferTracker} section="transfer-tracker" />} />
        <Route path="/treasury-receipts" element={<DemoView component={ReceiptsAndGiving} section="treasury-receipts" />} />
        <Route path="/treasury-expenses" element={<DemoView component={TreasuryExpenses} section="treasury-expenses" />} />
        <Route path="/treasury-documents" element={<DemoView component={SupportingDocuments} section="treasury-documents" />} />
        <Route path="/treasury-reports" element={<DemoView component={LocalTreasuryReports} section="treasury-reports" />} />
        <Route path="/treasury-reports/:id" element={<DemoView component={LocalTreasuryReportDetail} section="treasury-reports" />} />
        <Route path="/treasury-summaries" element={<DemoView component={CongregationSummaries} section="treasury-summaries" />} />
        <Route path="/treasury-inbox" element={<DemoView component={TreasuryReportInbox} section="treasury-inbox" />} />
        <Route path="/treasury-inbox/:id" element={<DemoView component={TreasuryReportReview} section="treasury-inbox" />} />
        <Route path="/consolidated-reports" element={<DemoView component={ConsolidatedReports} section="consolidated-reports" />} />
        <Route path="/events" element={<DemoView component={Events} section="programmes" />} />
        <Route path="/programmes" element={<DemoView component={Programmes} section="programmes" />} />
        <Route path="/finance" element={<DemoView component={Finance} section="finance" />} />
        <Route path="/ministries" element={<DemoView component={Ministries} section="ministries" />} />
        <Route path="/departments" element={<DemoView component={Ministries} section="ministries" />} />
        <Route path="/departments/:id" element={<DemoView component={DepartmentDetail} section="ministries" />} />
        <Route path="/reports" element={<DemoView component={Reports} section="reports" />} />
        <Route path="/officers" element={<DemoView component={OfficerDirectory} section="officers" />} />
        <Route path="/officers/:id" element={<DemoView component={OfficerDetail} section="officers" />} />
        <Route path="/users" element={<DemoView component={UserAccounts} section="users" />} />
        <Route path="/users/:id" element={<DemoView component={OfficerDetail} section="users" />} />
        <Route path="/assignments" element={<DemoView component={RoleAssignments} section="assignments" />} />
        <Route path="/audit" element={<DemoView component={AuditLog} section="audit" />} />
        <Route path="/settings" element={<DemoView component={AdminSettings} section="settings" />} />
        <Route path="/periods" element={<DemoView component={ReportingPeriods} section="periods" />} />
        <Route path="/profile" element={<DemoView component={Profile} section="profile" />} />
        <Route path="/notifications" element={<DemoView component={Notifications} section="notifications" />} />
        <Route path="/wcm" element={<Navigate to="/cdsdac/wcm/home" replace />} />
        <Route path="/wcm/pages" element={<CustomPages />} />
        <Route path="/wcm/pages/:id" element={<CustomPages />} />
        <Route path="/wcm/:page" element={<WebsiteContent />} />
        <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </div>
  );
}

export default App;
