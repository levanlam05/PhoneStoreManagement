import React, { useEffect, useState } from "react";

const defaultForm = {
  id: "",
  name: "",
  brand: "",
  price: "",
  stock: "",
  category: "Điện thoại",
  description: "",
  imageUrl: "",
  technicalSpecifications: "",
};

const defaultSpecSections = [
  "Hiệu năng",
  "Bộ nhớ",
  "Màn hình",
  "Camera sau",
  "Camera trước",
  "Pin & Sạc",
  "Kết nối",
  "Thiết kế & Chất liệu",
  "Hệ điều hành",
].map((title) => ({ title, rows: [{ label: "", value: "" }] }));

export default function ProductModal({ product, onSave, onClose }) {
  const [formData, setFormData] = useState(defaultForm);
  const [specSections, setSpecSections] = useState(defaultSpecSections);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setFormData(product ? { ...defaultForm, ...product } : defaultForm);
    setSpecSections(parseSpecSections(product?.technicalSpecifications));
    setErrors({});
  }, [product]);

  const validateForm = () => {
    const nextErrors = {};

    if (!formData.name.trim()) {
      nextErrors.name = "Tên sản phẩm không được để trống.";
    }
    if (!formData.brand.trim()) {
      nextErrors.brand = "Thương hiệu không được để trống.";
    }
    if (!formData.price || Number(formData.price) <= 0) {
      nextErrors.price = "Giá bán phải lớn hơn 0.";
    }
    if (formData.stock === "" || Number(formData.stock) < 0) {
      nextErrors.stock = "Tồn kho không được âm.";
    }
    if (!formData.description.trim()) {
      nextErrors.description = "Mô tả sản phẩm không được để trống.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));

    if (errors[name]) {
      setErrors((previous) => ({ ...previous, [name]: "" }));
    }
  };

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setFormData((previous) => ({
        ...previous,
        imageUrl: String(reader.result || ""),
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!validateForm()) {
      return;
    }

    onSave({
      ...formData,
      price: parseFloat(formData.price),
      stock: parseInt(formData.stock, 10),
      technicalSpecifications: serializeSpecSections(specSections),
    });
  };

  const updateSpecSectionTitle = (sectionIndex, title) => {
    setSpecSections((previous) =>
      previous.map((section, index) => (index === sectionIndex ? { ...section, title } : section)),
    );
  };

  const updateSpecRow = (sectionIndex, rowIndex, field, value) => {
    setSpecSections((previous) =>
      previous.map((section, index) => {
        if (index !== sectionIndex) {
          return section;
        }

        return {
          ...section,
          rows: section.rows.map((row, currentRowIndex) =>
            currentRowIndex === rowIndex ? { ...row, [field]: value } : row,
          ),
        };
      }),
    );
  };

  const addSpecSection = () => {
    setSpecSections((previous) => [...previous, { title: "", rows: [{ label: "", value: "" }] }]);
  };

  const removeSpecSection = (sectionIndex) => {
    setSpecSections((previous) => previous.filter((_, index) => index !== sectionIndex));
  };

  const addSpecRow = (sectionIndex) => {
    setSpecSections((previous) =>
      previous.map((section, index) =>
        index === sectionIndex
          ? { ...section, rows: [...section.rows, { label: "", value: "" }] }
          : section,
      ),
    );
  };

  const removeSpecRow = (sectionIndex, rowIndex) => {
    setSpecSections((previous) =>
      previous.map((section, index) => {
        if (index !== sectionIndex) {
          return section;
        }

        const rows = section.rows.filter((_, currentRowIndex) => currentRowIndex !== rowIndex);
        return { ...section, rows: rows.length ? rows : [{ label: "", value: "" }] };
      }),
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-5 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-50 px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-emerald-600">
              Danh mục hàng hóa
            </p>
            <h3 className="mt-1 text-xl font-bold text-slate-900">
              {product ? "Cập nhật sản phẩm" : "Thêm sản phẩm mới"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Giữ form ngắn gọn để thao tác nhanh ngay trong trang quản trị.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-slate-400 transition hover:bg-slate-200 hover:text-rose-500"
          >
            <i className="fa-solid fa-xmark text-2xl" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_240px]">
              <div className="space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Tên sản phẩm *" error={errors.name}>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      className={inputClass(errors.name)}
                      placeholder="Ví dụ: iPhone 15 Pro Max 256GB"
                    />
                  </Field>

                  <Field label="Thương hiệu *" error={errors.brand}>
                    <select
                      name="brand"
                      value={formData.brand}
                      onChange={handleChange}
                      className={inputClass(errors.brand)}
                    >
                      <option value="">Chọn thương hiệu</option>
                      <option value="Apple">Apple</option>
                      <option value="Samsung">Samsung</option>
                      <option value="Xiaomi">Xiaomi</option>
                      <option value="Oppo">Oppo</option>
                      <option value="Vivo">Vivo</option>
                      <option value="Realme">Realme</option>
                      <option value="Nokia">Nokia</option>
                      <option value="Sony">Sony</option>
                    </select>
                  </Field>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <Field label="Danh mục">
                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleChange}
                      className={inputClass()}
                    >
                      <option value="Điện thoại">Điện thoại</option>
                      <option value="Phụ kiện">Phụ kiện</option>
                      <option value="Máy tính bảng">Máy tính bảng</option>
                    </select>
                  </Field>

                  <Field label="Giá bán *" error={errors.price}>
                    <input
                      type="number"
                      name="price"
                      value={formData.price}
                      onChange={handleChange}
                      min="0"
                      step="1000"
                      className={inputClass(errors.price)}
                      placeholder="29990000"
                    />
                  </Field>

                  <Field label="Tồn kho *" error={errors.stock}>
                    <input
                      type="number"
                      name="stock"
                      value={formData.stock}
                      onChange={handleChange}
                      min="0"
                      className={inputClass(errors.stock)}
                      placeholder="12"
                    />
                  </Field>
                </div>

                <Field label="Mô tả sản phẩm *" error={errors.description}>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={4}
                    className={inputClass(errors.description, true)}
                    placeholder="Nêu điểm nổi bật, cấu hình và thông tin ngắn để hiển thị ở khu khách hàng."
                  />
                </Field>

                <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Thông số kỹ thuật</h4>
                      <p className="mt-1 text-xs text-slate-500">
                        Admin có thể thêm, sửa hoặc xóa nhóm và từng dòng thông số.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addSpecSection}
                      className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
                    >
                      <i className="fa-solid fa-plus mr-2" />
                      Thêm nhóm
                    </button>
                  </div>

                  <div className="mt-4 space-y-4">
                    {specSections.map((section, sectionIndex) => (
                      <div key={`spec-section-${sectionIndex}`} className="rounded-2xl border border-slate-200 bg-white p-4">
                        <div className="flex gap-2">
                          <input
                            value={section.title}
                            onChange={(event) => updateSpecSectionTitle(sectionIndex, event.target.value)}
                            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
                            placeholder="Tên nhóm, ví dụ: Hiệu năng"
                          />
                          <button
                            type="button"
                            onClick={() => removeSpecSection(sectionIndex)}
                            className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-100"
                          >
                            Xóa
                          </button>
                        </div>

                        <div className="mt-3 space-y-2">
                          {section.rows.map((row, rowIndex) => (
                            <div key={`spec-row-${sectionIndex}-${rowIndex}`} className="grid gap-2 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_auto]">
                              <input
                                value={row.label}
                                onChange={(event) => updateSpecRow(sectionIndex, rowIndex, "label", event.target.value)}
                                className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
                                placeholder="CPU"
                              />
                              <input
                                value={row.value}
                                onChange={(event) => updateSpecRow(sectionIndex, rowIndex, "value", event.target.value)}
                                className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
                                placeholder="Apple A18 Pro"
                              />
                              <button
                                type="button"
                                onClick={() => removeSpecRow(sectionIndex, rowIndex)}
                                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <i className="fa-solid fa-trash" />
                              </button>
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => addSpecRow(sectionIndex)}
                          className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                        >
                          <i className="fa-solid fa-plus mr-2" />
                          Thêm dòng
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-4 rounded-[22px] border border-slate-200 bg-slate-50 p-4">
                <div className="overflow-hidden rounded-[18px] border border-slate-200 bg-white">
                  <div className="aspect-[4/3] w-full">
                    {formData.imageUrl ? (
                      <img
                        src={formData.imageUrl}
                        alt={formData.name || "Ảnh xem trước"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.15),_transparent_42%),linear-gradient(180deg,_#f8fafc,_#e2e8f0)] text-slate-400">
                        <div className="text-center">
                          <i className="fa-solid fa-image text-3xl" />
                          <p className="mt-2 text-xs font-medium">
                            Chưa có ảnh sản phẩm
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <label className="flex cursor-pointer items-center justify-center rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700">
                  <i className="fa-solid fa-upload mr-2" />
                  Tải ảnh từ máy
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>

                <Field label="Hoặc dán URL ảnh">
                  <input
                    type="text"
                    name="imageUrl"
                    value={formData.imageUrl}
                    onChange={handleChange}
                    className={inputClass()}
                    placeholder="https://..."
                  />
                </Field>

                <div className="rounded-2xl bg-slate-900 px-4 py-3 text-sm text-slate-100">
                  <p className="font-semibold">Gợi ý hiển thị</p>
                  <p className="mt-1 text-slate-300">
                    Ảnh ngang 4:3 hoặc ảnh dọc rõ sản phẩm sẽ hiển thị đẹp hơn ở
                    storefront khách hàng.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 bg-white px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700"
            >
              <i className="fa-solid fa-floppy-disk mr-2" />
              Lưu sản phẩm
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function parseSpecSections(value) {
  if (!value) {
    return cloneDefaultSpecSections();
  }

  try {
    const parsed = typeof value === "string" ? JSON.parse(value) : value;
    if (!Array.isArray(parsed)) {
      return cloneDefaultSpecSections();
    }

    const normalized = parsed
      .map((section) => ({
        title: String(section?.title || ""),
        rows: Array.isArray(section?.rows)
          ? section.rows.map((row) => ({
              label: String(row?.label || ""),
              value: String(row?.value || ""),
            }))
          : [],
      }))
      .filter((section) => section.title || section.rows.length);

    return normalized.length ? normalized : cloneDefaultSpecSections();
  } catch {
    return cloneDefaultSpecSections();
  }
}

function serializeSpecSections(sections) {
  const normalized = (sections || [])
    .map((section) => ({
      title: String(section.title || "").trim(),
      rows: (section.rows || [])
        .map((row) => ({
          label: String(row.label || "").trim(),
          value: String(row.value || "").trim(),
        }))
        .filter((row) => row.label || row.value),
    }))
    .filter((section) => section.title || section.rows.length);

  return normalized.length ? JSON.stringify(normalized) : "";
}

function cloneDefaultSpecSections() {
  return defaultSpecSections.map((section) => ({
    title: section.title,
    rows: section.rows.map((row) => ({ ...row })),
  }));
}

function Field({ label, children, error }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </label>
      {children}
      {error && <p className="mt-2 text-sm text-rose-500">{error}</p>}
    </div>
  );
}

function inputClass(hasError, isTextarea = false) {
  return [
    "w-full",
    isTextarea ? "resize-none" : "",
    "rounded-2xl border px-4 py-3 outline-none transition",
    hasError
      ? "border-rose-300 bg-rose-50 focus:border-rose-400 focus:ring-4 focus:ring-rose-100"
      : "border-slate-200 bg-white focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100",
  ]
    .filter(Boolean)
    .join(" ");
}
