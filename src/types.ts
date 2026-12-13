export type PostCategory =
  | 'ছবি'
  | 'ভিডিও'
  | 'স্থানীয় অনুষ্ঠান'
  | 'প্রকৃতি ও সংস্কৃতি';

export type FilterCategory = 'সব' | PostCategory;

export type MediaType = 'image' | 'video';

export type PostStatus = 'pending' | 'approved' | 'rejected';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  area: string;
  hasRecoveryQuestion?: boolean;
  isOwner?: boolean;
}

export interface CommentItem {
  id: string;
  author: string;
  text: string;
  createdAt: string;
  canDelete?: boolean;
}

export interface GalleryPost {
  id: string;
  title: string;
  category: PostCategory;
  mediaType: MediaType;
  mediaUrl: string;
  author: string;
  area: string;
  description: string;
  createdAt: string;
  likes: number;
  status?: PostStatus;
  isLiked: boolean;
  comments: CommentItem[];
  canDelete?: boolean;
}

export interface AdminStats {
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  totalUsers: number;
  totalComments: number;
}

export interface AdminPost {
  id: string;
  title: string;
  category: PostCategory;
  mediaType: MediaType;
  mediaUrl: string;
  author: string;
  area: string;
  description: string;
  createdAt: string;
  likes: number;
  status: PostStatus;
  comments: Array<{
    id: string;
    author: string;
    text: string;
    createdAt: string;
  }>;
}
