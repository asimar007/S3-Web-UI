import { ClerkProvider } from "@clerk/nextjs";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Toaster } from "sonner";
import { VaultProvider } from "@/components/vault-provider";
import { authRoutes, dashboardPath } from "@/lib/routes";
import { siteMetadata, structuredData } from "@/lib/metadata";
import "./globals.css";

export const metadata = siteMetadata;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      {...authRoutes}
      signInFallbackRedirectUrl={dashboardPath}
      signUpFallbackRedirectUrl={dashboardPath}
      afterSignOutUrl="/"
      localization={{
        signIn: {
          start: { title: "Log in", subtitle: "Welcome back to S3 Buddy." },
        },
        signUp: {
          start: {
            title: "Create your account",
            subtitle: "Get started with S3 Buddy.",
          },
        },
      }}
      appearance={{
        cssLayerName: "components",
        variables: {
          colorPrimary: "#171717",
          colorText: "#171717",
          borderRadius: "6px",
          fontFamily: "var(--font-geist-sans), sans-serif",
        },
        elements: {
          cardBox: "shadow-none border",
          userButtonPopoverCard: "shadow-none border",
        },
      }}
    >
      <html lang="en">
        <body
          className={`${GeistSans.variable} ${GeistMono.variable} font-sans antialiased`}
        >
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
          />
          <VaultProvider>
            <div className="min-h-screen w-full bg-background">{children}</div>
            <Toaster
              toastOptions={{ style: { boxShadow: "none", borderRadius: 6 } }}
            />
          </VaultProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
