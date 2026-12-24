import { ClerkProvider } from "@clerk/nextjs";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Toaster } from "sonner";
import { VaultProvider } from "@/components/vault-provider";
import VaultUnlocker from "@/components/vault-unlocker";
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
      appearance={{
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
            <VaultUnlocker />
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
