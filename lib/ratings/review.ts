export function reviewFilter(
  view: string,
  settings: {
    review_min_votes: number;
    review_below: number;
    review_age_hours: number;
  },
) {
  const before = new Date(
    Date.now() - settings.review_age_hours * 3600000,
  ).toISOString();
  return view === "low"
    ? `status=eq.published&vote_count=gte.${settings.review_min_votes}&rating=lt.${settings.review_below}&published_at=lte.${encodeURIComponent(before)}`
    : `status=eq.${view}`;
}
