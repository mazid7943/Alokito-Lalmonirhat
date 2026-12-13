import { useEffect, useState } from 'react';
import {
  Image as ImageIcon,
  MessageCircle,
  Send,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import type { AuthUser, GalleryPost } from '../types';
import { formatBengaliDate, toBengaliNumber } from '../utils/bengali';

interface LightboxModalProps {
  post: GalleryPost | null;
  currentUser: AuthUser | null;
  onClose: () => void;
  onToggleLike: (postId: string) => void;
  onAddComment: (postId: string, authorName: string, text: string) => Promise<void>;
  onDeleteComment: (postId: string, commentId: string) => Promise<void>;
  onDeletePost: (postId: string) => Promise<void>;
}

export function LightboxModal({
  post,
  currentUser,
  onClose,
  onToggleLike,
  onAddComment,
  onDeleteComment,
  onDeletePost,
}: LightboxModalProps) {
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [confirmDeletePost, setConfirmDeletePost] = useState(false);
  const [deletingPost, setDeletingPost] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setConfirmDeletePost(false);
    setDeletingPost(false);
    setImgError(false);
  }, [post?.id]);

  useEffect(() => {
    if (!post) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [post, onClose]);

  if (!post) {
    return null;
  }

  const handleCommentSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanedText = commentText.trim();
    if (!cleanedText || submittingComment) {
      return;
    }
    const finalAuthor = currentUser ? currentUser.name : commentAuthor.trim() || 'অতিথি';
    setSubmittingComment(true);
    try {
      await onAddComment(post.id, finalAuthor, cleanedText);
      setCommentText('');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeletingPost(true);
    try {
      await onDeletePost(post.id);
    } finally {
      setDeletingPost(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-6xl max-h-[92vh] bg-white rounded-2xl overflow-hidden flex flex-col lg:flex-row shadow-2xl"
      >
        {/* Top-right high-contrast close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="প্রিভিউ বন্ধ করুন"
          className="absolute top-3 right-3 z-20 w-10 h-10 rounded-full bg-slate-900/85 text-white hover:bg-slate-900 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Media stage */}
        <div className="lg:w-[60%] bg-slate-950 flex items-center justify-center min-h-[260px] max-h-[46vh] lg:max-h-[92vh] overflow-hidden">
          {post.mediaType === 'video' ? (
            <video
              src={post.mediaUrl}
              controls
              autoPlay
              playsInline
              className="w-full h-full max-h-[46vh] lg:max-h-[92vh] object-contain"
            />
          ) : !imgError ? (
            <img
              src={post.mediaUrl}
              alt={post.title}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full max-h-[46vh] lg:max-h-[92vh] object-contain"
            />
          ) : (
            <div className="p-10 text-center text-slate-300 flex flex-col items-center">
              <ImageIcon className="w-10 h-10 mb-3 text-teal-400" aria-hidden="true" />
              <p className="text-sm">{post.title}</p>
            </div>
          )}
        </div>

        {/* Details, Like & Comment sidebar */}
        <div className="lg:w-[40%] flex flex-col max-h-[46vh] lg:max-h-[92vh] bg-white">
          <div className="p-5 sm:p-6 border-b border-slate-200 overflow-y-auto shrink-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 pr-10">
              <span className="font-medium text-teal-800">{post.category}</span>
              <span aria-hidden="true">·</span>
              <span>{post.area}</span>
              <span aria-hidden="true">·</span>
              <span>{formatBengaliDate(post.createdAt)}</span>
            </div>

            <h2
              id="lightbox-title"
              className="mt-2 text-xl font-bold text-slate-900 leading-snug pr-8"
            >
              {post.title}
            </h2>

            <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{post.description}</p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                শেয়ার করেছেন:{' '}
                <strong className="font-semibold text-slate-800">{post.author}</strong>
              </span>

              {post.canDelete && !confirmDeletePost && (
                <button
                  type="button"
                  onClick={() => setConfirmDeletePost(true)}
                  className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700 font-medium cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>পোস্ট মুছুন</span>
                </button>
              )}
            </div>

            {post.canDelete && confirmDeletePost && (
              <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-3 text-xs">
                <span className="text-rose-900 font-medium">পোস্টটি নিশ্চিতভাবে মুছে ফেলবেন?</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={deletingPost}
                    onClick={() => setConfirmDeletePost(false)}
                    className="px-2.5 py-1 rounded-md bg-white text-slate-700 border border-slate-200 cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="button"
                    disabled={deletingPost}
                    onClick={handleConfirmDelete}
                    className="px-2.5 py-1 rounded-md bg-rose-600 text-white font-semibold hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
                  >
                    {deletingPost ? 'মুছছে...' : 'মুছুন'}
                  </button>
                </div>
              </div>
            )}

            {/* Like & comment counts row */}
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-3">
              <button
                type="button"
                onClick={() => onToggleLike(post.id)}
                aria-pressed={post.isLiked}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-150 cursor-pointer ${
                  post.isLiked
                    ? 'text-blue-700 bg-blue-50 hover:bg-blue-100/80'
                    : 'text-slate-700 bg-slate-100 hover:bg-slate-200/70'
                }`}
              >
                <ThumbsUp
                  className={`w-4 h-4 ${post.isLiked ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
                <span>{post.isLiked ? 'পছন্দ করেছেন' : 'লাইক'}</span>
                <span className="tabular-nums">({toBengaliNumber(post.likes)})</span>
              </button>

              <div className="inline-flex items-center gap-1.5 text-sm text-slate-600 tabular-nums">
                <MessageCircle className="w-4 h-4 text-slate-500" aria-hidden="true" />
                <span>{toBengaliNumber(post.comments.length)}টি কমেন্ট</span>
              </div>
            </div>
          </div>

          {/* Scrollable comments list */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3 bg-slate-50/50">
            {post.comments.length > 0 ? (
              post.comments.map((comment) => (
                <div
                  key={comment.id}
                  className="bg-white border border-slate-200/80 rounded-xl px-4 py-3 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-slate-900 truncate">
                        {comment.author}
                      </span>
                      <span className="text-xs text-slate-400 shrink-0">
                        {formatBengaliDate(comment.createdAt)}
                      </span>
                    </div>
                    {comment.canDelete && (
                      <button
                        type="button"
                        onClick={() => onDeleteComment(post.id, comment.id)}
                        aria-label="কমেন্ট মুছুন"
                        className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-slate-700 leading-relaxed break-words">{comment.text}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500 text-center py-6">
                এখনও কোনো কমেন্ট নেই। নিচ থেকে প্রথম মন্তব্যটি লিখুন।
              </p>
            )}
          </div>

          {/* Comment input footer */}
          <form
            onSubmit={handleCommentSubmit}
            className="p-4 sm:p-5 bg-white border-t border-slate-200 space-y-2.5 shrink-0"
          >
            {currentUser ? (
              <p className="text-xs text-slate-500">
                কমেন্ট করছেন: <span className="font-medium text-slate-700">{currentUser.name}</span>
              </p>
            ) : (
              <input
                type="text"
                value={commentAuthor}
                onChange={(e) => setCommentAuthor(e.target.value)}
                placeholder="আপনার নাম (না দিলে 'অতিথি' দেখাবে)"
                maxLength={50}
                aria-label="কমেন্টকারীর নাম"
                className="w-full px-3.5 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-teal-700 transition-colors"
              />
            )}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="আপনার মন্তব্য লিখুন..."
                maxLength={300}
                aria-label="আপনার মন্তব্য"
                className="flex-1 min-w-0 px-3.5 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-teal-700 transition-colors"
              />
              <button
                type="submit"
                disabled={!commentText.trim() || submittingComment}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>কমেন্ট</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
