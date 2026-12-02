import type { Metadata } from "next";
import { Inter_Tight, Instrument_Serif } from "next/font/google";
import { ScrollReveal } from "@/components/scroll-reveal";
import "./globals.css";

const sans = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
});

const serif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: {
    default: "ivhu — skincare from the earth",
    template: "%s · ivhu",
  },
  description:
    "Botanical skincare made from African plants. Gentle, honest formulas with marula, baobab, rooibos and shea.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} h-full antialiased`}>
      {/* suppressHydrationWarning: browser extensions (e.g. Grammarly) inject attributes on <body> */}
      <body className="flex min-h-full flex-col font-sans" suppressHydrationWarning>
        {children}
        <ScrollReveal />
      </body>
    </html>
  );
}
