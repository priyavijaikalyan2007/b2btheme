// A fixture for scripts/check-browser-floor.mjs (#347). Promise.try is above the
// browser floor, so the check must report it. Nothing builds or serves this file.
export const tooNew = Promise.try(() => 1);
