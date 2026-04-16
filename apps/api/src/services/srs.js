const ratingMap = {
  again: 1,
  hard: 3,
  good: 4,
  easy: 5
};

function clampEase(easeFactor) {
  return Math.max(1.3, Math.min(3.2, easeFactor));
}

export function calculateNextReview(progress, result, now = new Date()) {
  const quality = ratingMap[result] ?? 4;
  const currentEase = Number(progress?.ease_factor ?? progress?.easeFactor ?? 2.5);
  const currentInterval = Number(
    progress?.interval_days ?? progress?.intervalDays ?? 0
  );
  const currentRepetitions = Number(progress?.repetitions ?? 0);
  const currentLapses = Number(progress?.lapses ?? 0);

  let easeFactor = currentEase;
  let intervalDays = currentInterval;
  let repetitions = currentRepetitions;
  let lapses = currentLapses;

  if (result === "again") {
    repetitions = 0;
    intervalDays = 1;
    lapses += 1;
    easeFactor = clampEase(currentEase - 0.2);
  } else if (result === "hard") {
    repetitions += 1;
    intervalDays =
      currentRepetitions <= 1 ? 1 : Math.max(2, Math.ceil(currentInterval * 1.2));
    easeFactor = clampEase(currentEase - 0.15);
  } else if (result === "easy") {
    repetitions += 1;
    easeFactor = clampEase(currentEase + 0.15);
    if (currentRepetitions === 0) {
      intervalDays = 3;
    } else if (currentRepetitions === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.ceil(currentInterval * easeFactor * 1.3);
    }
  } else {
    repetitions += 1;
    easeFactor = clampEase(
      currentEase + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
    );
    if (currentRepetitions === 0) {
      intervalDays = 1;
    } else if (currentRepetitions === 1) {
      intervalDays = 3;
    } else {
      intervalDays = Math.ceil(currentInterval * easeFactor);
    }
  }

  const nextReviewAt = new Date(now);
  nextReviewAt.setDate(nextReviewAt.getDate() + intervalDays);

  return {
    repetitions,
    easeFactor: Number(easeFactor.toFixed(2)),
    intervalDays,
    nextReviewAt,
    lapses
  };
}

export function getMemoryStrength(progress) {
  if (!progress) {
    return "new";
  }

  const repetitions = Number(progress.repetitions);
  const lapses = Number(progress.lapses);

  if (repetitions >= 5 && lapses === 0) {
    return "stable";
  }

  if (repetitions >= 2) {
    return "building";
  }

  return "fragile";
}
