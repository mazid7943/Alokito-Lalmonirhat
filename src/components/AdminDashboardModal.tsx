import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  EyeOff,
  Film,
  Image as ImageIcon,
  LogOut,
  MessageCircle,
  RefreshCw,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import type { AdminPost, AdminStats, PostStatus } from '../types';
import {
  apiAdminDeleteComment,
  apiAdminDeletePost,
  apiAdminFetchPosts,
  apiAdminLogin,
  apiAdminLogout,
  apiAdminSetup,
  apiAdminStatus,
  apiAdminUpdateStatus,
} from '../utils/api';
import { formatBengaliDate, toBengaliNumber } from '../utils/bengali';

type DashboardFilter = 'pending' | 'approved' | 'rejected' | 'all';

interface AdminDashboardModalProps {
  isOpen: boolean;
  adminToken: string | null;
  onAdminTokenChange: (token: string | null) => void;
  onGalleryChanged: () => void;
  onClose: () => void;
}

const STATUS_LABELS: Record<PostStatus, string> = {
  pending: 'অনুমোদনের অপেক্ষায়',
  approved: 'প্রকাশিত',
  rejected: 'বাতিল / লুকানো',
};

export function AdminDashboardModal({
  isOpen,
  adminToken,
  onAdminTokenChange,
  onGalleryChanged,
  onClose,
}: AdminDashboardModalProps) {
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [stats, setStats] = useState<AdminStats>({
    pendingCount: 0,
    approvedCount: 0,
    rejectedCount: 0,
    totalUsers: 0,
    totalComments: 0,
  });
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [dashboardError, setDashboardError] = useState('');
  const [activeTab, setActiveTab] = useState<DashboardFilter>('pending');
  const [busyPostId, setBusyPostId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [expandedCommentsId, setExpandedCommentsId] = useState<string | null>(null);
  const [previewPost, setPreviewPost] = useState<AdminPost | null>(null);

  const loadDashboard = useCallback(
    async (token: string) => {
      setLoadingPosts(true);
      setDashboardError('');
      try {
        const data = await apiAdminFetchPosts(token);
        setPosts(data.posts);
        setStats(data.stats);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'ড্যাশবোর্ড লোড করা যায়নি।';
        setDashboardError(msg);
        if (msg.includes('সেশনের মেয়াদ') || msg.includes('অনুমোদন প্রয়োজন')) {
          onAdminTokenChange(null);
        }
      } finally {
        setLoadingPosts(false);
      }
    },
    [onAdminTokenChange],
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (previewPost) {
          setPreviewPost(null);
        } else {
          onClose();
        }
      }
    };
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, previewPost]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    if (adminToken) {
      void loadDashboard(adminToken);
      return;
    }
    setCheckingStatus(true);
    setAuthError('');
    apiAdminStatus()
      .then((res) => setConfigured(res.configured))
      .catch(() => setConfigured(true))
      .finally(() => setCheckingStatus(false));
  }, [isOpen, adminToken, loadDashboard]);

  if (!isOpen) {
    return null;
  }

  const handleAuthSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError('');

    if (password.length < 6) {
      setAuthError('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      return;
    }
    if (!configured && password !== confirmPassword) {
      setAuthError('দুটি পাসওয়ার্ড এক হয়নি। আবার মিলিয়ে দেখুন।');
      return;
    }

    setAuthSubmitting(true);
    try {
      const result = configured
        ? await apiAdminLogin(password)
        : await apiAdminSetup(password);
      setPassword('');
      setConfirmPassword('');
      setConfigured(true);
      onAdminTokenChange(result.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'প্রবেশ করতে সমস্যা হয়েছে।');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAdminLogout = async () => {
    await apiAdminLogout(adminToken);
    onAdminTokenChange(null);
    setPosts([]);
    setPreviewPost(null);
  };

  const handleUpdateStatus = async (postId: string, nextStatus: PostStatus) => {
    if (!adminToken) return;
    setBusyPostId(postId);
    setDashboardError('');
    try {
      await apiAdminUpdateStatus(adminToken, postId, nextStatus);
      await loadDashboard(adminToken);
      onGalleryChanged();
    } catch (err) {
      setDashboardError(err instanceof Error ? err.message : 'স্ট্যাটাস আপডেট করা যায়নি।');
    } finally {
      setBusyPostId(null);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!adminToken) return;
    setBusyPostId(postId);
    setDashboardError('');
    try {
      await apiAdminDeletePost(adminToken, postId);
      setConfirmDeleteId(null);
      if (previewPost?.id === postId) {
        setPreviewPost(null);
      }
      await loadDashboard(adminToken);
      onGalleryChanged();
    } catch (err) {
      setDashboardError(err instanceof Error ? err.message : 'পোস্ট ডিলিট করা যায়নি।');
    } finally {
      setBusyPostId(null);
    }
  };

  const handleDeleteComment = async (postId: string, commentId: string) => {
    if (!adminToken) return;
    setDashboardError('');
    try {
      await apiAdminDeleteComment(adminToken, postId, commentId);
      await loadDashboard(adminToken);
      onGalleryChanged();
    } catch (err) {
      setDashboardError(err instanceof Error ? err.message : 'কমেন্ট ডিলিট করা যায়নি।');
    }
  };

  const filteredPosts =
    activeTab === 'all' ? posts : posts.filter((item) => item.status === activeTab);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-dashboard-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-auto flex flex-col ${
          adminToken ? 'max-w-6xl max-h-[92vh]' : 'max-w-md'
        }`}
      >
        {/* Top bar */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Shield className="w-5 h-5 text-teal-700 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="admin-dashboard-title"
                className="text-lg sm:text-xl font-bold text-slate-900 truncate"
              >
                অ্যাডমিন ড্যাশবোর্ড
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {adminToken
                  ? 'ছবি ও ভিডিও অনুমোদন (পারমিশন), বাতিল এবং ডিলিট নিয়ন্ত্রণ প্যানেল'
                  : configured
                    ? 'সাইটের মালিক হিসেবে ড্যাশবোর্ডে প্রবেশ করুন'
                    : 'প্রথমবার অ্যাডমিন পাসওয়ার্ড সেটআপ করুন'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {adminToken && (
              <>
                <button
                  type="button"
                  onClick={() => void loadDashboard(adminToken)}
                  disabled={loadingPosts}
                  aria-label="তালিকা রিফ্রেশ করুন"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loadingPosts ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">রিফ্রেশ</span>
                </button>
                <button
                  type="button"
                  onClick={handleAdminLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>লগআউট</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="ড্যাশবোর্ড বন্ধ করুন"
              className="w-9 h-9 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Auth screen or Full Dashboard */}
        {!adminToken ? (
          <div className="p-6 space-y-5">
            {checkingStatus ? (
              <p className="text-sm text-slate-500 text-center py-6">যাচাই করা হচ্ছে...</p>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-4">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {configured
                    ? 'আপনার অ্যাডমিন পাসওয়ার্ড দিয়ে ড্যাশবোর্ডে প্রবেশ করুন। এখান থেকে নতুন আপলোড অনুমোদন (পারমিশন) ও যেকোনো পোস্ট বা কমেন্ট ডিলিট করতে পারবেন।'
                    : 'এই সাইটের মালিক হিসেবে প্রথমবার আপনার গোপন অ্যাডমিন পাসওয়ার্ড সেট করুন। একবার সেট করার পর এই পাসওয়ার্ড ছাড়া কেউ ড্যাশবোর্ডে ঢুকতে পারবে না।'}
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-semibold text-slate-800 mb-1"
                  >
                    {configured ? 'অ্যাডমিন পাসওয়ার্ড' : 'নতুন অ্যাডমিন পাসওয়ার্ড'}{' '}
                    <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete={configured ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="কমপক্ষে ৬ অক্ষরের গোপন পাসওয়ার্ড"
                    maxLength={128}
                    className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>

                {!configured && (
                  <div>
                    <label
                      htmlFor="admin-confirm-password"
                      className="block text-sm font-semibold text-slate-800 mb-1"
                    >
                      পাসওয়ার্ড নিশ্চিত করুন <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="admin-confirm-password"
                      type="password"
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="অ্যাডমিন পাসওয়ার্ড আবার লিখুন"
                      maxLength={128}
                      className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                    />
                  </div>
                )}

                {authError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{authError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-3 px-5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                >
                  {authSubmitting
                    ? 'যাচাই হচ্ছে...'
                    : configured
                      ? 'ড্যাশবোর্ডে প্রবেশ করুন'
                      : 'পাসওয়ার্ড সেট করে ড্যাশবোর্ড খুলুন'}
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 bg-[#F8FAFC]">
            {/* KPI summary row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <p className="text-xs text-slate-500">অনুমোদনের অপেক্ষায়</p>
                <p className="mt-1 text-2xl font-bold text-amber-700 tabular-nums">
                  {toBengaliNumber(stats.pendingCount)}
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <p className="text-xs text-slate-500">গ্যালারিতে প্রকাশিত</p>
                <p className="mt-1 text-2xl font-bold text-teal-800 tabular-nums">
                  {toBengaliNumber(stats.approvedCount)}
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <p className="text-xs text-slate-500">বাতিল / লুকানো</p>
                <p className="mt-1 text-2xl font-bold text-slate-700 tabular-nums">
                  {toBengaliNumber(stats.rejectedCount)}
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <p className="text-xs text-slate-500">নিবন্ধিত সদস্য ও কমেন্ট</p>
                <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                  {toBengaliNumber(stats.totalUsers)} / {toBengaliNumber(stats.totalComments)}
                </p>
              </div>
            </div>

            {dashboardError && (
              <div
                role="alert"
                className="flex items-center gap-2 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{dashboardError}</span>
              </div>
            )}

            {/* Filter tabs */}
            <div
              role="tablist"
              aria-label="পোস্টের অবস্থা অনুযায়ী ফিল্টার"
              className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-200/70 rounded-xl w-fit"
            >
              {(
                [
                  { id: 'pending', label: 'অনুমোদনের অপেক্ষায়', count: stats.pendingCount },
                  { id: 'approved', label: 'প্রকাশিত', count: stats.approvedCount },
                  { id: 'rejected', label: 'বাতিল / লুকানো', count: stats.rejectedCount },
                  { id: 'all', label: 'সব পোস্ট', count: posts.length },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-white text-slate-900 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="ml-1.5 text-slate-400 tabular-nums">
                    {toBengaliNumber(tab.count)}
                  </span>
                </button>
              ))}
            </div>

            {/* Post moderation list */}
            {loadingPosts && posts.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-12">তালিকা লোড হচ্ছে...</p>
            ) : filteredPosts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 py-14 px-6 text-center">
                <p className="text-base font-semibold text-slate-800">
                  {activeTab === 'pending'
                    ? 'এই মুহূর্তে অনুমোদনের অপেক্ষায় কোনো নতুন পোস্ট নেই।'
                    : 'এই তালিকায় কোনো পোস্ট পাওয়া যায়নি।'}
                </p>
                <p className="mt-1.5 text-sm text-slate-500">
                  কেউ নতুন ছবি বা ভিডিও আপলোড করলে সেটি প্রথমে এখানে অনুমোদনের জন্য জমা হবে।
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredPosts.map((post) => {
                  const isBusy = busyPostId === post.id;
                  const commentsExpanded = expandedCommentsId === post.id;

                  return (
                    <div
                      key={post.id}
                      className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5"
                    >
                      <div className="flex flex-col md:flex-row gap-5">
                        {/* Clickable media thumbnail */}
                        <button
                          type="button"
                          onClick={() => setPreviewPost(post)}
                          aria-label={`${post.title} — বড় প্রিভিউ দেখুন`}
                          className="relative w-full md:w-52 h-40 rounded-xl overflow-hidden bg-slate-950 shrink-0 cursor-pointer group"
                        >
                          {post.mediaType === 'video' ? (
                            <>
                              <video
                                src={post.mediaUrl}
                                muted
                                playsInline
                                preload="metadata"
                                className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                              />
                              <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/75 text-[11px] font-medium text-white">
                                <Film className="w-3 h-3" aria-hidden="true" />
                                <span>ভিডিও দেখুন</span>
                              </span>
                            </>
                          ) : (
                            <>
                              <img
                                src={post.mediaUrl}
                                alt={post.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                              />
                              <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/70 text-[11px] font-medium text-white">
                                <ImageIcon className="w-3 h-3" aria-hidden="true" />
                                <span>বড় করে দেখুন</span>
                              </span>
                            </>
                          )}
                        </button>

                        {/* Details & Moderation Actions */}
                        <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
                          <div>
                            {/* Quiet unboxed status + metadata line */}
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                              <span
                                className={`font-semibold ${
                                  post.status === 'pending'
                                    ? 'text-amber-700'
                                    : post.status === 'approved'
                                      ? 'text-teal-800'
                                      : 'text-rose-700'
                                }`}
                              >
                                {STATUS_LABELS[post.status]}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{post.category}</span>
                              <span aria-hidden="true">·</span>
                              <span>{post.area}</span>
                              <span aria-hidden="true">·</span>
                              <span>{formatBengaliDate(post.createdAt)}</span>
                            </div>

                            <h3 className="mt-1.5 text-base sm:text-lg font-bold text-slate-900">
                              {post.title}
                            </h3>
                            <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                              {post.description}
                            </p>
                            <p className="mt-2 text-xs text-slate-500">
                              আপলোড করেছেন:{' '}
                              <strong className="font-semibold text-slate-800">{post.author}</strong>
                              <span className="mx-2" aria-hidden="true">
                                ·
                              </span>
                              লাইক: {toBengaliNumber(post.likes)} · কমেন্ট:{' '}
                              {toBengaliNumber(post.comments.length)}
                            </p>
                          </div>

                          {/* Moderation Action Buttons */}
                          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                            <div className="flex flex-wrap items-center gap-2">
                              {post.status !== 'approved' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleUpdateStatus(post.id, 'approved')}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-55 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                                >
                                  <Check className="w-4 h-4" aria-hidden="true" />
                                  <span>অনুমোদন দিন (গ্যালারিতে যুক্ত করুন)</span>
                                </button>
                              )}

                              {post.status !== 'rejected' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleUpdateStatus(post.id, 'rejected')}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-55 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                                >
                                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                                  <span>
                                    {post.status === 'approved' ? 'গ্যালারি থেকে লুকান' : 'বাতিল করুন'}
                                  </span>
                                </button>
                              )}

                              {post.comments.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedCommentsId(commentsExpanded ? null : post.id)
                                  }
                                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                                >
                                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                                  <span>
                                    কমেন্ট ({toBengaliNumber(post.comments.length)})
                                  </span>
                                </button>
                              )}
                            </div>

                            {/* Delete post with inline confirmation */}
                            {confirmDeleteId === post.id ? (
                              <div className="flex items-center gap-2 text-xs">
                                <span className="text-rose-800 font-medium">স্থায়ীভাবে মুছবেন?</span>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-medium cursor-pointer"
                                >
                                  না
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleDeletePost(post.id)}
                                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 cursor-pointer"
                                >
                                  হ্যাঁ, ডিলিট করুন
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(post.id)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                                <span>ডিলিট করুন</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Expandable comment moderation */}
                      {commentsExpanded && post.comments.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
                          <p className="text-xs font-semibold text-slate-700">
                            এই পোস্টের কমেন্টসমূহ (মডারেশন):
                          </p>
                          <ul className="space-y-2">
                            {post.comments.map((cmt) => (
                              <li
                                key={cmt.id}
                                className="flex items-start justify-between gap-3 bg-slate-50 rounded-xl px-3.5 py-2.5 text-sm"
                              >
                                <div className="min-w-0">
                                  <span className="font-semibold text-slate-900">{cmt.author}</span>
                                  <span className="mx-2 text-xs text-slate-400">
                                    {formatBengaliDate(cmt.createdAt)}
                                  </span>
                                  <p className="text-slate-700 mt-0.5 break-words">{cmt.text}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteComment(post.id, cmt.id)}
                                  aria-label="কমেন্ট ডিলিট করুন"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 rounded-md shrink-0 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>মুছুন</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Full media inspector overlay inside dashboard */}
        {previewPost && (
          <div
            onClick={() => setPreviewPost(null)}
            className="fixed inset-0 z-60 bg-slate-950/90 flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-slate-900 rounded-2xl overflow-hidden border border-slate-700"
            >
              <button
                type="button"
                onClick={() => setPreviewPost(null)}
                aria-label="প্রিভিউ বন্ধ করুন"
                className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/75 text-white hover:bg-black flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
              <div className="bg-black flex items-center justify-center max-h-[72vh]">
                {previewPost.mediaType === 'video' ? (
                  <video
                    src={previewPost.mediaUrl}
                    controls
                    autoPlay
                    playsInline
                    className="w-full max-h-[72vh] object-contain"
                  />
                ) : (
                  <img
                    src={previewPost.mediaUrl}
                    alt={previewPost.title}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-[72vh] object-contain"
                  />
                )}
              </div>
              <div className="p-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm">{previewPost.title}</p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {previewPost.author} · {previewPost.area} · {STATUS_LABELS[previewPost.status]}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {previewPost.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => {
                        void handleUpdateStatus(previewPost.id, 'approved');
                        setPreviewPost(null);
                      }}
                      className="px-3.5 py-1.5 text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white rounded-lg cursor-pointer"
                    >
                      অনুমোদন দিন
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDeletePost(previewPost.id)}
                    className="px-3.5 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded-lg cursor-pointer"
                  >
                    ডিলিট করুন
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
