import { useState } from 'react';
import { Menu, Plus, X } from 'lucide-react';

interface HeaderProps {
  onNavigateUpload: () => void;
}

const NAV_ITEMS = [
  { label: 'হোম', href: '#home' },
  { label: 'গ্যালারি', href: '#gallery' },
  { label: 'আপলোড', href: '#upload' },
  { label: 'পরিচিতি', href: '#about' },
];

export function Header({ onNavigateUpload }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleUploadClick = () => {
    setMobileMenuOpen(false);
    onNavigateUpload();
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand mark (single line, no descriptor/pill) */}
        <a
          href="#home"
          className="inline-flex items-center gap-2.5 text-slate-900 font-bold text-lg sm:text-xl tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 rounded-md"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="28" height="28" rx="7" fill="#0F766E" />
            <circle cx="14" cy="11.5" r="4" fill="#FDE68A" />
            <path
              d="M5.5 19.5C8 17.5 10.5 17.5 13 19.5C15.5 21.5 18 21.5 22.5 18.5"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M8.5 22.5C10.8 21.2 13.2 21.2 15.5 22.5C17.2 23.4 18.8 23.4 20.5 22.5"
              stroke="#99F6E4"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
          <span>আলোকিত লালমনিরহাট</span>
        </a>

        {/* Zone 2: Primary navigation links (clean single-line typography) */}
        <nav
          aria-label="প্রধান নেভিগেশন"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          {NAV_ITEMS.map((item) =>
            item.href === '#upload' ? (
              <button
                key={item.href}
                type="button"
                onClick={handleUploadClick}
                className="py-1 whitespace-nowrap shrink-0 hover:text-teal-800 transition-colors duration-150 border-b-2 border-transparent hover:border-teal-700 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
              >
                {item.label}
              </button>
            ) : (
              <a
                key={item.href}
                href={item.href}
                className="py-1 whitespace-nowrap shrink-0 hover:text-teal-800 transition-colors duration-150 border-b-2 border-transparent hover:border-teal-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
              >
                {item.label}
              </a>
            ),
          )}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleUploadClick}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 active:scale-[0.98] rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>ছবি/ভিডিও দিন</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'মেনু বন্ধ করুন' : 'মেনু খুলুন'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          <nav aria-label="মোবাইল নেভিগেশন" className="flex flex-col space-y-1">
            {NAV_ITEMS.map((item) =>
              item.href === '#upload' ? (
                <button
                  key={item.href}
                  type="button"
                  onClick={handleUploadClick}
                  className="text-left px-3 py-2.5 text-base font-medium text-slate-700 hover:text-teal-800 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 text-base font-medium text-slate-700 hover:text-teal-800 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  {item.label}
                </a>
              ),
            )}
          </nav>
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleUploadClick}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>ছবি/ভিডিও দিন</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
