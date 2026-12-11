import { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";

type BackendProduct = {
    _id: string;
    name?: string | { en: string; ar: string };
    image?: string[];
    customerPrice?: number;
    salePrice?: number;
    isOnSale?: boolean;
    color?: string;
    isMultiColor?: boolean;
    variants?: { color: string; stockNumber: number; image: string; _id?: string }[];
};

type Props = {
    products: BackendProduct[];
    onAddToCart: (product: BackendProduct) => void;
};

export const NewArrivalsSection = ({ products, onAddToCart }: Props) => {
    const { language } = useLanguage();
    const trackRef = useRef<HTMLDivElement>(null);
    const posRef = useRef(0);
    const pausedRef = useRef(false);
    const rafRef = useRef<number>();
    const needsSyncRef = useRef(false);
    const getName = (product: BackendProduct) => {
        if (!product.name) return language === "ar" ? "منتج" : "Product";
        if (typeof product.name === "string") return product.name;
        return product.name[language as "en" | "ar"] || product.name.en || "";
    };

    const getImage = (product: BackendProduct): string => {
        if (product.isMultiColor && product.variants?.[0]?.image) {
            return product.variants[0].image;
        }
        return product.image?.[0] || "https://via.placeholder.com/400x400.png?text=No+Image";
    };

    const getColor = (product: BackendProduct): string | null => {
        if (product.isMultiColor && product.variants?.[0]?.color) {
            return product.variants[0].color;
        }
        return product.color || null;
    };

    const isSale = (p: BackendProduct) =>
        !!p.isOnSale && typeof p.salePrice === "number" && p.salePrice > 0;

    useEffect(() => {
        const track = trackRef.current;
        if (!track || products.length === 0) return;

        const SPEED = 36; // pixels per second
        let lastTime = 0;
        let touchStartX = 0;
        let isDragging = false;
        let resumeTimer: ReturnType<typeof setTimeout> | null = null;

        const clearResumeTimer = () => {
            if (resumeTimer) {
                clearTimeout(resumeTimer);
                resumeTimer = null;
            }
        };

        const pause = () => {
            clearResumeTimer();
            pausedRef.current = true;
            needsSyncRef.current = true; // re-read the real position when resuming
        };

        const resumeAfter = (ms: number) => {
            clearResumeTimer();
            resumeTimer = setTimeout(() => {
                pausedRef.current = false;
            }, ms);
        };

        const onMouseEnter = () => pause();
        const onMouseLeave = () => resumeAfter(0);

        const onTouchStart = (e: TouchEvent) => {
            touchStartX = e.touches[0].clientX;
            isDragging = false;
            pause();
        };

        const onTouchMove = (e: TouchEvent) => {
            if (Math.abs(e.touches[0].clientX - touchStartX) > 8) isDragging = true;
        };

        const onTouchEnd = () => {
            // after a swipe, wait for the finger momentum to finish
            resumeAfter(isDragging ? 2500 : 0);
            isDragging = false;
        };

        // mouse hover only on devices that really have a mouse
        const hasHover = window.matchMedia("(hover: hover)").matches;
        if (hasHover) {
            track.addEventListener("mouseenter", onMouseEnter);
            track.addEventListener("mouseleave", onMouseLeave);
        }
        track.addEventListener("touchstart", onTouchStart, { passive: true });
        track.addEventListener("touchmove", onTouchMove, { passive: true });
        track.addEventListener("touchend", onTouchEnd, { passive: true });
        track.addEventListener("touchcancel", onTouchEnd, { passive: true });

        const scroll = (time: number) => {
            const dt = lastTime ? Math.min(time - lastTime, 50) : 16;
            lastTime = time;

            if (!pausedRef.current) {
                if (needsSyncRef.current) {
                    posRef.current = track.scrollLeft;
                    needsSyncRef.current = false;
                }
                posRef.current += (SPEED * dt) / 1000;
                const maxScroll = track.scrollWidth - track.clientWidth;
                if (posRef.current >= maxScroll) posRef.current = 0;
                track.scrollLeft = posRef.current;
            }
            rafRef.current = requestAnimationFrame(scroll);
        };

        rafRef.current = requestAnimationFrame(scroll);

        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            clearResumeTimer();
            track.removeEventListener("mouseenter", onMouseEnter);
            track.removeEventListener("mouseleave", onMouseLeave);
            track.removeEventListener("touchstart", onTouchStart);
            track.removeEventListener("touchmove", onTouchMove);
            track.removeEventListener("touchend", onTouchEnd);
            track.removeEventListener("touchcancel", onTouchEnd);
        };
    }, [products]);

    if (products.length === 0) return null;

    return (
        <section className="py-16 overflow-hidden">
            <div className="container mx-auto px-4">
                {/* Header */}
                <div className="flex items-end justify-between mb-6">
                    <div>
                        <h2 className="text-3xl font-bold mb-1">
                            {language === "ar" ? "وصل حديثاً" : "New Arrivals"}
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            {language === "ar" ? "أحدث ما وصل إلى متجرنا" : "Just landed in store"}
                        </p>
                    </div>
                    <Link to="/products?filter=new">
                        <Button variant="ghost" size="sm" className="gap-1 text-primary">
                            {language === "ar" ? "عرض الكل" : "View all"}
                            <ArrowRight className={`h-4 w-4 ${language !== "en" ? "rotate-180" : ""}`} />
                        </Button>
                    </Link>
                </div>
            </div>

            {/* Scroll track */}
            <div
                ref={trackRef}
                dir="ltr"
                className="flex gap-5 overflow-x-auto pb-4 px-6"
                style={{
                    scrollbarWidth: "none",
                    msOverflowStyle: "none",
                    WebkitOverflowScrolling: "touch",
                    overscrollBehaviorX: "contain",
                }}
            >
                {products.map((product) => {
                    const image = getImage(product);
                    const color = getColor(product);
                    const name = getName(product);
                    const onSale = isSale(product);

                    return (
                        <div
                            key={product._id}
                            className="flex-shrink-0 w-60 rounded-2xl border bg-card overflow-hidden
                                       transition-transform duration-200 hover:-translate-y-1 cursor-pointer"
                        >
                            {/* Image */}
                            <Link to={`/product/${product._id}`} className="block">
                                <div className="relative h-64 bg-muted overflow-hidden">
                                    <img
                                        src={image}
                                        alt={name}
                                        className="w-full h-full object-cover"
                                        loading="lazy"
                                    />
                                    <span
                                        className={`absolute top-2 left-2 text-[10px] font-medium rounded-full px-2 py-0.5 ${
                                            onSale
                                                ? "bg-red-500 text-white"
                                                : "bg-foreground text-background"
                                        }`}
                                    >
                                        {onSale
                                            ? (language === "ar" ? "تخفيض" : "Sale")
                                            : (language === "ar" ? "جديد" : "New")}
                                    </span>
                                </div>
                            </Link>

                            {/* Body */}
                            <div className="p-3">
                                <p className="text-sm font-medium truncate mb-1">{name}</p>

                                {onSale ? (
                                    <span className="inline-block text-[10px] font-medium bg-red-500 text-white rounded-full px-2 py-0.5 mb-2">
                                        {language === "ar" ? "عرض خاص" : "on sale"}
                                    </span>
                                ) : (
                                    color && (
                                        <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                                            <span
                                                className="inline-block w-2 h-2 rounded-full border"
                                                style={{ backgroundColor: color }}
                                            />
                                            {color}
                                        </p>
                                    )
                                )}

                                {onSale ? (
                                    <div className="mb-2">
                                        <p className="text-base font-semibold text-red-500">
                                            ₪{product.salePrice}
                                        </p>
                                        <p className="text-xs text-muted-foreground line-through">
                                            ₪{product.customerPrice ?? 0}
                                        </p>
                                    </div>
                                ) : (
                                    <p className="text-base font-semibold mb-2">
                                        ₪{product.customerPrice ?? 0}
                                    </p>
                                )}

                                <button
                                    onClick={() => onAddToCart(product)}
                                    className="w-full text-xs py-1.5 rounded-lg border border-border
                                               hover:bg-muted transition-colors"
                                >
                                    {language === "ar" ? "أضف للسلة" : "Add to cart"}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
};