import React, { useMemo, useState } from "react";
import toast from "react-hot-toast";
import ProductModal from "../components/common/ProductModal";
import { useAuth } from "../contexts/AuthContext";
import { useData } from "../contexts/DataContext";
import { formatCurrency } from "../utils/formatters";
import {
  readFlashSaleBackup,
  removeFlashSaleBackup,
  upsertFlashSaleBackup,
} from "../utils/flashSaleStorage";
import { PERMISSIONS, ROLES } from "../utils/security";

export default function ProductPage() {
  const { products, addProduct, updateProduct, deleteProduct, loading } = useData();
  const { hasPermission, hasRole } = useAuth();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [flashBackupMap, setFlashBackupMap] = useState(() => readFlashSaleBackup());

  const [flashEditorProduct, setFlashEditorProduct] = useState(null);
  const [flashForm, setFlashForm] = useState({
    enabled: true,
    discountPercent: 10,
    flashPrice: 0,
    startAt: "",
    endAt: "",
  });

  const canCreate = hasPermission(PERMISSIONS.PRODUCT_CREATE) || hasRole(ROLES.ADMIN);
  const canUpdate = hasPermission(PERMISSIONS.PRODUCT_UPDATE) || hasRole(ROLES.ADMIN);
  const canDelete = hasPermission(PERMISSIONS.PRODUCT_DELETE) || hasRole(ROLES.ADMIN);

  const filteredProducts = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();
    return products.filter((product) => {
      if (!keyword) {
        return true;
      }

      return [product.id, product.name, product.brand, product.category]
        .join(" ")
        .toLowerCase()
        .includes(keyword);
    });
  }, [products, searchTerm]);

  const inventoryValue = useMemo(
    () =>
      products.reduce(
        (total, product) => total + Number(product.price || 0) * Number(product.stock || 0),
        0,
      ),
    [products],
  );

  const lowStockCount = useMemo(
    () => products.filter((product) => Number(product.stock || 0) <= 5).length,
    [products],
  );

  const flashStats = useMemo(() => {
    const now = new Date();
    const flashProducts = products
      .map((product) => mergeFlashSaleData(product, flashBackupMap))
      .filter((product) => isFlashSaleActive(product, now));

    const avgDiscount = flashProducts.length
      ? Math.round(
          flashProducts.reduce((sum, product) => sum + getFlashSaleDiscountPercent(product), 0) /
            flashProducts.length,
        )
      : 0;

    return {
      activeDeals: flashProducts.length,
      avgDiscount,
    };
  }, [flashBackupMap, products]);

  const handleDelete = async (id) => {
    if (!canDelete) {
      return;
    }

    if (!window.confirm(`Bạn có chắc muốn xóa sản phẩm mã ${id}?`)) {
      return;
    }

    try {
      await deleteProduct(id);
      removeFlashSaleBackup(id);
      setFlashBackupMap(readFlashSaleBackup());
      toast.success("Đã xóa sản phẩm.");
    } catch (error) {
      toast.error(error.message || "Không thể xóa sản phẩm.");
    }
  };

  const handleSave = async (productData) => {
    const existing = products.find((item) => item.id === productData.id);
    const payload = {
      ...existing,
      ...productData,
      price: Number(productData.price),
      stock: Number(productData.stock),
    };

    const isEditing = Boolean(productData.id);
    const allowed = isEditing ? canUpdate : canCreate;

    if (!allowed) {
      toast.error("Bạn không có quyền lưu sản phẩm.");
      return;
    }

    try {
      if (isEditing) {
        await updateProduct(productData.id, payload);
        toast.success("Đã cập nhật sản phẩm.");
      } else {
        await addProduct(payload);
        toast.success("Đã thêm sản phẩm mới.");
      }

      setIsModalOpen(false);
      setEditingProduct(null);
    } catch (error) {
      toast.error(error.message || "Không thể lưu sản phẩm.");
    }
  };

  const openFlashEditor = (product) => {
    const merged = mergeFlashSaleData(product, flashBackupMap);
    const originalPrice = Number(merged.price || 0);
    const percent = getFlashSaleDiscountPercent(merged) || 10;
    const flashPrice =
      getFlashSalePrice(merged) || Math.round((originalPrice * (100 - percent)) / 100);

    setFlashEditorProduct(product);
    setFlashForm({
      enabled: Boolean(merged.flashSaleEnabled),
      discountPercent: percent,
      flashPrice,
      startAt: toDateTimeLocalValue(merged.flashSaleStartAt),
      endAt: toDateTimeLocalValue(merged.flashSaleEndAt),
    });
  };

  const updateFlashPercent = (value) => {
    if (!flashEditorProduct) {
      return;
    }

    const originalPrice = Number(flashEditorProduct.price || 0);
    const nextPercent = Math.max(1, Math.min(95, Number(value) || 1));
    const nextFlashPrice = Math.round((originalPrice * (100 - nextPercent)) / 100);

    setFlashForm((previous) => ({
      ...previous,
      discountPercent: nextPercent,
      flashPrice: nextFlashPrice,
    }));
  };

  const updateFlashPrice = (value) => {
    if (!flashEditorProduct) {
      return;
    }

    const originalPrice = Number(flashEditorProduct.price || 0);
    const nextPrice = Math.max(1000, Math.round(Number(value) || 0));
    const safePrice = Math.min(nextPrice, Math.max(1000, originalPrice - 1000));
    const nextPercent = Math.max(
      1,
      Math.min(95, Math.round(((originalPrice - safePrice) / originalPrice) * 100)),
    );

    setFlashForm((previous) => ({
      ...previous,
      discountPercent: nextPercent,
      flashPrice: safePrice,
    }));
  };

  const saveFlashSale = async () => {
    if (!canUpdate) {
      toast.error("Bạn không có quyền cập nhật flash sale.");
      return;
    }

    if (!flashEditorProduct) {
      return;
    }

    const originalPrice = Number(flashEditorProduct.price || 0);

    if (flashForm.enabled) {
      if (flashForm.flashPrice <= 0 || flashForm.flashPrice >= originalPrice) {
        toast.error("Giá flash sale phải nhỏ hơn giá bán gốc.");
        return;
      }

      if (
        flashForm.startAt &&
        flashForm.endAt &&
        parseLocalDateTime(flashForm.endAt) <= parseLocalDateTime(flashForm.startAt)
      ) {
        toast.error("Thời gian kết thúc phải sau thời gian bắt đầu.");
        return;
      }
    }

    const backupPayload = flashForm.enabled
      ? {
          flashSaleEnabled: true,
          flashSalePercent: Math.round(flashForm.discountPercent),
          flashSalePrice: Math.round(flashForm.flashPrice),
          flashSaleStartAt: toIsoDateTime(flashForm.startAt),
          flashSaleEndAt: toIsoDateTime(flashForm.endAt),
        }
      : null;

    if (backupPayload) {
      upsertFlashSaleBackup(flashEditorProduct.id, backupPayload);
    } else {
      removeFlashSaleBackup(flashEditorProduct.id);
    }
    setFlashBackupMap(readFlashSaleBackup());

    try {
      await updateProduct(flashEditorProduct.id, {
        ...flashEditorProduct,
        flashSaleEnabled: flashForm.enabled,
        flashSalePercent: flashForm.enabled ? Math.round(flashForm.discountPercent) : null,
        flashSalePrice: flashForm.enabled ? Math.round(flashForm.flashPrice) : null,
        flashSaleStartAt: flashForm.enabled ? toIsoDateTime(flashForm.startAt) : null,
        flashSaleEndAt: flashForm.enabled ? toIsoDateTime(flashForm.endAt) : null,
      });

      setFlashEditorProduct(null);
      toast.success("Đã cập nhật flash sale.");
    } catch (error) {
      toast.error(error.message || "Không thể lưu flash sale.");
    }
  };

  return (
    <div className="mx-auto max-w-7xl animate-fade-in">
      <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-emerald-600">
            Danh mục & kho hàng
          </p>
          <h2 className="mt-3 text-3xl font-bold text-slate-900">Quản lý sản phẩm</h2>
          <p className="mt-2 max-w-2xl text-slate-600">
            Đồng bộ danh mục cho khu quản trị và storefront khách hàng trên cùng một nguồn API.
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setIsModalOpen(true);
            }}
            className="rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700"
          >
            <i className="fa-solid fa-box-open mr-2" />
            Thêm sản phẩm
          </button>
        )}
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-5">
        <StatCard label="Tổng sản phẩm" value={products.length} tone="slate" />
        <StatCard label="Giá trị tồn kho" value={formatCurrency(inventoryValue)} tone="green" />
        <StatCard label="Sắp hết hàng" value={`${lowStockCount} mẫu`} tone="amber" />
        <StatCard label="Deal flash sale" value={flashStats.activeDeals} tone="rose" />
        <StatCard label="Giảm trung bình" value={`${flashStats.avgDiscount}%`} tone="indigo" />
      </div>

      <div className="mb-6 rounded-[28px] border border-orange-200 bg-orange-50/80 p-5">
        <div className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-700">
          Quản lý Flash Sale
        </div>
        <p className="mt-2 text-sm text-orange-900">
          Chỉnh phần trăm giảm, giá flash và thời gian bắt đầu/kết thúc cho từng sản phẩm.
        </p>
      </div>

      <div className="mb-6">
        <div className="relative max-w-xl">
          <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Tìm theo mã, tên, thương hiệu hoặc danh mục..."
            className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1320px] table-fixed border-collapse text-left">
            <colgroup>
              <col className="w-[88px]" />
              <col className="w-[88px]" />
              <col className="w-[210px]" />
              <col className="w-[130px]" />
              <col className="w-[140px]" />
              <col className="w-[130px]" />
              <col className="w-[130px]" />
              <col className="w-[86px]" />
              <col className="w-[150px]" />
              <col className="w-[112px]" />
              <col className="w-[210px]" />
              <col className="w-[160px]" />
            </colgroup>
            <thead>
              <tr className="bg-slate-50 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
                <th className="sticky left-0 z-30 bg-slate-50 px-4 py-4 shadow-[1px_0_0_#e2e8f0]">Ảnh</th>
                <th className="sticky left-[88px] z-30 bg-slate-50 px-4 py-4 shadow-[1px_0_0_#e2e8f0]">Mã SP</th>
                <th className="sticky left-[176px] z-30 bg-slate-50 px-4 py-4 shadow-[1px_0_0_#e2e8f0]">Tên sản phẩm</th>
                <th className="px-4 py-4">Thương hiệu</th>
                <th className="px-4 py-4 text-center">Danh mục</th>
                <th className="px-4 py-4 text-right">Giá gốc</th>
                <th className="px-4 py-4 text-right">Giá flash</th>
                <th className="px-4 py-4 text-center">Giảm</th>
                <th className="px-4 py-4">Thời gian flash</th>
                <th className="px-4 py-4 text-center">Tồn kho</th>
                <th className="px-4 py-4">Mô tả</th>
                <th className="px-4 py-4 text-right">Thao tác</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan="12" className="px-6 py-12 text-center text-slate-500">
                    Đang tải danh mục sản phẩm...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="12" className="px-6 py-12 text-center text-slate-500">
                    Chưa có sản phẩm nào phù hợp.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const merged = mergeFlashSaleData(product, flashBackupMap);
                  const discountPercent = getFlashSaleDiscountPercent(merged);
                  const flashPrice = getFlashSalePrice(merged);

                  return (
                    <tr key={product.id} className="group hover:bg-slate-50/80">
                      <td className="sticky left-0 z-20 bg-white px-4 py-4 shadow-[1px_0_0_#e2e8f0] group-hover:bg-slate-50">
                        <div className="h-16 w-16 overflow-hidden rounded-2xl bg-slate-100">
                          {product.imageUrl ? (
                            <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full items-center justify-center text-slate-400">
                              <i className="fa-solid fa-image" />
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="sticky left-[88px] z-20 bg-white px-4 py-4 font-mono text-sm font-bold text-slate-700 shadow-[1px_0_0_#e2e8f0] group-hover:bg-slate-50">{product.id}</td>

                      <td className="sticky left-[176px] z-20 bg-white px-4 py-4 shadow-[1px_0_0_#e2e8f0] group-hover:bg-slate-50">
                        <div className="line-clamp-2 font-bold leading-6 text-slate-900">{product.name}</div>
                        <div className="mt-1 text-xs leading-5 text-slate-500">Hiển thị tại storefront</div>
                      </td>

                      <td className="px-4 py-4 font-medium text-slate-700">{product.brand}</td>

                      <td className="px-4 py-4 text-center">
                        <span className="inline-flex max-w-full justify-center rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                          {product.category}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-right text-sm font-bold text-slate-900">
                        {formatCurrency(product.price)}
                      </td>

                      <td className="px-4 py-4 text-right text-sm font-bold text-orange-700">
                        {Boolean(merged.flashSaleEnabled) && flashPrice > 0 ? formatCurrency(flashPrice) : "-"}
                      </td>

                      <td className="px-4 py-4 text-center">
                        {Boolean(merged.flashSaleEnabled) && discountPercent > 0 ? (
                          <span className="inline-flex rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700">
                            -{discountPercent}%
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>

                      <td className="px-4 py-4 text-xs leading-5 text-slate-600">
                        {merged.flashSaleStartAt || merged.flashSaleEndAt ? (
                          <div className="space-y-1">
                            <div>Bắt đầu: {formatDateTime(merged.flashSaleStartAt)}</div>
                            <div>Kết thúc: {formatDateTime(merged.flashSaleEndAt)}</div>
                          </div>
                        ) : (
                          <span>-</span>
                        )}
                      </td>

                      <td className="px-4 py-4 text-center">
                        <span
                          className={`inline-flex max-w-[96px] justify-center rounded-full px-3 py-1.5 text-xs font-semibold leading-5 ${
                            Number(product.stock) > 5
                              ? "bg-emerald-50 text-emerald-700"
                              : Number(product.stock) > 0
                                ? "bg-amber-50 text-amber-700"
                                : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {Number(product.stock) > 0 ? `${product.stock} sản phẩm` : "Hết hàng"}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-slate-600">
                        <p className="line-clamp-3 text-sm leading-6">{product.description}</p>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex flex-wrap justify-end gap-2">
                          {canUpdate && (
                            <button
                              type="button"
                              onClick={() => openFlashEditor(product)}
                              className="rounded-xl bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-700 transition hover:bg-orange-100"
                            >
                              Flash sale
                            </button>
                          )}

                          {canUpdate && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(product);
                                setIsModalOpen(true);
                              }}
                              className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                            >
                              Sửa
                            </button>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(product.id)}
                              className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                            >
                              Xóa
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <ProductModal
          product={editingProduct}
          onSave={handleSave}
          onClose={() => {
            setIsModalOpen(false);
            setEditingProduct(null);
          }}
        />
      )}

      {flashEditorProduct && (
        <FlashSaleModal
          product={flashEditorProduct}
          form={flashForm}
          onChange={setFlashForm}
          onChangePercent={updateFlashPercent}
          onChangePrice={updateFlashPrice}
          onClose={() => setFlashEditorProduct(null)}
          onSave={saveFlashSale}
        />
      )}
    </div>
  );
}

function FlashSaleModal({ product, form, onChange, onChangePercent, onChangePrice, onClose, onSave }) {
  const originalPrice = Number(product.price || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-5 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-[24px] border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-600">Flash Sale</p>
            <h3 className="mt-2 text-2xl font-bold text-slate-900">{product.name}</h3>
            <p className="mt-1 text-sm text-slate-500">Giá gốc: {formatCurrency(originalPrice)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-rose-500"
          >
            <i className="fa-solid fa-xmark text-xl" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <label className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <span className="font-semibold text-slate-700">Bật Flash Sale cho sản phẩm này</span>
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(event) => onChange((prev) => ({ ...prev, enabled: event.target.checked }))}
              className="h-4 w-4"
            />
          </label>

          <div className="grid gap-4 md:grid-cols-2">
            <label>
              <span className="mb-2 block text-sm font-semibold text-slate-700">Giảm phần trăm (%)</span>
              <input
                type="number"
                min="1"
                max="95"
                value={form.discountPercent}
                onChange={(event) => onChangePercent(event.target.value)}
                disabled={!form.enabled}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 disabled:cursor-not-allowed disabled:bg-slate-100"
              />
            </label>

            <label>
              <span className="mb-2 block text-sm font-semibold text-slate-700">Giá flash sale</span>
              <input
                type="number"
                min="1000"
                value={form.flashPrice}
                onChange={(event) => onChangePrice(event.target.value)}
                disabled={!form.enabled}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 disabled:cursor-not-allowed disabled:bg-slate-100"
              />
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label>
              <span className="mb-2 block text-sm font-semibold text-slate-700">Bắt đầu sale</span>
              <input
                type="datetime-local"
                value={form.startAt}
                onChange={(event) => onChange((prev) => ({ ...prev, startAt: event.target.value }))}
                disabled={!form.enabled}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 disabled:cursor-not-allowed disabled:bg-slate-100"
              />
            </label>

            <label>
              <span className="mb-2 block text-sm font-semibold text-slate-700">Kết thúc sale</span>
              <input
                type="datetime-local"
                value={form.endAt}
                onChange={(event) => onChange((prev) => ({ ...prev, endAt: event.target.value }))}
                disabled={!form.enabled}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100 disabled:cursor-not-allowed disabled:bg-slate-100"
              />
            </label>
          </div>

          <div className="rounded-2xl bg-slate-900 px-4 py-3 text-sm text-slate-200">
            Giá hiển thị tại storefront: <strong>{formatCurrency(form.flashPrice)}</strong>
            <span className="mx-1">|</span>
            Mức giảm: <strong>{form.discountPercent}%</strong>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onSave}
            className="rounded-2xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-500"
          >
            Lưu flash sale
          </button>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, tone }) {
  const tones = {
    slate: "bg-slate-900 text-white",
    green: "bg-emerald-600 text-white",
    amber: "bg-amber-500 text-white",
    rose: "bg-rose-500 text-white",
    indigo: "bg-indigo-500 text-white",
  };

  return (
    <div className={`rounded-[24px] p-5 shadow-sm ${tones[tone] || tones.slate}`}>
      <div className="text-sm font-medium opacity-90">{label}</div>
      <div className="mt-3 text-2xl font-bold">{value}</div>
    </div>
  );
}

function toDateTimeLocalValue(value) {
  if (!value) {
    return "";
  }

  const date = parseLocalDateTime(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const pad = (number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

function toIsoDateTime(value) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const pad = (number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function formatDateTime(value) {
  if (!value) {
    return "--";
  }

  const date = parseLocalDateTime(value);
  if (Number.isNaN(date.getTime())) {
    return "--";
  }

  return date.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getFlashSalePrice(product) {
  const basePrice = Number(product.price || 0);
  const salePrice = Number(product.flashSalePrice || 0);
  const percent = Number(product.flashSalePercent || 0);

  if (salePrice > 0 && salePrice < basePrice) {
    return Math.round(salePrice);
  }

  if (percent > 0 && percent < 100) {
    return Math.round((basePrice * (100 - percent)) / 100);
  }

  return 0;
}

function getFlashSaleDiscountPercent(product) {
  const basePrice = Number(product.price || 0);
  const salePrice = getFlashSalePrice(product);

  if (basePrice <= 0 || salePrice <= 0 || salePrice >= basePrice) {
    return 0;
  }

  return Math.round(((basePrice - salePrice) / basePrice) * 100);
}

function isFlashSaleActive(product, now = new Date()) {
  if (!Boolean(product.flashSaleEnabled)) {
    return false;
  }

  const salePrice = getFlashSalePrice(product);
  if (salePrice <= 0) {
    return false;
  }

  const startAt = parseLocalDateTime(product.flashSaleStartAt);
  const endAt = parseLocalDateTime(product.flashSaleEndAt);

  if (startAt && !Number.isNaN(startAt.getTime()) && now < startAt) {
    return false;
  }

  if (endAt && !Number.isNaN(endAt.getTime()) && now > endAt) {
    return false;
  }

  return true;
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
