import type { Metadata, Viewport } from "next";
import "@fontsource-variable/alexandria";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lacquer, a motion studio",
  description: "Turn an image or a sentence into video. Pick a camera move, preview it live, then generate.",
};
export const viewport: Viewport = { themeColor: "#100b0c", colorScheme: "dark", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
