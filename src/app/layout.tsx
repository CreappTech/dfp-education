import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "DFP",
    template: "DFP | %s",
  },
  description: "Plataforma de discipulado — Iglesia Dios Fuente de Poder",
  icons: {
    icon: [
      { url: "/icon.png", sizes: "16x16", type: "image/png" },
      { url: "/icon@2x.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
    other: [{ url: "/icon-512.png", sizes: "512x512", type: "image/png" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      {/*
        Workaround: remove attributes injected by browser extensions (e.g. data-atm-ext-installed)
        before React hydrates to avoid hydration mismatch. This is a minimal client-side script
        that runs early; prefer disabling the extension in dev or removing DOM mutations.
      */}
      <body className="min-h-full flex flex-col">
        <script
          dangerouslySetInnerHTML={{
            __html: `(() => {
  try {
    // remove attribute from body
    if (typeof document !== 'undefined') {
      if (document.body && document.body.hasAttribute && document.body.hasAttribute('data-atm-ext-installed')) {
        document.body.removeAttribute('data-atm-ext-installed');
      }
      // remove from any elements that may have been annotated
      var els = document.querySelectorAll('[data-atm-ext-installed]');
      for (var i = 0; i < els.length; i++) {
        els[i].removeAttribute('data-atm-ext-installed');
      }
    }
  } catch (e) {
    // noop
  }
})();`,
          }}
        />
        {children}
      </body>
    </html>
  );
}
