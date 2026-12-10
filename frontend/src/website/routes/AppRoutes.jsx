import { Routes, Route } from 'react-router-dom';
import Home from '../pages/Home';
import About from '../pages/About';
import Contact from '../pages/Contact';
import Departments from '../pages/Departments';
import Events from '../pages/Events';
import Event from '../pages/Event';
import Gallery from '../pages/Gallery';
import Sermons from '../pages/Sermons';
import Donate from '../pages/Donate';
import Department from '../pages/Department';
import CustomPage from '../pages/CustomPage';

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      <Route path="/departments" element={<Departments />} />
      <Route path="/departments/:department/*" element={<Department />} />
      <Route path="/events" element={<Events />} />
      <Route path="/events/:eventSlug" element={<Event />} />
      <Route path="/sermons" element={<Sermons />} />
      <Route path="/gallery" element={<Gallery />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/donate" element={<Donate />} />
      <Route path="*" element={<CustomPage />} />
    </Routes>
  );
};

export default AppRoutes;
