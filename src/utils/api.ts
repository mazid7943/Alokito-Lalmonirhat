import type {
  AdminPost,
  AdminStats,
  AuthUser,
  CommentItem,
  GalleryPost,
  PostCategory,
  PostStatus,
} from '../types';

const VISITOR_STORAGE_KEY = 'alokito_visitor_id_v1';

function getOrCreateVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem(VISITOR_STORAGE_KEY, created);
    return created;
  } catch {
    return 'guest_session_fallback';
  }
}

function buildHeaders(authToken: string | null, isJson = true): HeadersInit {
  const headers: Record<string, string> = {
    'X-Visitor-Id': getOrCreateVisitorId(),
  };
  if (isJson) {
    headers['Content-Type'] = 'application/json';
  }
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }
  return headers;
}

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || 'সার্ভারের সাথে যোগাযোগ করতে সমস্যা হয়েছে।');
  }
  return data;
}

export const RECOVERY_QUESTIONS = [
  'আপনার প্রিয় স্কুলের নাম কী?',
  'আপনার জন্মস্থানের গ্রামের নাম কী?',
  'আপনার প্রিয় শিক্ষকের নাম কী?',
  'আপনার ছোটবেলার ডাকনাম কী?',
] as const;

export async function apiRegister(params: {
  name: string;
  email: string;
  password: string;
  area: string;
  recoveryQuestion: string;
  recoveryAnswer: string;
}): Promise<{ token: string; user: AuthUser }> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: buildHeaders(null),
    body: JSON.stringify(params),
  });
  return parseJsonResponse<{ token: string; user: AuthUser }>(res);
}

export async function apiForgotGetQuestion(
  email: string,
): Promise<{ recoveryQuestion: string }> {
  const res = await fetch('/api/auth/forgot/question', {
    method: 'POST',
    headers: buildHeaders(null),
    body: JSON.stringify({ email }),
  });
  return parseJsonResponse<{ recoveryQuestion: string }>(res);
}

export async function apiForgotResetPassword(params: {
  email: string;
  recoveryAnswer: string;
  newPassword: string;
}): Promise<void> {
  const res = await fetch('/api/auth/forgot/reset', {
    method: 'POST',
    headers: buildHeaders(null),
    body: JSON.stringify(params),
  });
  await parseJsonResponse<{ ok: boolean }>(res);
}

export async function apiSetupRecovery(
  authToken: string,
  params: { recoveryQuestion: string; recoveryAnswer: string },
): Promise<AuthUser> {
  const res = await fetch('/api/auth/recovery-setup', {
    method: 'POST',
    headers: buildHeaders(authToken),
    body: JSON.stringify(params),
  });
  const data = await parseJsonResponse<{ user: AuthUser }>(res);
  return data.user;
}

export async function apiLogin(params: {
  email: string;
  password: string;
}): Promise<{ token: string; user: AuthUser }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: buildHeaders(null),
    body: JSON.stringify(params),
  });
  return parseJsonResponse<{ token: string; user: AuthUser }>(res);
}

export async function apiLogout(authToken: string | null): Promise<void> {
  if (!authToken) {
    return;
  }
  await fetch('/api/auth/logout', {
    method: 'POST',
    headers: buildHeaders(authToken),
  }).catch(() => {});
}

export async function apiFetchPosts(authToken: string | null): Promise<GalleryPost[]> {
  const res = await fetch('/api/posts', {
    method: 'GET',
    headers: buildHeaders(authToken, false),
  });
  const data = await parseJsonResponse<{ posts: GalleryPost[] }>(res);
  return data.posts;
}

export async function apiUploadPost(
  authToken: string,
  payload: {
    file: File;
    title: string;
    category: PostCategory;
    area: string;
    description: string;
  },
): Promise<{ post: GalleryPost; message: string; pendingApproval: boolean }> {
  const formData = new FormData();
  formData.append('media', payload.file);
  formData.append('title', payload.title);
  formData.append('category', payload.category);
  formData.append('area', payload.area);
  formData.append('description', payload.description);

  const res = await fetch('/api/posts', {
    method: 'POST',
    headers: buildHeaders(authToken, false),
    body: formData,
  });
  return parseJsonResponse<{
    post: GalleryPost;
    message: string;
    pendingApproval: boolean;
  }>(res);
}

export async function apiDeletePost(authToken: string, postId: string): Promise<void> {
  const res = await fetch(`/api/posts/${encodeURIComponent(postId)}`, {
    method: 'DELETE',
    headers: buildHeaders(authToken, false),
  });
  await parseJsonResponse<{ ok: boolean }>(res);
}

export async function apiToggleLike(
  authToken: string | null,
  postId: string,
): Promise<{ likes: number; isLiked: boolean }> {
  const res = await fetch(`/api/posts/${encodeURIComponent(postId)}/like`, {
    method: 'POST',
    headers: buildHeaders(authToken),
  });
  return parseJsonResponse<{ likes: number; isLiked: boolean }>(res);
}

export async function apiAddComment(
  authToken: string | null,
  postId: string,
  author: string,
  text: string,
): Promise<CommentItem> {
  const res = await fetch(`/api/posts/${encodeURIComponent(postId)}/comments`, {
    method: 'POST',
    headers: buildHeaders(authToken),
    body: JSON.stringify({ author, text }),
  });
  const data = await parseJsonResponse<{ comment: CommentItem }>(res);
  return data.comment;
}

export async function apiDeleteComment(
  authToken: string | null,
  postId: string,
  commentId: string,
): Promise<void> {
  const res = await fetch(
    `/api/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`,
    {
      method: 'DELETE',
      headers: buildHeaders(authToken, false),
    },
  );
  await parseJsonResponse<{ ok: boolean }>(res);
}

// --- Admin Dashboard API ---
export async function apiAdminStatus(): Promise<{ configured: boolean; viaEnv: boolean }> {
  const res = await fetch('/api/admin/status', { method: 'GET' });
  return parseJsonResponse<{ configured: boolean; viaEnv: boolean }>(res);
}

export async function apiAdminSetup(password: string): Promise<{ token: string }> {
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  return parseJsonResponse<{ token: string }>(res);
}

export async function apiAdminLogin(password: string): Promise<{ token: string }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  return parseJsonResponse<{ token: string }>(res);
}

export async function apiAdminLogout(adminToken: string | null): Promise<void> {
  if (!adminToken) {
    return;
  }
  await fetch('/api/admin/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  }).catch(() => {});
}

export async function apiAdminFetchPosts(
  adminToken: string,
): Promise<{ stats: AdminStats; posts: AdminPost[] }> {
  const res = await fetch('/api/admin/posts', {
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  return parseJsonResponse<{ stats: AdminStats; posts: AdminPost[] }>(res);
}

export async function apiAdminUpdateStatus(
  adminToken: string,
  postId: string,
  status: PostStatus,
): Promise<void> {
  const res = await fetch(`/api/admin/posts/${encodeURIComponent(postId)}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status }),
  });
  await parseJsonResponse<{ ok: boolean }>(res);
}

export async function apiAdminDeletePost(adminToken: string, postId: string): Promise<void> {
  const res = await fetch(`/api/admin/posts/${encodeURIComponent(postId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  await parseJsonResponse<{ ok: boolean }>(res);
}

export async function apiAdminDeleteComment(
  adminToken: string,
  postId: string,
  commentId: string,
): Promise<void> {
  const res = await fetch(
    `/api/admin/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    },
  );
  await parseJsonResponse<{ ok: boolean }>(res);
}
