const UPAZILAS = [
  {
    name: 'লালমনিরহাট সদর',
    highlight: 'ঐতিহ্যবাহী রেলস্টেশন, পঞ্চগ্রাম ও প্রাচীন স্থাপত্যের প্রাণকেন্দ্র।',
  },
  {
    name: 'হাতীবান্ধা',
    highlight: 'দেশের বৃহত্তম তিস্তা ব্যারাজ ও মনোরম নদীতীরের প্রকৃতি।',
  },
  {
    name: 'পাটগ্রাম',
    highlight: 'বুড়িমারী স্থলবন্দর, দহগ্রাম-আঙ্গরপোতা ও শীতের সরিষা ক্ষেত।',
  },
  {
    name: 'কালীগঞ্জ',
    highlight: 'তুষভান্ডারের ঐতিহ্য, গ্রামীণ মেলা ও প্রাণবন্ত লোকসংস্কৃতি।',
  },
  {
    name: 'আদিতমারী',
    highlight: 'সবুজ কৃষিভূমি, গ্রামীণ জীবনযাত্রা ও শান্ত নদীর জনপদ।',
  },
];

interface AboutAndFooterProps {
  onOpenUpload: () => void;
  onOpenDashboard: () => void;
}

export function AboutAndFooter({ onOpenUpload, onOpenDashboard }: AboutAndFooterProps) {
  return (
    <>
      {/* পরিচিতি সেকশন */}
      <section id="about" className="py-16 sm:py-20 bg-[#F8FAFC] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-5">
              <p className="text-sm font-medium text-teal-800 mb-2">আমাদের পরিচিতি</p>
              <h2
                className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                আলোকিত লালমনিরহাট কেন তৈরি করা হয়েছে
              </h2>
              <p className="mt-4 text-slate-600 text-base leading-relaxed">
                উত্তরবঙ্গের সীমান্তবর্তী জেলা লালমনিরহাটের অপার সৌন্দর্য, ঐতিহাসিক নিদর্শন, স্থানীয়
                উৎসব এবং মানুষের দৈনন্দিন জীবনের ইতিবাচক গল্পগুলো এক জায়গায় সংরক্ষণ করাই এই উদ্যোগের
                মূল লক্ষ্য।
              </p>
              <p className="mt-3.5 text-slate-600 text-base leading-relaxed">
                কমিউনিটির মান ও নিরাপত্তা বজায় রাখতে নিবন্ধিত সদস্যরা লগইন করে ছবি ও ভিডিও জমা দিতে
                পারেন এবং অ্যাডমিন অনুমোদনের পর তা মূল গ্যালারিতে প্রকাশিত হয়।
              </p>
            </div>

            <div className="lg:col-span-7">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">
                লালমনিরহাটের পাঁচটি উপজেলার চিত্র ও ঐতিহ্য
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {UPAZILAS.map((upazila, index) => (
                  <div
                    key={upazila.name}
                    className={`bg-white rounded-xl border border-slate-200 p-5 ${
                      index === UPAZILAS.length - 1 ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <p className="text-base font-bold text-slate-900">{upazila.name}</p>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                      {upazila.highlight}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ফুটার */}
      <footer className="bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-slate-200">
            <div className="md:col-span-6 max-w-md">
              <a
                href="#home"
                className="inline-flex items-center gap-2 text-slate-900 font-bold text-lg tracking-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 28 28"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect width="28" height="28" rx="7" fill="#0F766E" />
                  <circle cx="14" cy="11.5" r="4" fill="#FDE68A" />
                  <path
                    d="M5.5 19.5C8 17.5 10.5 17.5 13 19.5C15.5 21.5 18 21.5 22.5 18.5"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                <span>আলোকিত লালমনিরহাট</span>
              </a>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                লালমনিরহাটের প্রকৃতি, সংস্কৃতি, ঐতিহ্য এবং স্থানীয় অনুষ্ঠানের ছবি ও ভিডিও সবার মাঝে
                ছড়িয়ে দেওয়ার জন্য নির্মিত একটি পরিচ্ছন্ন বাংলা কমিউনিটি প্ল্যাটফর্ম।
              </p>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-sm font-bold text-slate-900 mb-3">কুইক লিংক</h3>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>
                  <a href="#home" className="hover:text-teal-800 transition-colors">
                    হোম
                  </a>
                </li>
                <li>
                  <a href="#gallery" className="hover:text-teal-800 transition-colors">
                    গ্যালারি
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenUpload}
                    className="hover:text-teal-800 transition-colors cursor-pointer"
                  >
                    ছবি/ভিডিও আপলোড
                  </button>
                </li>
                <li>
                  <a href="#about" className="hover:text-teal-800 transition-colors">
                    পরিচিতি
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-sm font-bold text-slate-900 mb-3">বিভাগসমূহ</h3>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>ছবি ও ফটোগ্রাফি</li>
                <li>ভিডিও ক্লিপ</li>
                <li>স্থানীয় অনুষ্ঠান</li>
                <li>প্রকৃতি ও সংস্কৃতি</li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-slate-500">
            <p onDoubleClick={onOpenDashboard} className="select-none">
              © ২০২৬ আলোকিত লালমনিরহাট। সর্বস্বত্ব সংরক্ষিত।
            </p>
            <p>তিস্তা পাড়ের জেলা লালমনিরহাটের মানুষের জন্য ভালোবাসায় নির্মিত।</p>
          </div>
        </div>
      </footer>
    </>
  );
}
