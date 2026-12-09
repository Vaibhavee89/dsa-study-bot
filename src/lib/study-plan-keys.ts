// Kept apart from study-plan.ts so progress.ts can clear the plan without
// importing the profile logic (which itself depends on progress types).
export const STUDY_PLAN_KEY = "dsa-study-bot-study-plan";
export const STUDY_PLAN_CHANGE_EVENT = "dsa-study-bot-study-plan-change";
