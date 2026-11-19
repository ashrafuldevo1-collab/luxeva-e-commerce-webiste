import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "sonner";
import { ThemeProvider } from "next-themes";

export const metadata: Metadata = {
  title: "LUXEVA — Elegance Beyond Time",
  description:
    "LUXEVA is an international luxury fashion house. Discover couture-ready womenswear, menswear, leather goods, timepieces and jewellery — crafted for the timeless few.",
  keywords: [
    "LUXEVA",
    "luxury fashion",
    "designer clothing",
    "handbags",
    "watches",
    "couture",
    "luxury e-commerce",
  ],
  authors: [{ name: "7one Studio" }],
  icons: { icon: "/logo.svg" },
  openGraph: {
    title: "LUXEVA — Elegance Beyond Time",
    description:
      "An international luxury fashion house. Womenswear, menswear, leather goods & timepieces.",
    siteName: "LUXEVA",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300;1,400;1,500&family=Jost:wght@200;300;400;500;600&family=Noto+Serif+Bengali:wght@300;400;500;600;700&family=Hind+Siliguri:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased bg-background text-foreground min-h-screen">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: "var(--card)",
                color: "var(--card-foreground)",
                border: "1px solid var(--border)",
                borderRadius: "0",
                fontFamily: "var(--font-sans-stack)",
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
