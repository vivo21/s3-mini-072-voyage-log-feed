// Shared shapes. Post mirrors one item of GET /api/mini/posts; the view
// model adds the derived fields the card renders (time_text / liked / count /
// highlight), produced by the page's decorate() and pinToFront().

export interface PostImage {
  url: string;
  w: number;
  h: number;
}

export interface EventMiniCard {
  event_id: string;
  title: string;
  date: string;
  location: string;
}

export type ReviewStatus = "approved" | "pending_review" | "rejected";

export interface Post {
  id: string;
  org_id: string;
  site_id: string;
  author_id: string;
  nickname: string;
  company: string;
  position: string;
  verified: boolean;
  created_at: number;
  body: string;
  tags: string[];
  images: PostImage[];
  event: EventMiniCard | null;
  like_count: number;
  liked_by_me: boolean;
  review_status: ReviewStatus;
  review_reason: string | null;
  author_is_me: boolean;
  // client-side flag set by pinToFront before the page decorates the list;
  // the server response never carries it
  highlight?: boolean;
}

export interface PostViewModel extends Post {
  time_text: string;
  liked: boolean;
  count: number;
  highlight: boolean;
  // Chinese chips for the card ("#行业交流"); `tags` keeps the latin codes the
  // API filters on
  tag_labels: string[];
}

export interface LikeState {
  liked: boolean;
  count: number;
}

export interface ListResponse {
  items: Post[];
  has_more: boolean;
  next_cursor: number;
}
