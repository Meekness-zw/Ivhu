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
      <CartDrawer />
    </CartProvider>
  );
}
