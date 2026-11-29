import React, { useState, useEffect, useRef } from 'react';

interface SiteHeaderProps {
  onOpenFriendverse?: () => void;
}

export const SiteHeader: React.FC<SiteHeaderProps> = ({ onOpenFriendverse }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const toggleMenu = () => {
    setMobileMenuOpen((prev) => !prev);
  };

  const closeMenu = () => {
    setMobileMenuOpen(false);
  };

  useEffect(() => {
    if (mobileMenuOpen) {
      const firstLink = menuRef.current?.querySelector('a');
      firstLink?.focus();
    }
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        closeMenu();
        toggleRef.current?.focus();
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (
        mobileMenuOpen &&
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        toggleRef.current &&
        !toggleRef.current.contains(e.target as Node)
      ) {
        closeMenu();
      }
    };

    const handleResize = () => {
      if (window.innerWidth > 900 && mobileMenuOpen) {
        closeMenu();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('click', handleClickOutside);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('click', handleClickOutside);
      window.removeEventListener('resize', handleResize);
    };
  }, [mobileMenuOpen]);

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <a className="brand" href="#top" aria-label="Zenith home">
          <svg className="brand__mark" viewBox="0 0 32 38" aria-hidden="true">
            <path
              d="M16 0l4.6 14.4L32 19l-11.4 4.6L16 38l-4.6-14.4L0 19l11.4-4.6z"
              fill="#fff"
            />
          </svg>
          <span className="brand__name">Zenith</span>
        </a>

        <nav className="nav" aria-label="Primary">
          <a className="nav__link" href="#scene">
            Platform{' '}
            <svg className="nav__chevron" viewBox="0 0 7 4" aria-hidden="true">
              <path d="M0 0L3 3L6 0" fill="none" stroke="currentColor" />
            </svg>
          </a>
          <a className="nav__link" href="#scene">
            Pricing
          </a>
          <a className="nav__link" href="#scene">
            Resources
          </a>
          <a className="nav__link" href="#scene">
            Blog
          </a>
        </nav>

        <div className="header-actions">
          {onOpenFriendverse && (
            <button
              type="button"
              className="button button--friendverse"
              onClick={onOpenFriendverse}
              title="Launch Friendverse 3D simulation"
            >
              <span className="inline-block w-2 h-2 rounded-full bg-[#A6FB89] animate-pulse"></span>
              Friendverse 3D
            </button>
          )}
          <a className="button button--ghost" href="#scene">
            Login
          </a>
          <a className="button button--solid" href="#scene">
            Book a demo
          </a>
        </div>

        <button
          ref={toggleRef}
          className="menu-toggle"
          type="button"
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-menu"
          aria-label={mobileMenuOpen ? 'Close menu' : 'Menu'}
          onClick={toggleMenu}
        >
          <span></span>
          <span></span>
        </button>
      </div>

      <div
        ref={menuRef}
        className="mobile-menu"
        id="mobile-menu"
        hidden={!mobileMenuOpen}
      >
        <a className="mobile-menu__link" href="#scene" onClick={closeMenu}>
          Platform
        </a>
        <a className="mobile-menu__link" href="#scene" onClick={closeMenu}>
          Pricing
        </a>
        <a className="mobile-menu__link" href="#scene" onClick={closeMenu}>
          Resources
        </a>
        <a className="mobile-menu__link" href="#scene" onClick={closeMenu}>
          Blog
        </a>
        <div className="mobile-menu__actions">
          {onOpenFriendverse && (
            <button
              type="button"
              className="button button--friendverse"
              onClick={() => {
                closeMenu();
                onOpenFriendverse();
              }}
            >
              🎮 Launch Friendverse 3D
            </button>
          )}
          <a className="button button--ghost" href="#scene" onClick={closeMenu}>
            Login
          </a>
          <a className="button button--solid" href="#scene" onClick={closeMenu}>
            Book a demo
          </a>
        </div>
      </div>
    </header>
  );
};
