import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import { storeApi } from "../services/api";
import { formatCurrency } from "../utils/formatters";
import { readFlashSaleBackup } from "../utils/flashSaleStorage";
import { PERMISSIONS } from "../utils/security";
import { STORE_CONTACT, phoneHref } from "../utils/contact";
import StoreChatbot from "../components/store/StoreChatbot";

export default function StorefrontPage() {
  const navigate = useNavigate();
  const { isAuthenticated, hasPermission } = useAuth();
  const { addToCart } = useCart();

  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [brandFilter, setBrandFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);
  const [stockChanges, setStockChanges] = useState({});
  const [countdownNow, setCountdownNow] = useState(() => Date.now());
  const [flashBackupMap, setFlashBackupMap] = useState(() => readFlashSaleBackup());
  const [specProduct, setSpecProduct] = useState(null);

  const previousStockMapRef = useRef(new Map());

  const loadProducts = useCallback(async (showLoader = false) => {
    if (showLoader) {
      setLoading(true);
    }

    try {
      const data = await storeApi.listProducts();
      const nextProducts = Array.isArray(data) ? data : [];
      const nextStockChanges = {};

      nextProducts.forEach((product) => {
        const nextStock = Number(product.stock || 0);
        const previousStock = previousStockMapRef.current.get(product.id);
        if (typeof previousStock === "number") {
          const delta = nextStock - previousStock;
          if (delta !== 0) {
            nextStockChanges[product.id] = delta;
          }
        }
      });

      previousStockMapRef.current = new Map(
        nextProducts.map((product) => [product.id, Number(product.stock || 0)]),
      );

      setProducts(nextProducts);
      setStockChanges(nextStockChanges);
      setLastUpdatedAt(new Date());
      setError("");
    } catch (nextError) {
      setError(nextError.message || "Không thể tải danh sách sản phẩm.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts(true).catch(() => {});
  }, [loadProducts]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdownNow(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const refreshOnFocus = () => {
      setFlashBackupMap(readFlashSaleBackup());
      loadProducts(false).catch(() => {});
    };

    const refreshInterval = window.setInterval(() => {
      loadProducts(false).catch(() => {});
    }, 15000);

    window.addEventListener("focus", refreshOnFocus);
    document.addEventListener("visibilitychange", refreshOnFocus);

    return () => {
      window.clearInterval(refreshInterval);
      window.removeEventListener("focus", refreshOnFocus);
      document.removeEventListener("visibilitychange", refreshOnFocus);
    };
  }, [loadProducts]);

  const productsWithFlash = useMemo(
    () => products.map((product) => mergeFlashSaleData(product, flashBackupMap)),
    [flashBackupMap, products],
  );

  const brandOptions = useMemo(
    () => ["ALL", ...new Set(productsWithFlash.map((product) => product.brand).filter(Boolean))],
    [productsWithFlash],
  );

  const filteredProducts = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    return productsWithFlash.filter((product) => {
      const matchesBrand = brandFilter === "ALL" || product.brand === brandFilter;
      const matchesKeyword =
        !keyword ||
        [product.name, product.brand, product.category, product.description]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(keyword);

      return matchesBrand && matchesKeyword;
    });
  }, [brandFilter, productsWithFlash, searchTerm]);

  const stats = useMemo(
    () => ({
      total: productsWithFlash.length,
      available: productsWithFlash.filter((product) => Number(product.stock || 0) > 0).length,
      brands: new Set(productsWithFlash.map((product) => product.brand).filter(Boolean)).size,
    }),
    [productsWithFlash],
  );

  const featuredProducts = useMemo(() => filteredProducts.slice(0, 2), [filteredProducts]);

  const inventoryReference = useMemo(
    () => Math.max(...productsWithFlash.map((product) => Number(product.stock || 0)), 1),
    [productsWithFlash],
  );

  const activeFlashSaleProducts = useMemo(() => {
    const now = new Date(countdownNow);

    return productsWithFlash
      .filter((product) => Number(product.stock || 0) > 0)
      .map((product) => {
        const flashSale = getActiveFlashSale(product, now);
        return flashSale ? { ...product, flashSale } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b.flashSale.discountPercent - a.flashSale.discountPercent)
      .slice(0, 6);
  }, [countdownNow, productsWithFlash]);

  const flashSaleEndsAt = useMemo(() => {
    const activeEndTimes = activeFlashSaleProducts
      .map((product) => product.flashSale.endAt)
      .filter(Boolean)
      .map((value) => parseLocalDateTime(value).getTime())
      .filter((value) => Number.isFinite(value) && value > countdownNow)
      .sort((a, b) => a - b);

    if (activeEndTimes.length > 0) {
      return activeEndTimes[0];
    }

    const defaultEnd = new Date(countdownNow);
    const slotEndHour = Math.floor(defaultEnd.getHours() / 2) * 2 + 2;
    defaultEnd.setHours(slotEndHour, 0, 0, 0);
    if (defaultEnd.getTime() <= countdownNow) {
      defaultEnd.setHours(defaultEnd.getHours() + 2);
    }
    return defaultEnd.getTime();
  }, [activeFlashSaleProducts, countdownNow]);

  const flashSaleSnapshot = useMemo(
    () => ({
      activeDeals: activeFlashSaleProducts.length,
      soldFast: activeFlashSaleProducts.filter((product) => Number(product.stock || 0) <= 8).length,
      syncingAt: lastUpdatedAt
        ? lastUpdatedAt.toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        : "--:--:--",
    }),
    [activeFlashSaleProducts, lastUpdatedAt],
  );

  const handleAddToCart = (product, flashSale) => {
    if (!isAuthenticated || !hasPermission(PERMISSIONS.CART_MANAGE)) {
      navigate("/login", { replace: false });
      return;
    }

    const effectivePrice = flashSale ? flashSale.flashPrice : Number(product.price || 0);

    addToCart(
      {
        ...product,
        price: effectivePrice,
        originalPrice: Number(product.price || 0),
        flashSalePercent: flashSale?.discountPercent || 0,
      },
      1,
    );

    toast.success(
      flashSale
        ? `Đã thêm ${product.name} với giá Flash Sale vào giỏ hàng.`
        : `Đã thêm ${product.name} vào giỏ hàng.`,
    );
  };

  return (
    <div className="space-y-8 font-['Be_Vietnam_Pro']">
      <StoreChatbot />
      <ProfessionalBanner
        stats={stats}
        featuredProducts={featuredProducts}
        countdownNow={countdownNow}
        navigate={navigate}
      />
      <section className="hidden overflow-hidden rounded-[2rem] border border-rose-100 bg-[radial-gradient(circle_at_10%_0%,_rgba(251,113,133,0.18),_transparent_35%),radial-gradient(circle_at_100%_0%,_rgba(34,197,94,0.18),_transparent_32%),linear-gradient(160deg,_#fff7ed,_#ffffff_42%,_#f0fdf4)] shadow-sm">
        <div className="grid gap-8 px-6 py-7 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-rose-600">
              <i className="fa-solid fa-sparkles" />
              Cửa hàng trực tuyến
            </div>
            <h1 className="mt-4 text-3xl font-black leading-tight text-slate-900 lg:text-5xl">
              Flash Sale rõ ràng, tồn kho thời gian thực, chốt đơn nhanh.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-8 text-slate-600">
              Trải nghiệm mua sắm được tối ưu để khách thấy ngay khuyến mãi, đếm ngược và
              mức tồn kho cập nhật liên tục từ hệ thống.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("danh-sach-san-pham")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Mua ngay
              </button>
              <button
                type="button"
                onClick={() => navigate("/cart")}
                className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Mở giỏ hàng
              </button>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <HeroStat label="Mẫu đang bán" value={stats.total} />
              <HeroStat label="Còn hàng" value={stats.available} />
              <HeroStat label="Thương hiệu" value={stats.brands} />
            </div>
          </div>

          <div className="grid gap-4">
            {featuredProducts.map((product) => {
              const flashSale = getActiveFlashSale(product, new Date(countdownNow));

              return (
                <article
                  key={product.id}
                  className="grid gap-4 rounded-[24px] border border-white/80 bg-white/80 p-4 shadow-sm backdrop-blur sm:grid-cols-[112px_minmax(0,1fr)]"
                >
                  <div className="overflow-hidden rounded-[18px] bg-slate-200">
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full min-h-[120px] items-center justify-center text-slate-400">
                        <i className="fa-solid fa-mobile-screen-button text-3xl" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">{product.brand}</div>
                    <h2 className="mt-2 text-xl font-bold text-slate-900">{product.name}</h2>
                    <p className="mt-2 line-clamp-2 text-sm leading-7 text-slate-600">{product.description}</p>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-lg font-bold text-slate-900">
                          {formatCurrency(flashSale ? flashSale.flashPrice : product.price)}
                        </div>
                        {flashSale && (
                          <div className="text-xs text-slate-400 line-through">{formatCurrency(product.price)}</div>
                        )}
                      </div>
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600">Còn {product.stock}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="rounded-[2rem] border border-orange-200 bg-[radial-gradient(circle_at_top,_rgba(251,146,60,0.22),_rgba(255,237,213,0.92)_45%,_#ffffff_100%)] p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-orange-700">
              <i className="fa-solid fa-bolt" />
              Flash Sale
            </div>
            <h2 className="mt-3 text-3xl font-black text-slate-900">Deal nổi bật trong ngày</h2>
            <p className="mt-2 max-w-2xl text-slate-600">
              Các mẫu máy đang có giá tốt, số lượng có hạn và được cập nhật liên tục để khách chọn nhanh.
            </p>
          </div>
          <FlashCountdown targetTime={flashSaleEndsAt} now={countdownNow} />
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <HeroStat label="Deal đang chạy" value={flashSaleSnapshot.activeDeals} />
          <HeroStat label="Sắp hết hàng" value={flashSaleSnapshot.soldFast} />
          <HeroStat label="Cập nhật lúc" value={flashSaleSnapshot.syncingAt} />
        </div>

        {activeFlashSaleProducts.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-orange-300 bg-white/80 p-5 text-sm text-slate-600">
            Hiện chưa có deal nào đang mở. Bạn vẫn có thể xem toàn bộ sản phẩm bên dưới hoặc liên hệ để được báo giá.
          </div>
        ) : (
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {activeFlashSaleProducts.map((product) => {
              const stock = Number(product.stock || 0);
              const delta = stockChanges[product.id];
              const progress = Math.min(100, Math.round((stock / inventoryReference) * 100));

              return (
                <article
                  key={`flash-${product.id}`}
                  className="rounded-[1.5rem] border border-orange-200 bg-white/90 p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white">-{product.flashSale.discountPercent}%</span>
                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">{product.brand || "Flash deal"}</span>
                  </div>

                  <h3 className="mt-3 min-h-[56px] text-xl font-black leading-tight text-slate-900">{product.name}</h3>

                  <div className="mt-3 flex items-end gap-2">
                    <div className="text-2xl font-black text-orange-600">{formatCurrency(product.flashSale.flashPrice)}</div>
                    <div className="pb-1 text-sm text-slate-400 line-through">{formatCurrency(product.flashSale.originalPrice)}</div>
                  </div>

                  <div className="mt-2 text-xs text-slate-500">Kết thúc: {formatDateTime(product.flashSale.endAt)}</div>

                  <div className="mt-4 h-2 rounded-full bg-orange-100">
                    <div
                      className={`h-full rounded-full ${stock <= 5 ? "bg-rose-500" : "bg-emerald-500"}`}
                      style={{ width: `${Math.max(progress, 6)}%` }}
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-700">Còn {stock} sản phẩm</span>
                    <InventoryPulse delta={delta} />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddToCart(product, product.flashSale)}
                    disabled={!stock}
                    className="mt-4 w-full rounded-2xl bg-orange-600 px-4 py-3 font-semibold text-white transition hover:bg-orange-500 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {stock ? "Chốt deal ngay" : "Hết deal"}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="grid gap-4 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm lg:grid-cols-[minmax(0,1fr)_240px]">
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">Tìm kiếm sản phẩm</label>
          <div className="relative">
            <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 outline-none focus:border-emerald-500 focus:bg-white"
              placeholder="Tìm theo tên, thương hiệu hoặc mô tả"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">Thương hiệu</label>
          <select
            value={brandFilter}
            onChange={(event) => setBrandFilter(event.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-emerald-500 focus:bg-white"
          >
            {brandOptions.map((brand) => (
              <option key={brand} value={brand}>{brand === "ALL" ? "Tất cả thương hiệu" : brand}</option>
            ))}
          </select>
        </div>
      </section>

      {loading && <div className="text-slate-500">Đang tải sản phẩm...</div>}
      {error && <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-600">{error}</div>}

      {!loading && !error && filteredProducts.length === 0 && (
        <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">Không có sản phẩm phù hợp với bộ lọc hiện tại.</div>
      )}

      {!loading && !error && filteredProducts.length > 0 && (
        <section id="danh-sach-san-pham" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-xs uppercase tracking-[0.3em] text-slate-400">Danh mục sản phẩm</div>
              <h2 className="mt-2 text-3xl font-bold text-slate-900">Chọn mẫu máy phù hợp với nhu cầu</h2>
            </div>
            <div className="text-sm text-slate-500">Đang hiển thị <strong>{filteredProducts.length}</strong> sản phẩm</div>
          </div>

          <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product) => {
              const stock = Number(product.stock || 0);
              const progress = Math.max(6, Math.min(100, Math.round((stock / inventoryReference) * 100)));
              const flashSale = getActiveFlashSale(product, new Date(countdownNow));

              return (
                <article
                  key={product.id}
                  className="flex h-full flex-col overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-full w-full object-cover transition duration-500 hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.15),_transparent_35%),linear-gradient(180deg,_#f8fafc,_#e2e8f0)] text-slate-400">
                        <i className="fa-solid fa-mobile-screen-button text-5xl" />
                      </div>
                    )}

                    <div className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-slate-700 backdrop-blur">{product.brand}</div>
                    <div className="absolute right-4 top-4 rounded-full bg-slate-950/80 px-3 py-1 text-xs font-semibold text-white">{product.category || "Điện thoại"}</div>

                    {flashSale && (
                      <div className="absolute bottom-4 left-4 rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white">Flash -{flashSale.discountPercent}%</div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex-1">
                      <h3 className="min-h-[64px] text-2xl font-bold leading-tight text-slate-900">{product.name}</h3>
                      <p className="mt-3 min-h-[84px] line-clamp-3 leading-7 text-slate-500">{product.description || "Chưa có mô tả cho sản phẩm này."}</p>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-4 rounded-[24px] bg-slate-50 p-4">
                      <div>
                        <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Giá bán</div>
                        <div className="mt-2 text-2xl font-black text-slate-900">{formatCurrency(flashSale ? flashSale.flashPrice : product.price)}</div>
                        {flashSale && <div className="text-xs text-slate-400 line-through">{formatCurrency(product.price)}</div>}
                      </div>

                      <div className="text-right">
                        <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Tồn kho</div>
                        <div className="mt-2 flex items-center justify-end gap-2 text-2xl font-black text-slate-900">
                          {product.stock}
                          <InventoryPulse delta={stockChanges[product.id]} compact />
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 h-1.5 rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full ${stock <= 5 ? "bg-rose-500" : "bg-emerald-500"}`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddToCart(product, flashSale)}
                      disabled={!product.stock}
                      className="mt-5 w-full rounded-2xl bg-slate-900 px-4 py-3 font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      {product.stock ? "Thêm vào giỏ hàng" : "Hết hàng"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpecProduct(product)}
                      className="mt-3 w-full rounded-2xl border border-rose-200 bg-white px-4 py-3 font-semibold text-rose-600 transition hover:bg-rose-50"
                    >
                      Thông số kỹ thuật
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        </section>
      )}

      {specProduct && (
        <TechnicalSpecificationsModal
          product={specProduct}
          onClose={() => setSpecProduct(null)}
        />
      )}
    </div>
  );
}

function TechnicalSpecificationsModal({ product, onClose }) {
  const sections = parseTechnicalSpecifications(product?.technicalSpecifications);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-3 py-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[22px] bg-white shadow-2xl">
        <div className="relative bg-red-600 px-12 py-5 text-center text-white">
          <h3 className="text-lg font-black uppercase tracking-wide">Thông số kỹ thuật</h3>
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/25 text-white transition hover:bg-white/35"
            aria-label="Đóng thông số kỹ thuật"
          >
            <i className="fa-solid fa-xmark text-xl" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-5">
          {sections.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
              Chưa có thông số kỹ thuật cho sản phẩm này.
            </div>
          ) : (
            <div className="space-y-5">
              {sections.map((section, sectionIndex) => (
                <section key={`${section.title}-${sectionIndex}`}>
                  <h4 className="mb-3 text-xl font-bold text-slate-950">{section.title}</h4>
                  <div className="overflow-hidden rounded-2xl border border-slate-200">
                    <table className="w-full border-collapse text-left text-sm sm:text-base">
                      <tbody>
                        {section.rows.map((row, rowIndex) => (
                          <tr key={`${row.label}-${rowIndex}`} className={rowIndex % 2 === 0 ? "bg-slate-100" : "bg-white"}>
                            <th className="w-[42%] border-r border-slate-200 px-3 py-3 font-bold text-slate-950 sm:px-4">
                              {row.label}
                            </th>
                            <td className="px-3 py-3 text-slate-900 sm:px-4">{row.value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 bg-white px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-red-600 px-4 py-3 font-bold text-white transition hover:bg-red-700"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

function ProfessionalBanner({ stats, featuredProducts, countdownNow, navigate }) {
  return (
    <section className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-xl shadow-slate-200/70">
      <div className="relative grid min-h-[520px] gap-8 bg-slate-950 px-6 py-8 text-white lg:grid-cols-[1.02fr_0.98fr] lg:px-10 lg:py-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,_rgba(56,189,248,0.28),_transparent_28%),radial-gradient(circle_at_85%_10%,_rgba(16,185,129,0.22),_transparent_26%),linear-gradient(135deg,_#020617_0%,_#0f172a_46%,_#111827_100%)]" />

        <div className="relative z-10 flex max-w-2xl flex-col justify-center">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-sky-100">
            <i className="fa-solid fa-crown text-amber-300" />
            {STORE_CONTACT.brandName}
          </div>
          <h1 className="mt-5 text-4xl font-black leading-tight text-white lg:text-6xl">
            Điện thoại chính hãng, săn deal đẹp, đặt hàng nhanh.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-8 text-slate-300">
            Chọn iPhone, Samsung và các mẫu máy đang bán với giá hiển thị rõ ràng.
            Tư vấn trực tiếp qua hotline, Zalo hoặc Facebook trước khi đặt hàng.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById("danh-sach-san-pham")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="rounded-2xl bg-sky-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-sky-950/30 transition hover:bg-sky-400"
            >
              Mua ngay
            </button>
            <a
              href={phoneHref}
              className="rounded-2xl bg-white px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-slate-100"
            >
              <i className="fa-solid fa-phone mr-2 text-sky-500" />
              {STORE_CONTACT.phone}
            </a>
            <button
              type="button"
              onClick={() => navigate("/cart")}
              className="rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              Mở giỏ hàng
            </button>
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            <HeroStat label="Mẫu đang bán" value={stats.total} dark />
            <HeroStat label="Còn hàng" value={stats.available} dark />
            <HeroStat label="Thương hiệu" value={stats.brands} dark />
          </div>
        </div>

        <div className="relative z-10 grid content-center gap-4">
          {featuredProducts.map((product) => {
            const flashSale = getActiveFlashSale(product, new Date(countdownNow));

            return (
              <article
                key={`banner-${product.id}`}
                className="grid gap-4 rounded-[24px] border border-white/15 bg-white/10 p-4 shadow-2xl shadow-slate-950/20 backdrop-blur sm:grid-cols-[132px_minmax(0,1fr)]"
              >
                <div className="overflow-hidden rounded-[18px] bg-slate-800">
                  {product.imageUrl ? (
                    <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full min-h-[132px] items-center justify-center text-slate-500">
                      <i className="fa-solid fa-mobile-screen-button text-3xl" />
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-200">
                    {product.brand}
                  </div>
                  <h2 className="mt-2 text-xl font-bold text-white">{product.name}</h2>
                  <p className="mt-2 line-clamp-2 text-sm leading-7 text-slate-300">{product.description}</p>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-lg font-bold text-white">
                        {formatCurrency(flashSale ? flashSale.flashPrice : product.price)}
                      </div>
                      {flashSale && (
                        <div className="text-xs text-slate-500 line-through">
                          {formatCurrency(product.price)}
                        </div>
                      )}
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                      Còn {product.stock}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}

          <div className="grid gap-3 rounded-[24px] border border-amber-300/30 bg-amber-300/10 p-4 text-sm text-amber-50 sm:grid-cols-3">
            <div className="font-semibold">
              <i className="fa-solid fa-gift mr-2 text-amber-300" />
              Ưu đãi theo ngày
            </div>
            <div className="font-semibold">
              <i className="fa-solid fa-shield-heart mr-2 text-emerald-300" />
              Bảo hành rõ ràng
            </div>
            <div className="font-semibold">
              <i className="fa-solid fa-comments mr-2 text-sky-300" />
              Tư vấn trước mua
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroStat({ label, value, dark = false }) {
  return (
    <div
      className={`rounded-[22px] border px-4 py-4 ${
        dark ? "border-white/15 bg-white/10" : "border-slate-200 bg-slate-50"
      }`}
    >
      <div className={`text-xs uppercase tracking-[0.2em] ${dark ? "text-slate-300" : "text-slate-400"}`}>
        {label}
      </div>
      <div className={`mt-2 text-3xl font-bold ${dark ? "text-white" : "text-slate-900"}`}>{value}</div>
    </div>
  );
}

function FlashCountdown({ targetTime, now }) {
  const remaining = Math.max(0, targetTime - now);
  const hours = String(Math.floor(remaining / 3600000)).padStart(2, "0");
  const minutes = String(Math.floor((remaining % 3600000) / 60000)).padStart(2, "0");
  const seconds = String(Math.floor((remaining % 60000) / 1000)).padStart(2, "0");

  return (
    <div className="min-w-[220px] rounded-3xl border border-orange-200 bg-white/90 px-5 py-4 text-center shadow-sm">
      <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Còn lại</div>
      <div className="mt-2 font-mono text-3xl font-black text-orange-600">{hours}:{minutes}:{seconds}</div>
      <div className="mt-1 text-xs text-slate-500">kết thúc phiên flash sale</div>
    </div>
  );
}

function InventoryPulse({ delta, compact = false }) {
  const classes = compact ? "text-xs font-semibold" : "rounded-full px-2 py-1 text-xs font-semibold";

  if (!delta) {
    return <span className={`${classes} text-slate-400 ${compact ? "" : "bg-slate-100"}`}>realtime</span>;
  }

  if (delta < 0) {
    return <span className={`${classes} text-rose-600 ${compact ? "" : "bg-rose-50"}`}>{delta} tồn</span>;
  }

  return <span className={`${classes} text-emerald-600 ${compact ? "" : "bg-emerald-50"}`}>+{delta} tồn</span>;
}

function getActiveFlashSale(product, now = new Date()) {
  if (!Boolean(product.flashSaleEnabled)) {
    return null;
  }

  const originalPrice = Number(product.price || 0);
  if (originalPrice <= 0) {
    return null;
  }

  const startAt = parseLocalDateTime(product.flashSaleStartAt);
  const endAt = parseLocalDateTime(product.flashSaleEndAt);

  if (startAt && !Number.isNaN(startAt.getTime()) && now < startAt) {
    return null;
  }

  if (endAt && !Number.isNaN(endAt.getTime()) && now > endAt) {
    return null;
  }

  let flashPrice = Number(product.flashSalePrice || 0);

  if (!(flashPrice > 0 && flashPrice < originalPrice)) {
    const percent = Number(product.flashSalePercent || 0);
    if (percent <= 0 || percent >= 100) {
      return null;
    }
    flashPrice = Math.round((originalPrice * (100 - percent)) / 100);
  }

  if (!(flashPrice > 0 && flashPrice < originalPrice)) {
    return null;
  }

  return {
    originalPrice,
    flashPrice,
    discountPercent: Math.round(((originalPrice - flashPrice) / originalPrice) * 100),
    startAt: product.flashSaleStartAt || null,
    endAt: product.flashSaleEndAt || null,
  };
}

function formatDateTime(value) {
  if (!value) {
    return "--";
  }

  const date = parseLocalDateTime(value);
  if (Number.isNaN(date.getTime())) {
    return "--";
  }

  return date.toLocaleString("vi-VN");
}

function parseLocalDateTime(value) {
  if (!value) {
    return new Date(NaN);
  }

  if (value instanceof Date) {
    return value;
  }

  if (typeof value === "string") {
    const match = value.match(
      /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/,
    );
    if (match) {
      const [, year, month, day, hour, minute, second = "0"] = match;
      return new Date(
        Number(year),
        Number(month) - 1,
        Number(day),
        Number(hour),
        Number(minute),
        Number(second),
      );
    }
  }

  return new Date(value);
}

function parseTechnicalSpecifications(value) {
  if (!value) {
    return [];
  }

  try {
    const parsed = typeof value === "string" ? JSON.parse(value) : value;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((section) => ({
        title: String(section?.title || "").trim(),
        rows: Array.isArray(section?.rows)
          ? section.rows
              .map((row) => ({
                label: String(row?.label || "").trim(),
                value: String(row?.value || "").trim(),
              }))
              .filter((row) => row.label || row.value)
          : [],
      }))
      .filter((section) => section.title && section.rows.length);
  } catch {
    return [];
  }
}

function mergeFlashSaleData(product, flashBackupMap) {
  if (!product) {
    return product;
  }

  const hasBackendConfiguredFlash =
    Boolean(product.flashSaleEnabled) ||
    Number(product.flashSalePercent || 0) > 0 ||
    Number(product.flashSalePrice || 0) > 0 ||
    Boolean(product.flashSaleStartAt) ||
    Boolean(product.flashSaleEndAt);

  if (hasBackendConfiguredFlash) {
    return product;
  }

  const backup = flashBackupMap?.[product.id];
  if (!backup) {
    return product;
  }

  return {
    ...product,
    ...backup,
  };
}
