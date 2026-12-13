import { AlertCircle, CheckCircle2, Film, LogOut, RefreshCw, Shield, Upload } from 'lucide-react';
import type { AuthUser, FilterCategory, GalleryPost } from '../types';
import { toBengaliNumber } from '../utils/bengali';
import { PostCard } from './PostCard';

const FILTER_TABS: FilterCategory[] = [
  'সব',
  'ছবি',
  'ভিডিও',
  'স্থানীয় অনুষ্ঠান',
  'প্রকৃতি ও সংস্কৃতি',
];

interface GallerySectionProps {
  posts: GalleryPost[];
  loading: boolean;
  loadError: string;
  uploadNotice: string;
  currentUser: AuthUser | null;
  activeFilter: FilterCategory;
  onFilterChange: (filter: FilterCategory) => void;
  onToggleLike: (postId: string) => void;
  onAddComment: (postId: string, authorName: string, text: string) => Promise<void>;
  onDeleteComment: (postId: string, commentId: string) => Promise<void>;
  onOpenPreview: (post: GalleryPost) => void;
  onStartUpload: () => void;
  onOpenDashboard: () => void;
  onLogout: () => Promise<void>;
  onRetryLoad: () => void;
  onDismissNotice: () => void;
}

export function filterPostsByCategory(
  posts: GalleryPost[],
  filter: FilterCategory,
): GalleryPost[] {
  if (filter === 'সব') {
    return posts;
  }
  if (filter === 'ছবি') {
    return posts.filter((post) => post.mediaType === 'image' || post.category === 'ছবি');
  }
  if (filter === 'ভিডিও') {
    return posts.filter((post) => post.mediaType === 'video' || post.category === 'ভিডিও');
  }
  return posts.filter((post) => post.category === filter);
}

export function GallerySection({
  posts,
  loading,
  loadError,
  uploadNotice,
  currentUser,
  activeFilter,
  onFilterChange,
  onToggleLike,
  onAddComment,
  onDeleteComment,
  onOpenPreview,
  onStartUpload,
  onOpenDashboard,
  onLogout,
  onRetryLoad,
  onDismissNotice,
}: GallerySectionProps) {
  const filteredPosts = filterPostsByCategory(posts, activeFilter);

  return (
    <section id="gallery" className="py-16 sm:py-20 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Quiet signed-in status bar when authenticated */}
        {currentUser && (
          <div className="mb-8 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="text-slate-700">
              লগইনকৃত অ্যাকাউন্ট:{' '}
              <strong className="font-semibold text-slate-900">{currentUser.name}</strong>
              <span className="mx-2 text-slate-400" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-600">{currentUser.area}</span>
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {currentUser.isOwner && (
                <>
                  <button
                    type="button"
                    onClick={onOpenDashboard}
                    className="inline-flex items-center gap-1.5 text-slate-900 hover:text-teal-800 font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Shield className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                    <span>অ্যাডমিন ড্যাশবোর্ড</span>
                  </button>
                  <span className="text-slate-300" aria-hidden="true">
                    |
                  </span>
                </>
              )}
              <button
                type="button"
                onClick={onStartUpload}
                className="text-teal-800 hover:text-teal-900 font-semibold cursor-pointer whitespace-nowrap"
              >
                + নতুন ছবি/ভিডিও দিন
              </button>
              <span className="text-slate-300" aria-hidden="true">
                |
              </span>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-medium cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>লগআউট</span>
              </button>
            </div>
          </div>
        )}

        {uploadNotice && (
          <div
            role="status"
            className="mb-8 px-4 py-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 text-sm flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <span>{uploadNotice}</span>
            </div>
            <button
              type="button"
              onClick={onDismissNotice}
              className="text-xs font-semibold text-teal-800 hover:underline cursor-pointer shrink-0"
            >
              বন্ধ করুন
            </button>
          </div>
        )}

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl">
            <p className="text-sm font-medium text-teal-800 mb-2">লালমনিরহাট কমিউনিটি গ্যালারি</p>
            <h2
              className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              সবার শেয়ার করা ছবি ও ভিডিও
            </h2>
            <p className="mt-2 text-slate-600 text-base">
              যেকোনো ছবি বা ভিডিওতে ক্লিক করে বড় প্রিভিউ দেখুন, লাইক দিন এবং আপনার মতামত জানান।
            </p>
          </div>

          {/* Interactive segmented filter bar */}
          <div
            role="tablist"
            aria-label="ক্যাটাগরি অনুযায়ী ফিল্টার"
            className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 rounded-xl self-start lg:self-auto"
          >
            {FILTER_TABS.map((tab) => {
              const count = filterPostsByCategory(posts, tab).length;
              const isActive = activeFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onFilterChange(tab)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-700 ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{tab}</span>
                  <span className="ml-1.5 text-slate-400 tabular-nums">
                    {toBengaliNumber(count)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 overflow-hidden bg-white animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-100" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-1/2 bg-slate-100 rounded" />
                  <div className="h-5 w-4/5 bg-slate-100 rounded" />
                  <div className="h-4 w-full bg-slate-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50/70 py-12 px-6 text-center max-w-xl mx-auto"
          >
            <AlertCircle className="w-8 h-8 text-rose-600 mx-auto mb-3" aria-hidden="true" />
            <p className="text-base font-semibold text-rose-900">{loadError}</p>
            <button
              type="button"
              onClick={onRetryLoad}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>আবার চেষ্টা করুন</span>
            </button>
          </div>
        ) : filteredPosts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 items-start">
            {filteredPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUser={currentUser}
                onToggleLike={onToggleLike}
                onAddComment={onAddComment}
                onDeleteComment={onDeleteComment}
                onOpenPreview={onOpenPreview}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 py-16 px-6 text-center max-w-2xl mx-auto">
            <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 text-teal-700 flex items-center justify-center mx-auto mb-4">
              <Film className="w-6 h-6" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              “{activeFilter}” বিভাগে এখনও কোনো পোস্ট নেই
            </h3>
            <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              লগইন করে লালমনিরহাটের এই বিভাগের প্রথম ছবি বা ভিডিওটি আপনিই প্রকাশ করতে পারেন।
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onStartUpload}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>এখনই আপলোড করুন</span>
              </button>
              <button
                type="button"
                onClick={() => onFilterChange('সব')}
                className="px-5 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:border-slate-400 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                সব পোস্ট দেখুন
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
