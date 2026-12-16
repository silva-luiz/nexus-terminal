export type Platform = "windows" | "linux" | "other";

/** O WebView2 se apresenta como Windows; o WebKitGTK, como `X11; Linux x86_64`. */
export function detectPlatform(userAgent: string): Platform {
  if (/Windows/i.test(userAgent)) return "windows";
  if (/Linux/i.test(userAgent)) return "linux";
  return "other";
}

export const platform: Platform =
  typeof navigator === "undefined" ? "other" : detectPlatform(navigator.userAgent);
