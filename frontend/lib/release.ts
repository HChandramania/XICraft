/** Build-time release scope. Local development retains deferred implementations. */
export const PUBLIC_RELEASE = process.env.NEXT_PUBLIC_RELEASE_MODE === "true";
