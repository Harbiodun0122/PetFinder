import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/figtree";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { CartProvider } from "@/components/Cart";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { currentAccount } from "@/lib/account";
import { readCart } from "@/lib/cart";
import { getCategories } from "@/lib/catalog";
import { getConfig } from "@/lib/config";

// Stock changes constantly, so pages are rendered per request.
export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#1f4a33" };

export function generateMetadata(): Metadata {
  const c = getConfig();
  const description = "Healthy, well-cared-for dogs, cats, rabbits, horses, birds and fish from a single trusted pet store in Nigeria.";
  return {
    metadataBase: new URL(c.siteUrl),
    title: { default: `${c.name} | Find your perfect companion`, template: `%s | ${c.name}` },
    description,
    openGraph: { siteName: c.name, type: "website", locale: "en_NG", description },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [cart, categories, account] = await Promise.all([readCart(), getCategories(), currentAccount()]);
  const config = getConfig();
  return (
    <html lang="en-NG">
      {/* Extensions such as Grammarly add attributes to <body> before React loads. */}
      <body suppressHydrationWarning>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-forest focus:px-4 focus:py-2 focus:text-cream">Skip to content</a>
        <CartProvider initial={cart}>
          <Header name={config.name} user={account?.fullName.split(" ")[0] ?? null} />
          <main id="main">{children}</main>
          <Footer config={config} categories={categories} />
        </CartProvider>
      </body>
    </html>
  );
}
