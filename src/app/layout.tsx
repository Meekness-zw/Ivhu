import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { ScrollReveal } from "@/components/scroll-reveal";
import "./globals.css";

/** Body text, navigation, buttons, prices and product names. */
const sans = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

/** Hero and section headings. */
const serif = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: {
    default: "ivhu",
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
