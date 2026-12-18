import { SignIn } from "@clerk/nextjs";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ redirect_url?: string }> }) {
  const { redirect_url: requestedRedirectUrl } = await searchParams;
  const redirectUrl = requestedRedirectUrl?.startsWith("/") && !requestedRedirectUrl.startsWith("//")
    ? requestedRedirectUrl
    : "/";
  return <main className="clerk-auth-page"><SignIn path="/login" routing="path" signUpUrl="/register" forceRedirectUrl={redirectUrl} fallbackRedirectUrl={redirectUrl} /></main>;
}
