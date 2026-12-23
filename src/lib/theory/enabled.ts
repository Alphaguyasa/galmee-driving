import "server-only";

/** The public practice page is off until the questions have been read by a teacher: THEORY_PRACTICE=on in the hosting settings. */
export const theoryIsPublic = () => process.env.THEORY_PRACTICE === "on";
