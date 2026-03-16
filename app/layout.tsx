import type { Metadata } from "next";
import { AppTheme } from "@/components/theme/AppTheme";
import { SessionProvider } from "@/components/providers/SessionProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "prisma-core-v2",
  description: "Next.js 16 App Router",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var k='prisma-core-v2-color-mode';var m=localStorage.getItem(k)||'system';if(m==='system')m=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=m;document.documentElement.style.colorScheme=m;var tk='prisma-core-v2-tone';var tone='purple';try{var tv=localStorage.getItem(tk);if(tv){var tj=JSON.parse(tv);if(tj&&tj.state&&tj.state.tone)tone=tj.state.tone;}}catch(e){}document.documentElement.dataset.tone=tone;})();`,
          }}
        />
      </head>
      <body>
        <a
          href="#main-content"
          className="skip-link"
        >
          Saltar al contenido
        </a>
        <SessionProvider>
          <AppTheme>{children}</AppTheme>
        </SessionProvider>
      </body>
    </html>
  );
}
