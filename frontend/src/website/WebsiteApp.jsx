import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import AppRoutes from './routes/AppRoutes';
import ScrollToTop from './components/layout/ScrollToTop';
import { useWebsiteContentStatus } from '../content/useWebsiteContent';

function App() {
  const { status, error } = useWebsiteContentStatus()
  return (
    <>
      <ScrollToTop />
      {status === 'error' && <p role="alert" className="bg-red-50 px-4 py-2 text-center text-sm text-red-800">Website content could not be loaded from the server. {error}</p>}
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-grow">
          <AppRoutes />
        </main>
        <Footer />
      </div>
    </>
  );
}

export default App;
