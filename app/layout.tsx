import { ClerkProvider } from "@clerk/nextjs";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Toaster } from "sonner";
import { VaultProvider } from "@/components/vault-provider";
import { authRoutes, dashboardPath } from "@/lib/routes";
import { siteMetadata, structuredData } from "@/lib/metadata";
import "./globals.css";

export const metadata = siteMetadata;

// Runs before the first paint, so a dark page never flashes white.
const themeScript = `try{var t=localStorage.getItem("theme")}catch(e){}
if(t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.classList.add("dark")`;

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
      appearance={{
        cssLayerName: "components",
        variables: {
          colorPrimary: "#171717",
          colorForeground: "#171717",
          borderRadius: "6px",
          fontFamily: "var(--font-geist-sans), sans-serif",
        },
      }}
    >
      <html
        lang="en"
        data-scroll-behavior="smooth"
        suppressHydrationWarning
      >
        <head>
          <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        </head>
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
              style={
                {
                  "--normal-bg": "var(--card)",
                  "--normal-text": "var(--foreground)",
                  "--normal-border": "var(--border)",
                } as React.CSSProperties
              }
              toastOptions={{
                style: { boxShadow: "none", borderRadius: 6 },
                classNames: { description: "text-muted-foreground!" },
              }}
            />
          </VaultProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
