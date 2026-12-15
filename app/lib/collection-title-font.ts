import localFont from "next/font/local";

export const collectionTitleFont = localFont({
  src: "../collections/fonts/dm-sans-latin-500.woff2",
  weight: "500",
  display: "swap",
  variable: "--collection-title-font",
  adjustFontFallback: false,
});
