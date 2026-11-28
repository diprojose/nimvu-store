"use client"
import { useState, useEffect } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Minus, Plus, ShoppingCart } from "lucide-react"
import { FrontendProduct, needsCustomizer } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import { useCartStore } from '@/store/cart';
import { trackAddToCart } from "@/lib/analytics";
import { useAddedToCart } from "@/hooks/useAddedToCart";

const QuickView = ({ item }: { item: FrontendProduct }) => {
  const [selectedImage, setSelectedImage] = useState<string>("")
  const [quantity, setQuantity] = useState(1)

  const addToCart = useCartStore((state) => state.addItem);
  const notifyAdded = useAddedToCart();

  useEffect(() => {
    if (item.thumbnail) setSelectedImage(item.thumbnail)
  }, [item])

  const handleQuantityChange = (delta: number) => {
    setQuantity(prev => Math.max(1, prev + delta))
  }

  const router = useRouter();

  const handleAddToCart = () => {
    // Un personalizable se compra desde su ficha, donde se escribe la frase.
    if (needsCustomizer(item)) {
      router.push(`/productos/${item.slug || item.id}`);
      return;
    }
    const variantId = item.variants?.[0]?.id || item.id;
    addToCart(item, variantId, quantity);
    trackAddToCart(item, quantity);
    notifyAdded(variantId);
  };

  return (
    <div className="bg-white dark:bg-black py-16 px-6">
      <div className="max-w-350 mx-auto grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Left Side: Images */}
        <div className="flex flex-col gap-4">
          <div className="relative w-full aspect-square bg-gray-100 rounded-lg overflow-hidden">
            {selectedImage ? (
              <Image
                src={selectedImage}
                alt={item.title}
                fill
                sizes="(max-width: 768px) 90vw, 45vw"
                className="object-cover"
              />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">No Image</div>
            )}
          </div>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {item.images?.map((img: { id: string, url: string }) => (
              <button
                key={img.id}
                onClick={() => setSelectedImage(img.url)}
                className={`relative w-20 h-20 flex-shrink-0 border-2 rounded-md overflow-hidden ${selectedImage === img.url ? "border-black" : "border-transparent"
                  }`}
              >
                <Image
                  src={img.url}
                  alt="Product thumbnail"
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right Side: Info */}
        <div className="flex flex-col gap-8">
          <div>
            <h1 className="text-4xl font-source-serif font-semibold font-bold mb-4">{item.title}</h1>
            <p className="text-lg text-gray-600 dark:text-gray-300 leading-relaxed">
              {item.description || "Descripción no disponible"}
            </p>
            <p className="text-2xl font-bold mt-4 font-sans text-black dark:text-white">
              {formatPrice(item.price)}
            </p>
          </div>

          {/* Quantity and Add to Cart */}
          <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-gray-100">
            <div className="flex items-center border border-gray-300 rounded-md w-fit">
              <button
                onClick={() => handleQuantityChange(-1)}
                className="p-3 hover:bg-gray-50 transition-colors"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-12 text-center font-medium">{quantity}</span>
              <button
                onClick={() => handleQuantityChange(1)}
                className="p-3 hover:bg-gray-50 transition-colors"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <Button
              onClick={handleAddToCart}
              className="flex-1 py-6 text-lg bg-black hover:bg-gray-800 text-white"
            >
              <ShoppingCart className="mr-2 w-5 h-5" />
              {needsCustomizer(item) ? "Personalizar" : "Agregar al carrito"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuickView;
