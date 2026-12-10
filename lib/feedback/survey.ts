/**
 * Decides when to show the short experience survey. State lives only in the
 * browser's localStorage. The survey appears once, after the third completed
 * use, and never again after it is answered or dismissed.
 */
export const SURVEY_STORAGE_KEY = "shobai.survey.v1";
export const SURVEY_AFTER_USES = 3;

export type SurveyState = {
  uses: number;
  status: "pending" | "answered" | "dismissed";
};

const DEFAULT_STATE: SurveyState = { uses: 0, status: "pending" };

export function parseSurveyState(raw: string | null): SurveyState {
  if (!raw) return { ...DEFAULT_STATE };
  try {
    const value = JSON.parse(raw) as Partial<SurveyState>;
    const uses = Number.isInteger(value.uses) && value.uses! >= 0 ? value.uses! : 0;
    const status =
      value.status === "answered" || value.status === "dismissed" ? value.status : "pending";
    return { uses: Math.min(uses, 1000), status };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function recordUse(state: SurveyState): SurveyState {
  return { ...state, uses: Math.min(state.uses + 1, 1000) };
}

export function shouldShowSurvey(state: SurveyState): boolean {
  return state.status === "pending" && state.uses >= SURVEY_AFTER_USES;
}

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function loadSurveyState(): SurveyState {
  return parseSurveyState(storage()?.getItem(SURVEY_STORAGE_KEY) ?? null);
}

export function saveSurveyState(state: SurveyState): void {
  try {
    storage()?.setItem(SURVEY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage may be full or blocked; the survey simply won't persist.
  }
}
