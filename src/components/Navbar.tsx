import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { SITE_CONTENT, type SectionId } from '../data/content';

interface NavbarProps {
  activeSection: SectionId;
  onNavigate: (sectionId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeSection, onNavigate }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 48);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const handleLinkClick = (id: string) => {
    setMobileMenuOpen(false);
    onNavigate(id);
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-out ${
          isScrolled
            ? 'bg-[#171C25]/92 backdrop-blur-md border-b border-[#C9C2B5]/15'
            : 'bg-gradient-to-b from-[#171C25]/75 via-[#171C25]/30 to-transparent border-b border-transparent'
        }`}
      >
        <div className="editorial-container flex items-center justify-between gap-8 h-14 md:h-16">
          {/* Left: Owner Name */}
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('hero');
            }}
            className="font-serif text-xl md:text-2xl font-medium tracking-tight text-[#F2EEE5] whitespace-nowrap shrink-0 transition-opacity duration-200 hover:opacity-80"
          >
            {SITE_CONTENT.owner.fullName}
          </a>

          {/* Right: Minimal 4-Item Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 lg:gap-9"
          >
            {SITE_CONTENT.navigation.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.id);
                  }}
                  aria-current={isActive ? 'location' : undefined}
                  className={`relative py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] whitespace-nowrap shrink-0 transition-colors duration-200 ${
                    isActive
                      ? 'text-[#F2EEE5] font-medium'
                      : 'text-[#C9C2B5]/80 hover:text-[#F2EEE5]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#B87950]"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-editorial-menu"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 -mr-2 text-[#F2EEE5] hover:text-[#B87950] transition-colors"
          >
            {mobileMenuOpen ? <X size={20} strokeWidth={1.5} /> : <Menu size={20} strokeWidth={1.5} />}
          </button>
        </div>
      </header>

      {/* Mobile Compact Editorial Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-editorial-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-40 bg-[#171C25] text-[#F2EEE5] pt-20 pb-10 flex flex-col justify-between md:hidden"
          >
            <div className="editorial-container flex-1 flex flex-col justify-center">
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#B87950] mb-6">
                {SITE_CONTENT.microcopy.navigationLabel}
              </p>
              <nav
                aria-label="Mobile navigation"
                className="divide-y divide-[#C9C2B5]/15 border-y border-[#C9C2B5]/15"
              >
                {SITE_CONTENT.navigation.map((item, idx) => {
                  const isActive = activeSection === item.id;
                  return (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        handleLinkClick(item.id);
                      }}
                      className="flex items-center justify-between py-4 min-h-[56px] group"
                    >
                      <div className="flex items-baseline gap-4">
                        <span className="font-mono text-xs text-[#85866A] tabular-nums">
                          0{idx + 1}
                        </span>
                        <span
                          className={`font-serif text-3xl transition-colors ${
                            isActive
                              ? 'text-[#F2EEE5] italic'
                              : 'text-[#C9C2B5] group-hover:text-[#F2EEE5]'
                          }`}
                        >
                          {item.label}
                        </span>
                      </div>
                      <ArrowUpRight
                        size={18}
                        strokeWidth={1.5}
                        className={`transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                          isActive ? 'text-[#B87950]' : 'text-[#C9C2B5]/60'
                        }`}
                      />
                    </a>
                  );
                })}
              </nav>
            </div>

            <div className="editorial-container flex items-center justify-between text-xs font-mono text-[#C9C2B5]/70">
              <span>{SITE_CONTENT.owner.fullName}</span>
              <span>{new Date().getFullYear()}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
