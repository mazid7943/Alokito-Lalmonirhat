import { useCallback, useEffect, useMemo, useState } from 'react';
import { AboutAndFooter } from './components/AboutAndFooter';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { GallerySection } from './components/GallerySection';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { LightboxModal } from './components/LightboxModal';
import { UploadModal, type UploadFormPayload } from './components/UploadModal';
import type { AuthUser, FilterCategory, GalleryPost } from './types';
import {
  apiAddComment,
  apiDeleteComment,
  apiDeletePost,
  apiFetchPosts,
  apiLogin,
  apiLogout,
  apiRegister,
  apiSetupRecovery,
  apiToggleLike,
  apiUploadPost,
} from './utils/api';

export default function App() {
  const [posts, setPosts] = useState<GalleryPost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Auth tokens kept strictly in React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [dashboardModalOpen, setDashboardModalOpen] = useState(false);
  const [uploadNotice, setUploadNotice] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterCategory>('সব');
  const [previewPostId, setPreviewPostId] = useState<string | null>(null);

  const refreshPosts = useCallback(async (token: string | null) => {
    setLoadError('');
    try {
      const fetched = await apiFetchPosts(token);
      setPosts(fetched);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'গ্যালারি লোড করতে সমস্যা হয়েছে।',
      );
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    void refreshPosts(authToken);
  }, [authToken, refreshPosts]);

  // Allow site owner to open Admin Dashboard directly via /admin, /#admin, or Ctrl+Shift+A
  useEffect(() => {
    const checkAdminRoute = () => {
      if (window.location.pathname === '/admin' || window.location.hash === '#admin') {
        setDashboardModalOpen(true);
      }
    };
    checkAdminRoute();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'a') {
        event.preventDefault();
        setDashboardModalOpen(true);
      }
    };

    window.addEventListener('hashchange', checkAdminRoute);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('hashchange', checkAdminRoute);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const activePreviewPost = useMemo(
    () => posts.find((item) => item.id === previewPostId) ?? null,
    [posts, previewPostId],
  );

  const stats = useMemo(() => {
    let photoCount = 0;
    let videoCount = 0;
    let totalLikes = 0;
    for (const post of posts) {
      if (post.mediaType === 'video') {
        videoCount += 1;
      } else {
        photoCount += 1;
      }
      totalLikes += post.likes;
    }
    return {
      totalPosts: posts.length,
      photoCount,
      videoCount,
      totalLikes,
    };
  }, [posts]);

  const scrollToGallery = () => {
    const el = document.getElementById('gallery');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleOpenUploadModal = () => {
    setUploadModalOpen(true);
  };

  const handleOpenDashboardModal = () => {
    setDashboardModalOpen(true);
  };

  const handleLogin = async (email: string, password: string) => {
    const result = await apiLogin({ email, password });
    setAuthToken(result.token);
    setCurrentUser(result.user);
  };

  const handleRegister = async (
    name: string,
    email: string,
    password: string,
    area: string,
    recoveryQuestion: string,
    recoveryAnswer: string,
  ) => {
    const result = await apiRegister({
      name,
      email,
      password,
      area,
      recoveryQuestion,
      recoveryAnswer,
    });
    setAuthToken(result.token);
    setCurrentUser(result.user);
  };

  const handleSetupRecovery = async (
    recoveryQuestion: string,
    recoveryAnswer: string,
  ) => {
    if (!authToken) {
      throw new Error('আগে লগইন করুন।');
    }
    const updatedUser = await apiSetupRecovery(authToken, {
      recoveryQuestion,
      recoveryAnswer,
    });
    setCurrentUser(updatedUser);
  };

  const handleLogout = async () => {
    await apiLogout(authToken);
    setAuthToken(null);
    setCurrentUser(null);
  };

  const handleUploadPost = async (payload: UploadFormPayload) => {
    if (!authToken) {
      throw new Error('ছবি বা ভিডিও আপলোড করতে আগে লগইন করুন।');
    }
    const result = await apiUploadPost(authToken, payload);
    // Posts remain hidden from public gallery until Admin approves
    if (!result.pendingApproval) {
      setPosts((prev) => [result.post, ...prev]);
    }
    setActiveFilter('সব');
    setUploadNotice(
      result.message ||
        'আপনার ছবি/ভিডিওটি জমা দেওয়া হয়েছে। অ্যাডমিন অনুমোদন দেওয়ার পর এটি গ্যালারিতে প্রকাশিত হবে।',
    );
    scrollToGallery();
  };

  const handleToggleLike = async (postId: string) => {
    try {
      const updated = await apiToggleLike(authToken, postId);
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? { ...post, likes: updated.likes, isLiked: updated.isLiked }
            : post,
        ),
      );
    } catch {
      // Ignore transient toggle errors
    }
  };

  const handleAddComment = async (
    postId: string,
    authorName: string,
    text: string,
  ) => {
    const createdComment = await apiAddComment(authToken, postId, authorName, text);
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, comments: [...post.comments, createdComment] }
          : post,
      ),
    );
  };

  const handleDeleteComment = async (postId: string, commentId: string) => {
    try {
      await apiDeleteComment(authToken, postId, commentId);
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? {
                ...post,
                comments: post.comments.filter((c) => c.id !== commentId),
              }
            : post,
        ),
      );
    } catch {
      // Ignore unauthorized delete attempts
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!authToken) {
      return;
    }
    await apiDeletePost(authToken, postId);
    setPosts((prev) => prev.filter((item) => item.id !== postId));
    if (previewPostId === postId) {
      setPreviewPostId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <Header onNavigateUpload={handleOpenUploadModal} />

      <main className="flex-1">
        <Hero
          totalPosts={stats.totalPosts}
          photoCount={stats.photoCount}
          videoCount={stats.videoCount}
          totalLikes={stats.totalLikes}
          onExploreGallery={scrollToGallery}
          onStartUpload={handleOpenUploadModal}
        />

        <GallerySection
          posts={posts}
          loading={loadingPosts}
          loadError={loadError}
          uploadNotice={uploadNotice}
          currentUser={currentUser}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
          onToggleLike={handleToggleLike}
          onAddComment={handleAddComment}
          onDeleteComment={handleDeleteComment}
          onOpenPreview={(post) => setPreviewPostId(post.id)}
          onStartUpload={handleOpenUploadModal}
          onOpenDashboard={handleOpenDashboardModal}
          onLogout={handleLogout}
          onRetryLoad={() => {
            setLoadingPosts(true);
            void refreshPosts(authToken);
          }}
          onDismissNotice={() => setUploadNotice('')}
        />

        <AboutAndFooter
          onOpenUpload={handleOpenUploadModal}
          onOpenDashboard={handleOpenDashboardModal}
        />
      </main>

      <UploadModal
        isOpen={uploadModalOpen}
        user={currentUser}
        onClose={() => setUploadModalOpen(false)}
        onLogin={handleLogin}
        onRegister={handleRegister}
        onSetupRecovery={handleSetupRecovery}
        onLogout={handleLogout}
        onUpload={handleUploadPost}
      />

      <AdminDashboardModal
        isOpen={dashboardModalOpen}
        adminToken={adminToken}
        onAdminTokenChange={setAdminToken}
        onGalleryChanged={() => void refreshPosts(authToken)}
        onClose={() => setDashboardModalOpen(false)}
      />

      <LightboxModal
        post={activePreviewPost}
        currentUser={currentUser}
        onClose={() => setPreviewPostId(null)}
        onToggleLike={handleToggleLike}
        onAddComment={handleAddComment}
        onDeleteComment={handleDeleteComment}
        onDeletePost={handleDeletePost}
      />
    </div>
  );
}
