export type Progress = "new" | "in_progress" | "resolved";

export const PROGRESS_LABEL: Record<Progress, string> = {
  new: "জমা হয়েছে",
  in_progress: "কাজ চলছে",
  resolved: "সমাধান হয়েছে",
};
