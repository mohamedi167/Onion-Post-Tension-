import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Language, SiteContent } from '../data/content';

interface TopBarProps {
  lang: Language;
  content: SiteContent;
  scrolledPastHero: boolean;
  onToggleLang: () => void;
  onNavigate: (sectionId: string) => void;
}

export function TopBar({
  lang,
  content,
  scrolledPastHero,
  onToggleLang,
  onNavigate,
}: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { id: 'pt-slab', label: content.nav.ptSlab },
    { id: 'services', label: content.nav.services },
    { id: 'projects', label: content.nav.projects },
    { id: 'process', label: content.nav.process },
    { id: 'contact', label: content.nav.contact },
  ];

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-colors duration-300 ${
        scrolledPastHero
          ? 'bg-[#0D0A0F]/92 border-b border-amber-500/15'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark (leaves clear space for floating flying logo) */}
        <a
          href="#hero"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('hero');
          }}
          className="flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
        >
          <span
            className={`w-9 h-9 flex items-center justify-center shrink-0 transition-opacity duration-200 ${
              scrolledPastHero ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <img
              src="/assets/aistudio/ONION-LOGO-V21-1_db486086.png"
              alt="Onion Post Tension Solution logo"
              className="w-full h-full object-contain onion-logo-illuminated"
              referrerPolicy="no-referrer"
            />
          </span>
          <span
            className={`font-display text-base sm:text-lg font-bold tracking-tight text-[#FAF5EF] whitespace-nowrap shrink-0 transition-opacity duration-200 ${
              scrolledPastHero ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            {content.brandShort}
          </span>
        </a>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#D6C6BA]"
        >
          {links.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(link.id);
              }}
              className="hover:text-amber-300 transition-colors duration-150 whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-amber-400 open-text-scrim focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-sm"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Language Switch Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            className="min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold text-[#FAF5EF] bg-[#1B1316]/90 hover:bg-[#27191C] border border-amber-500/30 hover:border-amber-400 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            aria-label={lang === 'en' ? 'Switch language to Arabic' : 'التبديل إلى اللغة الإنجليزية'}
          >
            {content.langToggle}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center text-[#FAF5EF] hover:text-amber-300 border border-amber-500/25 rounded-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile"
          className="lg:hidden bg-[#120D14]/96 border-b border-amber-500/20 px-4 py-4 flex flex-col gap-2"
        >
          {links.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(link.id);
              }}
              className="py-2.5 px-3 text-sm font-medium text-[#EFE4DA] hover:text-amber-300 hover:bg-white/5 rounded-md transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
