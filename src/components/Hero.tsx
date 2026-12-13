import { useState } from 'react';
import { ArrowDown, Image as ImageIcon, Upload } from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/initialPosts';
import { toBengaliNumber } from '../utils/bengali';

interface HeroProps {
  totalPosts: number;
  photoCount: number;
  videoCount: number;
  totalLikes: number;
  onExploreGallery: () => void;
  onStartUpload: () => void;
}

export function Hero({
  totalPosts,
  photoCount,
  videoCount,
  totalLikes,
  onExploreGallery,
  onStartUpload,
}: HeroProps) {
  const [heroImgError, setHeroImgError] = useState(false);

  return (
    <section id="home" className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        {/* 2-column balanced editorial hero split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-teal-800 tracking-normal mb-3">
              লালমনিরহাট জেলার কমিউনিটি ফটো ও ভিডিও আর্কাইভ
            </p>
            <h1
              className="text-3xl sm:text-4xl lg:text-[2.85rem] font-bold text-slate-900 leading-[1.2] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              লালমনিরহাটের আলো, প্রকৃতি ও মানুষের গল্প
            </h1>
            <p className="mt-5 text-base sm:text-[17px] text-slate-600 leading-relaxed max-w-xl">
              তিস্তার পাড়, গ্রামীণ মেলা, ঐতিহাসিক স্থাপনা আর দৈনন্দিন জীবনের সুন্দর মুহূর্তগুলো সবার সাথে
              ভাগ করে নেওয়ার বাংলা কমিউনিটি প্ল্যাটফর্ম। অ্যাকাউন্টে লগইন করে সরাসরি আপনার ছবি ও ভিডিও
              প্রকাশ করুন এবং সবার পোস্টে লাইক-কমেন্ট করুন।
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onExploreGallery}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm sm:text-base font-semibold text-white bg-teal-700 hover:bg-teal-800 active:scale-[0.98] rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                <span>গ্যালারি দেখুন</span>
                <ArrowDown className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onStartUpload}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm sm:text-base font-semibold text-slate-800 bg-white border border-slate-300 hover:border-teal-700 hover:text-teal-800 active:scale-[0.98] rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>ছবি বা ভিডিও আপলোড করুন</span>
              </button>
            </div>
          </div>

          {/* Right visual frame matching left height */}
          <div className="lg:col-span-6">
            <div className="relative w-full h-72 sm:h-88 lg:h-full lg:min-h-[380px] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
              {!heroImgError ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt="তিস্তা ব্যারাজ ও লালমনিরহাটের ভোরের নদী"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-teal-900 to-slate-800 text-white p-6 text-center">
                  <ImageIcon className="w-10 h-10 text-teal-200 mb-3" aria-hidden="true" />
                  <p className="font-semibold text-lg">তিস্তা ব্যারাজ, লালমনিরহাট</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-5 sm:p-6">
                <p className="text-sm font-medium text-white">
                  তিস্তা ব্যারাজ ও নদীতীর · হাতীবান্ধা, লালমনিরহাট
                </p>
                <p className="text-xs text-slate-200 mt-0.5">
                  আলোকিত লালমনিরহাট কমিউনিটি সংগ্রহ
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width community metrics strip below split */}
        <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          <div>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
              {toBengaliNumber(totalPosts)}
            </p>
            <p className="text-sm text-slate-600 mt-1">মোট প্রকাশিত মুহূর্ত</p>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
              {toBengaliNumber(photoCount)} / {toBengaliNumber(videoCount)}
            </p>
            <p className="text-sm text-slate-600 mt-1">সংগৃহীত ছবি ও ভিডিও</p>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
              {toBengaliNumber(totalLikes)}
            </p>
            <p className="text-sm text-slate-600 mt-1">কমিউনিটির মোট লাইক</p>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
              {toBengaliNumber(5)}টি উপজেলা
            </p>
            <p className="text-sm text-slate-600 mt-1">সদর · আদিতমারী · কালীগঞ্জ · হাতীবান্ধা · পাটগ্রাম</p>
          </div>
        </div>
      </div>
    </section>
  );
}
