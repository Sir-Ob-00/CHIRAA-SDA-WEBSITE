import { Link, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useWebsiteContent } from '../../../content/useWebsiteContent';

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(null);
  const [subDropdownOpen, setSubDropdownOpen] = useState(null);
  const [mobileDropdownOpen, setMobileDropdownOpen] = useState(null);
  const [mobileSubDropdownOpen, setMobileSubDropdownOpen] = useState(null);
  const location = useLocation();

  useEffect(() => {
    const closeDropdowns = () => {
      setDropdownOpen(null);
      setSubDropdownOpen(null);
      setMobileDropdownOpen(null);
      setMobileSubDropdownOpen(null);
    };
    const handleClick = event => {
      // Leave menu controls usable, but dismiss after selecting a link.
      if (!event.target.closest('[data-nav-dropdown]') || event.target.closest('a')) {
        closeDropdowns();
      }
    };
    const handleKeyDown = event => {
      if (event.key === 'Escape') closeDropdowns();
    };
    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const content = useWebsiteContent().navbar;
  const updateMinistryLink = link => ({
    ...link,
    ...(link.path === '/departments/music' ? {
      name: 'Sabbath School/Personal Ministries',
      path: '/departments/sabbath-school',
    } : {}),
    ...(link.dropdown ? { dropdown: link.dropdown.map(updateMinistryLink) } : {}),
    ...(link.subDropdown ? { subDropdown: link.subDropdown.map(updateMinistryLink) } : {}),
  });
  const navLinks = content.links.map(updateMinistryLink);

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-church-blue text-church-text-light shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Church Name */}
          <div className="flex items-center space-x-3">
            <img src={content.logo} alt={`${content.churchName} Logo`} className="h-10 w-10 rounded-full object-contain" />
            <div className="text-church-text-light">
              <p className="text-lg font-bold font-title">{content.churchName}</p>
              <p className="text-xs opacity-90 font-body">{content.subtitle}</p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            {navLinks.map((link, index) => (
              <div key={index} className="relative">
                {link.dropdown ? (
                  <div className="relative" data-nav-dropdown>
                    <button
                      aria-expanded={dropdownOpen === link.name}
                      onClick={() => setDropdownOpen(dropdownOpen === link.name ? null : link.name)}
                      className={`px-3 py-2 rounded-md text-sm font-medium font-button transition-colors duration-200 flex items-center ${
                        isActive(link.path) || location.pathname.startsWith(link.path)
                          ? 'bg-church-gold text-church-text-dark'
                          : 'text-church-text-light hover:bg-church-blue-light hover:text-church-gold'
                      }`}
                    >
                      {link.name}
                      <svg aria-hidden="true" 
                        className={`ml-1 h-4 w-4 transition-transform duration-200 ${
                          dropdownOpen === link.name ? 'rotate-180' : ''
                        }`} 
                        fill="none" 
                        viewBox="0 0 24 24" 
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    
                    {/* Dropdown Menu */}
                    {dropdownOpen === link.name && (
                      <div className="absolute top-full left-0 mt-1 w-56 bg-church-beige-light rounded-md shadow-lg border border-church-beige-dark z-50">
                        <div className="py-1">
                          <Link to={link.path} onClick={() => setDropdownOpen(null)} className="block border-b border-church-beige px-4 py-2 text-sm font-semibold text-church-blue">{content.overviewLabel}</Link>
                          {link.dropdown.map((subLink, subIndex) => (
                            <div key={subIndex} className="relative">
                              {subLink.subDropdown ? (
                                <div
                                  className="relative"
                                  onMouseEnter={() => setSubDropdownOpen(subLink.name)}
                                  onMouseLeave={() => setSubDropdownOpen(null)}
                                >
                                  <button
                                    aria-expanded={subDropdownOpen === subLink.name}
                                    onClick={() => setSubDropdownOpen(subDropdownOpen === subLink.name ? null : subLink.name)}
                                    className="w-full flex items-center justify-between px-4 py-2 text-sm font-body text-church-text-dark hover:bg-church-beige hover:text-church-blue transition-colors duration-200"
                                  >
                                    <span>{subLink.name}</span>
                                    <svg aria-hidden="true" 
                                      className={`ml-1 h-4 w-4 transition-transform duration-200 ${
                                        subDropdownOpen === subLink.name ? 'rotate-90' : ''
                                      }`} 
                                      fill="none" 
                                      viewBox="0 0 24 24" 
                                      stroke="currentColor"
                                    >
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                    </svg>
                                  </button>
                                  
                                  {/* Sub-dropdown Menu */}
                                  {subDropdownOpen === subLink.name && (
                                    <div className="absolute top-0 left-full w-52 bg-church-beige-light rounded-md shadow-lg border border-church-beige-dark z-60">
                                      <div className="py-1">
                                        <Link to={subLink.path} onClick={() => { setSubDropdownOpen(null); setDropdownOpen(null) }} className="block border-b border-church-beige px-4 py-2 text-sm font-semibold text-church-blue">{content.overviewLabel}</Link>
                                        {subLink.subDropdown.map((nestedLink, nestedIndex) => (
                                          <Link
                                            key={nestedIndex}
                                            to={nestedLink.path}
                                            className="block px-4 py-2 text-sm font-body text-church-text-dark hover:bg-church-beige hover:text-church-blue transition-colors duration-200"
                                          >
                                            {nestedLink.name}
                                          </Link>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <Link
                                  to={subLink.path}
                                  className="block px-4 py-2 text-sm font-body text-church-text-dark hover:bg-church-beige hover:text-church-blue transition-colors duration-200"
                                >
                                  {subLink.name}
                                </Link>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <Link
                    to={link.path}
                    className={`flex items-center px-3 py-2 rounded-md text-sm font-medium font-button transition-colors duration-200 ${
                      isActive(link.path)
                        ? 'bg-church-gold text-church-text-dark'
                        : 'text-church-text-light hover:bg-church-blue-light hover:text-church-gold'
                    }`}
                  >
                    {link.name}
                  </Link>
                )}
              </div>
            ))}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-church-text-light hover:text-church-gold focus:outline-none focus:text-church-gold"
            >
              <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {isMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {isMenuOpen && (
          <div className="md:hidden">
            <div className="px-2 pt-2 pb-3 space-y-1 bg-church-blue-dark rounded-lg mt-2">
              {navLinks.map((link, index) => (
                <div key={index}>
                  {link.dropdown ? (
                    <div data-nav-dropdown>
                      <button
                        aria-expanded={mobileDropdownOpen === link.name}
                        onClick={() => setMobileDropdownOpen(mobileDropdownOpen === link.name ? null : link.name)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-base font-medium font-button transition-colors duration-200 ${
                          isActive(link.path) || (link.dropdown && location.pathname.startsWith(link.path))
                            ? 'bg-church-gold text-church-text-dark'
                            : 'text-church-text-light hover:bg-church-blue-light hover:text-church-gold'
                        }`}
                      >
                        <span>{link.name}</span>
                        <svg aria-hidden="true" 
                          className={`h-4 w-4 transition-transform duration-200 ${
                            mobileDropdownOpen === link.name ? 'rotate-180' : ''
                          }`} 
                          fill="none" 
                          viewBox="0 0 24 24" 
                          stroke="currentColor"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                      
                      {/* Mobile Dropdown Items */}
                      {mobileDropdownOpen === link.name && (
                        <div className="ml-4 mt-1 space-y-1">
                          <Link to={link.path} onClick={() => setIsMenuOpen(false)} className="block px-3 py-2 text-sm font-semibold text-church-gold">{content.overviewLabel}</Link>
                          {link.dropdown.map((subLink, subIndex) => (
                            <div key={subIndex}>
                              {subLink.subDropdown ? (
                                <div>
                                  <button
                                    onClick={() => setMobileSubDropdownOpen(mobileSubDropdownOpen === subLink.name ? null : subLink.name)}
                                    className="w-full flex items-center justify-between px-3 py-2 text-sm font-body text-church-text-light opacity-80 hover:opacity-100 hover:text-church-gold transition-colors duration-200"
                                  >
                                    <span>â€¢ {subLink.name}</span>
                                    <svg aria-hidden="true" 
                                      className={`h-3 w-3 transition-transform duration-200 ${
                                        mobileSubDropdownOpen === subLink.name ? 'rotate-180' : ''
                                      }`} 
                                      fill="none" 
                                      viewBox="0 0 24 24" 
                                      stroke="currentColor"
                                    >
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                  </button>
                                  
                                  {mobileSubDropdownOpen === subLink.name && (
                                    <div className="ml-4 space-y-1">
                                      <Link to={subLink.path} onClick={() => setIsMenuOpen(false)} className="block px-3 py-2 text-sm font-semibold text-church-gold">{content.overviewLabel}</Link>
                                      {subLink.subDropdown.map((nestedLink, nestedIndex) => (
                                        <Link
                                          key={nestedIndex}
                                          to={nestedLink.path}
                                          onClick={() => {
                                            setIsMenuOpen(false);
                                            setMobileDropdownOpen(null);
                                            setMobileSubDropdownOpen(null);
                                          }}
                                          className="block px-3 py-2 text-xs font-body text-church-text-light opacity-70 hover:opacity-100 hover:text-church-gold transition-colors duration-200"
                                        >
                                          â—¦ {nestedLink.name}
                                        </Link>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <Link
                                  to={subLink.path}
                                  onClick={() => {
                                    setIsMenuOpen(false);
                                    setMobileDropdownOpen(null);
                                  }}
                                  className="block px-3 py-2 text-sm font-body text-church-text-light opacity-80 hover:opacity-100 hover:text-church-gold transition-colors duration-200"
                                >
                                  â€¢ {subLink.name}
                                </Link>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <Link
                      to={link.path}
                      onClick={() => setIsMenuOpen(false)}
                      className={`block px-3 py-2 rounded-md text-base font-medium font-button transition-colors duration-200 ${
                        isActive(link.path)
                          ? 'bg-church-gold text-church-text-dark'
                          : 'text-church-text-light hover:bg-church-blue-light hover:text-church-gold'
                      }`}
                    >
                      {link.name}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
