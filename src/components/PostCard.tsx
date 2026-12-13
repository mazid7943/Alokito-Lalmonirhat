import { useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Maximize2,
  MessageCircle,
  Play,
  Send,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import type { AuthUser, GalleryPost } from '../types';
import { formatBengaliDate, toBengaliNumber } from '../utils/bengali';

interface PostCardProps {
  post: GalleryPost;
  currentUser: AuthUser | null;
  onToggleLike: (postId: string) => void;
  onAddComment: (postId: string, authorName: string, text: string) => Promise<void>;
  onDeleteComment: (postId: string, commentId: string) => Promise<void>;
  onOpenPreview: (post: GalleryPost) => void;
}

export function PostCard({
  post,
  currentUser,
  onToggleLike,
  onAddComment,
  onDeleteComment,
  onOpenPreview,
}: PostCardProps) {
  const [commentsOpen, setCommentsOpen] = useState(
    post.comments.length > 0 && post.comments.length <= 2,
  );
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [imgError, setImgError] = useState(false);
  const commentInputRef = useRef<HTMLInputElement | null>(null);

  const handleToggleComments = () => {
    setCommentsOpen((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => commentInputRef.current?.focus(), 60);
      }
      return next;
    });
  };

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
      setCommentsOpen(true);
    } finally {
      setSubmittingComment(false);
    }
  };

  return (
    <article className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col transition-colors duration-150 hover:border-slate-300">
      {/* Media preview container (clickable for large lightbox modal) */}
      <button
        type="button"
        onClick={() => onOpenPreview(post)}
        aria-label={`${post.title} — বড় প্রিভিউ দেখুন`}
        className="group relative block w-full aspect-[4/3] bg-slate-100 overflow-hidden text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-teal-700"
      >
        {post.mediaType === 'video' ? (
          <div className="relative w-full h-full bg-slate-950">
            <video
              src={post.mediaUrl}
              muted
              playsInline
              preload="metadata"
              className="w-full h-full object-cover opacity-90 group-hover:scale-[1.02] transition-transform duration-200"
            />
            <div className="absolute inset-0 bg-slate-950/25 group-hover:bg-slate-950/15 transition-colors flex items-center justify-center">
              <span className="w-14 h-14 rounded-full bg-white/95 text-slate-900 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-150">
                <Play className="w-6 h-6 ml-0.5 fill-current" aria-hidden="true" />
              </span>
            </div>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-4 py-3 flex items-center justify-between">
              <span className="text-xs font-medium text-white">ভিডিও ক্লিপ</span>
              <span className="inline-flex items-center gap-1 text-xs text-slate-100">
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>বড় করে দেখুন</span>
              </span>
            </div>
          </div>
        ) : !imgError ? (
          <>
            <img
              src={post.mediaUrl}
              alt={post.title}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
            />
            <div className="absolute inset-x-0 bottom-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150 bg-gradient-to-t from-black/70 via-black/25 to-transparent px-4 py-3 flex items-center justify-end">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white">
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>বড় করে দেখুন</span>
              </span>
            </div>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-teal-50 text-slate-600 p-6 text-center">
            <ImageIcon className="w-8 h-8 text-teal-700 mb-2" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-800 line-clamp-2">{post.title}</p>
          </div>
        )}
      </button>

      {/* Card body */}
      <div className="p-5 flex-1 flex flex-col">
        {/* Unboxed quiet 1-line metadata kicker (zero pill badges) */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
          <span className="font-medium text-teal-800">{post.category}</span>
          <span aria-hidden="true">·</span>
          <span>{post.area}</span>
          <span aria-hidden="true">·</span>
          <span>{formatBengaliDate(post.createdAt)}</span>
        </div>

        <h3 className="mt-2 text-lg font-bold text-slate-900 leading-snug">
          <button
            type="button"
            onClick={() => onOpenPreview(post)}
            className="text-left hover:text-teal-800 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 rounded"
          >
            {post.title}
          </button>
        </h3>

        <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-2">
          {post.description}
        </p>

        <p className="mt-3 text-xs text-slate-500">
          শেয়ার করেছেন: <span className="font-medium text-slate-700">{post.author}</span>
        </p>

        {/* Engagement counts summary */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 tabular-nums">
          <span>{toBengaliNumber(post.likes)} জন পছন্দ করেছেন</span>
          <button
            type="button"
            onClick={handleToggleComments}
            className="hover:text-slate-800 transition-colors cursor-pointer"
          >
            {toBengaliNumber(post.comments.length)}টি কমেন্ট
          </button>
        </div>

        {/* Facebook-style action row */}
        <div className="mt-2.5 pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onToggleLike(post.id)}
            aria-pressed={post.isLiked}
            className={`inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition-all duration-150 active:scale-[0.97] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-700 ${
              post.isLiked
                ? 'text-blue-700 bg-blue-50 hover:bg-blue-100/80'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <ThumbsUp
              className={`w-4 h-4 shrink-0 ${post.isLiked ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            <span>{post.isLiked ? 'পছন্দ করেছেন' : 'লাইক'}</span>
            <span className="tabular-nums text-xs">({toBengaliNumber(post.likes)})</span>
          </button>

          <button
            type="button"
            onClick={handleToggleComments}
            aria-expanded={commentsOpen}
            className={`inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-700 ${
              commentsOpen
                ? 'text-teal-800 bg-teal-50/80'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>কমেন্ট</span>
          </button>
        </div>

        {/* Facebook-style inline comment list & input */}
        {commentsOpen && (
          <div className="mt-3.5 pt-3.5 border-t border-slate-100 space-y-3">
            {post.comments.length > 0 ? (
              <ul className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                {post.comments.map((comment) => (
                  <li
                    key={comment.id}
                    className="bg-slate-50 rounded-xl px-3.5 py-2.5 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-slate-900 truncate">
                          {comment.author}
                        </span>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {formatBengaliDate(comment.createdAt)}
                        </span>
                      </div>
                      {comment.canDelete && (
                        <button
                          type="button"
                          onClick={() => onDeleteComment(post.id, comment.id)}
                          aria-label="কমেন্ট মুছুন"
                          title="কমেন্ট মুছুন"
                          className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-slate-700 leading-relaxed break-words">
                      {comment.text}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">
                এখনও কোনো মন্তব্য নেই। প্রথম মন্তব্যটি আপনিই লিখুন।
              </p>
            )}

            <form onSubmit={handleCommentSubmit} className="space-y-2 pt-1">
              {currentUser ? (
                <p className="text-[11px] text-slate-500">
                  কমেন্ট করছেন: <span className="font-medium text-slate-700">{currentUser.name}</span>
                </p>
              ) : (
                <input
                  type="text"
                  value={commentAuthor}
                  onChange={(e) => setCommentAuthor(e.target.value)}
                  placeholder="আপনার নাম (না লিখলে 'অতিথি' হিসেবে প্রকাশ হবে)"
                  maxLength={50}
                  aria-label="কমেন্টকারীর নাম"
                  className="w-full px-3 py-2 text-xs sm:text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-teal-700 transition-colors"
                />
              )}
              <div className="flex items-center gap-2">
                <input
                  ref={commentInputRef}
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="আপনার মন্তব্য লিখুন..."
                  maxLength={300}
                  aria-label="আপনার মন্তব্য"
                  className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-teal-700 transition-colors"
                />
                <button
                  type="submit"
                  disabled={!commentText.trim() || submittingComment}
                  aria-label="কমেন্ট পাঠান"
                  className="inline-flex items-center justify-center gap-1 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>পাঠান</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </article>
  );
}
