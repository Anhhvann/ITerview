export type RecallRating = "forgot" | "fuzzy" | "solid";

export interface SrsCardState {
  lessonId: string;
  lessonTitle: string;
  track: string;
  rating: RecallRating;
  intervalDays: number;
  reps: number;
  nextReviewAt: number;
  updatedAt: number;
}

const srsKey = (userId?: string | null) =>
  userId ? `intervai_srs_v1_${userId}` : "intervai_srs_v1";

export function loadSrsMap(userId?: string | null): Record<string, SrsCardState> {
  if (typeof localStorage === "undefined") return {};
  try {
    const raw = JSON.parse(localStorage.getItem(srsKey(userId)) || "{}");
    return raw && typeof raw === "object" ? (raw as Record<string, SrsCardState>) : {};
  } catch {
    return {};
  }
}

export function scheduleSrsReview(
  prev: SrsCardState | undefined,
  input: { lessonId: string; lessonTitle: string; track: string; rating: RecallRating },
  userId?: string | null,
  now = Date.now()
): Record<string, SrsCardState> {
  const map = loadSrsMap(userId);
  const prevInterval = prev?.intervalDays ?? 1;
  const prevReps = prev?.reps ?? 0;

  let nextDays = 1;
  let nextReps = prevReps + 1;
  if (input.rating === "forgot") {
    nextDays = 0; // Due immediately for quick re-study
    nextReps = 0;
  } else if (input.rating === "fuzzy") {
    nextDays = 1;
  } else {
    nextDays = prevReps === 0 ? 2 : Math.min(21, Math.round(prevInterval * 2.2));
  }

  const nextState: SrsCardState = {
    lessonId: input.lessonId,
    lessonTitle: input.lessonTitle,
    track: input.track,
    rating: input.rating,
    intervalDays: nextDays,
    reps: nextReps,
    nextReviewAt: now + nextDays * 24 * 60 * 60 * 1000,
    updatedAt: now,
  };

  const nextMap = { ...map, [input.lessonId]: nextState };
  try {
    localStorage.setItem(srsKey(userId), JSON.stringify(nextMap));
  } catch {
    /* ignore storage error */
  }
  return nextMap;
}

export function dueSrsCards(map: Record<string, SrsCardState>, track?: string, now = Date.now()): SrsCardState[] {
  return Object.values(map)
    .filter((card) => (!track || card.track === track) && card.nextReviewAt <= now)
    .sort((a, b) => a.nextReviewAt - b.nextReviewAt);
}
