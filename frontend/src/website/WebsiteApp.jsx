import { useLocation } from 'react-router-dom';
import ContentAvailability, { ContentUnavailable } from './components/ContentAvailability';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import AppRoutes from './routes/AppRoutes';
import ScrollToTop from './components/layout/ScrollToTop';
import { useWebsiteContentStatus } from '../content/useWebsiteContent';

function App() {
  const { status } = useWebsiteContentStatus()
  const { pathname } = useLocation();
  const parts = pathname.split('/').filter(Boolean);
  const section = parts[0] === 'departments' && parts[1]
    ? (parts[1] === 'pathfinder' ? 'youth' : parts[1]) : parts[0] || 'home';
  const managed = ['home', 'about', 'departments', 'youth', 'women', 'men', 'children', 'sabbath-school', 'music', 'events', 'sermons', 'gallery', 'contact', 'donate'].includes(section);
  return (
    <>
      <ScrollToTop />
      {status === 'error' && <ContentUnavailable />}
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-grow">
          {managed ? <ContentAvailability section={section}><AppRoutes /></ContentAvailability> : <AppRoutes />}
        </main>
        <Footer />
      </div>
    </>
  );
}

export default App;
