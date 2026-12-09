import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProductCard } from "@/components/ProductCard";
import { ShoppingCart, ArrowLeft, Barcode } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { useNavigate, useLocation } from "react-router-dom";
import {trackMetaEvent} from "@/utils/metaPixel.ts";

const API_BASE = import.meta.env.VITE_ENV || "https://kewi.ps";
const PRODUCT_API = (id: string) => `${API_BASE}/admin/api/products/${id}`;
const CATEGORY_PRODUCTS_API = (id: string) => `${API_BASE}/admin/api/products/category/${id}`;

type ApiProduct = {
  _id: string;
  id?: string; // internal display ID
  name: string | { [key: string]: string };
  description?: string | { [key: string]: string };
  image?: string[] | string;
  images?: string[]; // just in case some endpoint returns this
  categoryId?: any;
  brandId?: any;
  customerPrice?: number;
  wholesalerPrice?: number;
  salePrice?: number | null;
  stockNumber?: number;
  barcode?: string;
  properties?: Record<string, string>;
  isSoldOut?: boolean;
  isOnSale?: boolean;
  isSoon?: boolean;
  isMultiColor?: boolean;
  variants?: any;
};

const ProductDetail = () => {
  const params = useParams();
  const productId = (params.id as string) || (params.productId as string) || "";
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { t,language } = useLanguage();

  const [product, setProduct] = useState<ApiProduct | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<ApiProduct[]>([]);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const categoryId = typeof product?.categoryId === "object" ? product.categoryId._id : product?.categoryId;
  // ---------- HELPERS FOR LOCALIZED FIELDS ----------

  const getLocalizedName = (p: ApiProduct | null): string => {
    if (!p || !p.name) return "";
    if (typeof p.name === "string") return p.name;
    return (
        p.name[language] ||
        p.name["en"] ||
        Object.values(p.name)[0] ||
        ""
    );
  };

  const getLocalizedDescription = (p: ApiProduct | null): string => {
    if (!p || !p.description) return "";
    if (typeof p.description === "string") return p.description;
    return (
        p.description[language] ||
        p.description["en"] ||
        Object.values(p.description)[0] ||
        ""
    );
  };

  const getBrandName = (p: ApiProduct | null): string => {
    if (!p || !p.brandId) return "—";
    if (typeof p.brandId === "object") {
      return p.brandId.name || "—";
    }
    return String(p.brandId);
  };

  const getCategoryName = (p: ApiProduct | null): string => {
    if (!p || !p.categoryId) return "—";
    if (typeof p.categoryId === "object") {
      return p.categoryId.name || "—";
    }
    return String(p.categoryId);
  };

  // images array safe helper (supports image | images)
  const getImages = (p: ApiProduct | null): string[] => {
    if (!p) return [];
    if (p.images && Array.isArray(p.images) && p.images.length > 0) {
      return p.images;
    }
    if (!p.image) return [];
    if (Array.isArray(p.image)) return p.image;
    return [p.image];
  };

  // ---------- FETCH PRODUCT + RELATED ----------

  useEffect(() => {
    if (!productId) return;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // 1) Get main product
        const res = await fetch(PRODUCT_API(productId));
        if (!res.ok) {
          throw new Error("Failed to fetch product");
        }
        const prod: ApiProduct = await res.json();
        setProduct(prod);

        // 2) Get related products (same category)
        const catId = typeof prod.categoryId === "object" ? prod.categoryId?._id : prod.categoryId;

        if (catId) {
          const relRes = await fetch(CATEGORY_PRODUCTS_API(catId));
          if (relRes.ok) {
            const rel: ApiProduct[] = await relRes.json();
            const filtered = (rel || [])
                .filter((p) => p._id !== prod._id)
                .slice(0, 4);
            setRelatedProducts(filtered);
          }
        }
      } catch (err: any) {
        console.error(err);
        setError(err.message || "Error loading product");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [productId]);

  const displayName = getLocalizedName(product);
  const displayDescription = getLocalizedDescription(product);

  const barcode = product?.barcode || product?.id || product?._id;

  // ---------- MULTI-COLOR LOGIC ----------
  const isMulti = product?.isMultiColor && Array.isArray(product?.variants);
  const variants = isMulti ? product!.variants : [];

  const activeVariant = isMulti ? variants[selectedVariantIndex] : null;

  // Main images come from variant OR regular product images
  const variantImages = activeVariant?.image ? [activeVariant.image] : [];
  const images = isMulti ? variantImages : getImages(product);

  // Stock number: if variant → use its stock
  const totalStock = isMulti
      ? activeVariant?.stockNumber ?? 0
      : product?.stockNumber ?? 0;

  const isSoldOut = Boolean(product?.isSoldOut) || totalStock <= 0;
  const isOnSale = Boolean(product?.isOnSale);




  // Badges text
  const badgeEn = isSoldOut ? 'sold out' : product?.isSoldOut
      ? "sold out"
      : product?.isOnSale
          ? "on sale"
          : product?.isSoon
              ? "coming soon"
              : "available";

  const badgeAr = isSoldOut ? 'نفذ' : product?.isSoldOut
      ? "نفذ"
      : product?.isOnSale
          ? "معروض للبيع"
          : product?.isSoon
              ? "قريباً"
              : "متوفر";


  const badgeHb = isSoldOut ? 'הַכַּרטִיסִים אָזלוּ' : product?.isSoldOut
      ? "הַכַּרטִיסִים אָזלוּ"
      : product?.isOnSale
          ? "בִּמְכִירָה"
          : product?.isSoon
              ? "בקרוב"
              : "available";



  const getProductName = (product: BackendProduct, language: string) => {
    if (!product.name) return language === "ar" ? "منتج بدون اسم" : "Unnamed product";
    if (typeof product.name === "string") return product.name;

    return (
        product.name[language] ||
        product.name.en ||
        Object.values(product.name)[0] ||
        ""
    );
  };
// ---------- PRICE LOGIC (UNIFIED WITH ProductCard) ----------

  const role = typeof window !== "undefined" ? localStorage.getItem("userRole") : null;
  const isWholesalerUser = role === "wholesaler";

  const customerPrice: number = product?.customerPrice ?? 0;
  const wholesalerPrice: number = product?.wholesalerPrice ?? customerPrice;
  const salePrice: number | null = product?.salePrice ?? null;

// ---------- CATEGORY-AWARE WHOLESALER CHECK ----------
  const getWholesalerEligible = (): boolean => {
    if (!isWholesalerUser) return false;
    try {
      const raw = localStorage.getItem("wholesalerCategories");
      if (!raw) return true; // nothing stored → all categories

      const allowedIds: string[] = JSON.parse(raw);
      if (allowedIds.length === 0) return true; // empty → all categories

      // categoryId can be a string or an object { _id, name }
      const productCategoryId =
          typeof product?.categoryId === "object" && product?.categoryId !== null
              ? (product.categoryId as any)._id
              : product?.categoryId;

      if (!productCategoryId) return false;

      return allowedIds.includes(String(productCategoryId));
    } catch {
      return true; // fallback: if parsing fails, allow
    }
  };

  const isWholesaleEligible = getWholesalerEligible();

  let mainPrice = customerPrice;
  let oldPrice: number | null = null;
  let priceLabel: string | null = null;

  if (isWholesalerUser && isWholesaleEligible) {
    mainPrice = wholesalerPrice;
    oldPrice = customerPrice;
    priceLabel = t('productDetails.priceLabelWholesalePrice');
  } else if (isOnSale && salePrice != null) {
    mainPrice = salePrice;
    oldPrice = customerPrice;
    priceLabel = t('productDetails.priceLabelSalePrice');
  } else {
    mainPrice = customerPrice;
    oldPrice = null;
    priceLabel = null;
  }
  // ---------- CART HANDLER (store full backend object) ----------

  const handleAddToCart = (prod?: ApiProduct) => {
    const productToAdd = prod || product;
    if (!productToAdd) return;

    const cart = JSON.parse(localStorage.getItem("cart") || "[]");

    // 🟦 1) Detect selected variant (color)
    const selectedVariant = isMulti && variants.length > 0 ? variants[selectedVariantIndex] : null;

    // If product has multiple colors, force the user to choose one
    if (isMulti && !selectedVariant) {
      toast({
        title: t('toast.err'),
        description: t('toast.err.chooseColor'),
        variant: "destructive",
      });
      return;
    }

    // 🟦 2) Choose the correct images
    const variantImage = selectedVariant?.image
        ? [selectedVariant.image]
        : [];

    const fallbackImages =
        productToAdd.images?.length > 0
            ? productToAdd.images
            : productToAdd.image || [];

    const images = variantImage.length > 0 ? variantImage : fallbackImages;

    // 🟦 3) Composite cart ID (unique per color)
    const compositeId = selectedVariant
        ? `${productToAdd._id}-${selectedVariant._id}`
        : productToAdd._id;

    // 🟦 4) Quantity logic
    const qty = prod ? 1 : quantity;

    // 🟦 5) Check if this exact color is already in cart
    const existingItem = cart.find((item: any) => item.id === compositeId);

    if (existingItem) {
      existingItem.quantity += qty;
    } else {
      cart.push({
        ...productToAdd,
        id: compositeId,              // unique per color
        _id: productToAdd._id,        // REAL product ID for backend
        quantity: qty,
        images,
        color: selectedVariant?.color || product?.color,
        variantId: selectedVariant?._id || null,
      });
    }

    // 🟦 6) Save updated cart
    localStorage.setItem("cart", JSON.stringify(cart));
    const productName = getProductName(product, language);
    trackMetaEvent("AddToCart", {
      content_ids: [product._id],
      content_name: productName,
      content_type: "product",
      value: Number(product.price || 0),
      currency: "ILS",
    });

    // 🟦 7) Toast confirmation
    toast({
      title: t('toast.suc.addedToCart'),
      description: `${qty}x ${getLocalizedName(productToAdd)} ${
          selectedVariant
              ? `(${selectedVariant.color})`
              : ""
      } ${
          t('toast.suc.addedToCart.desc')
      }`,
    });
  };

  // ---------- RENDERING ----------

  if (loading) {
    return (
        <div className="min-h-screen bg-background">
          <Navbar />
          <div className="container mx-auto px-4 py-12 text-center text-muted-foreground">
            {t('productDetails.productLoading')}
          </div>
        </div>
    );
  }

  if (!product || error) {
    return (
        <div className="min-h-screen bg-background">
          <Navbar />
          <div className="container mx-auto px-4 py-12 text-center">
            <h1 className="text-2xl font-bold mb-4">
              {t('productDetails.productNotExist')}
            </h1>
            {error && (
                <p className="text-sm text-destructive mb-4">{error}</p>
            )}
            <Link to="/products">
              <Button variant="outline">
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t('productDetails.backToProducts')}
              </Button>
            </Link>
          </div>
        </div>
    );
  }

  return (
      <div className="min-h-screen bg-background">
        <Navbar />

        <div className="container mx-auto px-4 py-12">
          <Link to={`/category/${categoryId}${location.search}`}>
            <Button variant="ghost" className="mb-6">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('productDetails.backProducts')}
            </Button>
          </Link>

          <div className="grid lg:grid-cols-2 gap-12">
            {/* Images */}
            <div className="space-y-4">
              {/* Main image */}
              <div className="aspect-square rounded-2xl overflow-hidden bg-muted border border-border flex items-center justify-center relative">
                {images.length > 0 ? (
                    <img src={images[selectedImage]} alt={displayName || "Product image"} className={`${isSoldOut ?? `opacity-30` } w-full h-full object-cover`}/>
                ) : (
                    <span className="text-muted-foreground text-sm">
                    {t('productDetails.noImage')}
                </span>
                )}

                {isSoldOut && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white font-semibold text-lg">
                      {t('productDetails.unavailable')}
                    </div>
                )}
              </div>

              {/* Thumbnails */}
              {images.length > 1 && (
                  <div className="flex gap-4">
                    {images.map((image, index) => (
                        <button key={index} onClick={() => setSelectedImage(index)} className={`w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${
                                selectedImage === index
                                    ? "border-primary"
                                    : "border-border"
                            }`}
                        >
                          <img src={image} alt={`${displayName} ${index + 1}`} className="w-full h-full object-cover"/>
                        </button>
                    ))}
                  </div>
              )}
            </div>

            {/* Details */}
            <div className="space-y-6">
              <div>
                <h1 className="text-4xl font-bold mb-2">{displayName}</h1>
                <p className="text-muted-foreground text-lg">
                  {displayDescription}
                </p>
              </div>

              {isMulti && variants.length > 0 && (
                  <div className="space-y-3">
                    <div className="text-sm text-muted-foreground">
                      {t('productDetails.availableColors')}
                    </div>

                    <div className="flex gap-3">
                      {variants.map((variant: any, index: number) => (
                          <button key={index} onClick={() => {setSelectedVariantIndex(index);setSelectedImage(0)}}
                              className={`w-10 h-10 rounded-full border cursor-pointer
                              overflow-hidden flex items-center justify-center
                              transition-all
                              ${
                                  selectedVariantIndex === index
                                      ? "border-primary scale-110"
                                      : "border-gray-300"
                              }`}
                              title={variant.color}
                          >
                            {variant.image ? (
                                <img src={variant.image} className="w-full h-full object-cover"/>
                            ) : (
                                <span className="text-xs">{variant.color}</span>
                            )}
                          </button>
                      ))}
                    </div>
                  </div>
              )}

              <div className="flex items-center gap-3">
                <Badge variant={totalStock > 0 ? "default" : "destructive"}>
                  {language === "ar" ? badgeAr : language === "he" ? badgeHb : badgeEn}
                </Badge>
                <Badge variant="outline" className="gap-2">
                  <Barcode className="h-3 w-3" />
                  {barcode}
                </Badge>
              </div>

              {/* Price block – unified with ProductCard */}
              <div className="bg-muted/50 rounded-xl p-6 space-y-2">
                <div className="text-sm text-muted-foreground">
                  {t('productDetails.price')}
                </div>
                <div className="text-4xl font-bold text-primary">
                  {mainPrice.toFixed(2)} ₪
                </div>
                {oldPrice != null && oldPrice !== mainPrice && (
                    <div className="text-lg text-muted-foreground line-through">
                      {oldPrice.toFixed(2)} ₪
                    </div>
                )}
                {priceLabel && (
                    <div className="text-xs text-muted-foreground">
                      {priceLabel}
                    </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 p-6 bg-card border border-border rounded-xl">
                <div>
                  <div className="text-sm text-muted-foreground mb-1">
                    {t('productDetails.brand')}
                  </div>
                  <div className="font-semibold">{getBrandName(product)}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">
                    {t('productDetails.category')}
                  </div>
                  <div className="font-semibold">{getCategoryName(product)}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">
                    {t('productDetails.internalID')}
                  </div>
                  <div className="font-mono text-sm">
                    {product.id || "—"}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">
                    {t('productDetails.productStatus')}
                  </div>
                  <div className="text-sm">
                    {language === "ar" ? badgeAr : badgeEn}
                  </div>
                </div>
              </div>

              {product.properties &&
                  Object.keys(product.properties).length > 0 && (
                      <div className="space-y-3">
                        <h3 className="font-semibold">
                          {t('productDetails.properties')}
                        </h3>
                        <div className="grid gap-2">
                          {Object.entries(product.properties).map(
                              ([key, value]) => (
                                  <div key={key} className="flex justify-between p-3 bg-muted/30 rounded-lg">
                                    <span className="text-muted-foreground capitalize">
                                      {key}
                                    </span>
                                    <span className="font-medium">{value}</span>
                                  </div>
                              )
                          )}
                        </div>
                      </div>
                  )}

              <div className="flex gap-4 items-center pt-6">
                <div className="flex items-center gap-3">
                  <Button variant="outline" size="icon" onClick={() => setQuantity((q) => Math.max(1, q - 1))}>
                    -
                  </Button>
                  <input
                      type="number"
                      min={1}
                      max={totalStock > 0 ? totalStock : undefined}
                      value={quantity}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (isNaN(val) || val < 1) return setQuantity(1);
                        if (totalStock > 0 && val > totalStock) return setQuantity(totalStock);
                        setQuantity(val);
                      }}
                      className="w-16 text-center font-semibold border border-input rounded-md h-9 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                  <Button variant="outline" size="icon" onClick={() =>
                      setQuantity((q) =>
                          totalStock > 0 ? Math.min(totalStock, q + 1) : q + 1
                      )
                  }>
                    +
                  </Button>
                </div>

                <Button size="lg" className="flex-1 btn-scale bg-primary hover:bg-primary/90" onClick={() => handleAddToCart()} disabled={isSoldOut}>
                  <ShoppingCart className="mr-2 h-5 w-5" />
                  {t('productDetails.addToCart')}
                </Button>
              </div>
            </div>
          </div>

          {/* Related Products */}
          {relatedProducts.length > 0 && (
              <section className="mt-20">
                <div className="text-center mb-12">
                  <h2 className="text-4xl font-bold">
                    {t('productDetails.relatedProducts')}
                  </h2>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                  {relatedProducts.map((prod) => (
                      <ProductCard key={prod._id} product={prod as any} onAddToCart={() => handleAddToCart(prod)}/>
                  ))}
                </div>
              </section>
          )}

          <Footer />
        </div>
      </div>
  );
};

export default ProductDetail;
