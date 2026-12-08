// WCM retains its content adapter; the route-level DashboardLayout owns the shell.
export default function WcmLayout({ children }) {
  return <div data-wcm-content>{children}</div>
}
