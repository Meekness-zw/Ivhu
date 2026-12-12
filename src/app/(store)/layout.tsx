import Script from "next/script";
import { CartProvider } from "@/components/cart-provider";
import { CartDrawer } from "@/components/cart-drawer";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { getCatalog, getContent } from "@/lib/data";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [{ products, categories, brands }, content] = await Promise.all([getCatalog(), getContent()]);

  return (
    <CartProvider products={products} freeShippingThreshold={content.freeShippingThreshold}>
      <Header categories={categories} brands={brands} />
      {children}
      <Footer categories={categories} brands={brands} />
      {/* Auvryx chat widget for shoppers (public site only). */}
      <Script src="https://vox-tawny.vercel.app/api/widget/wgt_137b1db5-2c6f-41f5-9eca-0c457e19006b/script" strategy="afterInteractive" />
      <CartDrawer />
    </CartProvider>
  );
}
