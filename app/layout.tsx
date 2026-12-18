import type { Metadata } from "next";
import { unstable_noStore as noStore } from "next/cache";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pebbles — Everyday, elevated",
  description: "Thoughtful everyday essentials, designed to last.",
  icons: {
    icon: "/images/pebbles-mark-black-transparent.svg"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  // Some managed builds receive the Clerk key only when the release is served.
  if (!publishableKey) noStore();
  return (
    <html lang="en">
      <head>
        <script
          defer
          src="https://cloud.umami.is/script.js"
          data-website-id="ade62b92-8f94-40d3-af68-e1377b6ca123"
        />
      </head>
      <body>
        <ClerkProvider
          publishableKey={publishableKey}
          signInUrl="/login"
          signUpUrl="/register"
          signInFallbackRedirectUrl="/"
          signUpFallbackRedirectUrl="/"
        >
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
