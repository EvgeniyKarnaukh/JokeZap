export type QueueEntry = {
  id: string;
  translation_group: string;
  locale: string;
  slug: string;
  setup: string;
  punchline: string;
  category: string;
  keywords: string[];
  vote_count: number;
  rating_sum: number;
  rating: number;
  status: 'queued' | 'published' | 'archived' | 'deleted';
  queue_position: number;
  published_at: string | null;
};
export type PublicationSettings = {
  paused: boolean;
  batch_size: number;
  interval_minutes: number;
  next_run_at: string;
};
export const defaultLocale = 'en';
