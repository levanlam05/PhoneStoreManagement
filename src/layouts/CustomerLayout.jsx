import React from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../contexts/CartContext";
import { getInitials } from "../utils/security";
import { STORE_CONTACT, phoneHref } from "../utils/contact";

const navClass = ({ isActive }) =>
  [
    "rounded-full px-4 py-2 text-sm font-semibold transition",
    isActive
      ? "bg-slate-950 text-white shadow-sm"
      : "text-slate-600 hover:bg-slate-100 hover:text-slate-950",
  ].join(" ");

export default function CustomerLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { totalQuantity } = useCart();

  const handleLogout = () => {
    logout();
    navigate("/store", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] font-['Be_Vietnam_Pro'] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur-xl">
        <div className="bg-slate-950 text-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-2 text-xs font-semibold">
            <div className="flex flex-wrap items-center gap-4">
              <a href={phoneHref} className="inline-flex items-center gap-2 hover:text-sky-200">
                <i className="fa-solid fa-phone-volume text-sky-300" />
                Hotline: {STORE_CONTACT.phone}
              </a>
              <a
                href={STORE_CONTACT.zaloUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 hover:text-sky-200"
              >
                <span className="grid h-5 w-5 place-items-center rounded-full bg-sky-500 text-[10px] font-black">
                  Z
                </span>
                Chat Zalo
              </a>
              <a
                href={STORE_CONTACT.facebookUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 hover:text-sky-200"
              >
                <i className="fa-brands fa-facebook-messenger text-sky-300" />
                Facebook
              </a>
            </div>
            <div className="hidden text-slate-300 md:block">
              Cam kết hàng chính hãng, hỗ trợ trả góp và giao hàng toàn quốc
            </div>
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate("/store")}
              className="flex items-center gap-3 text-left"
            >
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-950 text-lg font-black text-white shadow-lg shadow-slate-300">
                LM
              </span>
              <span>
                <span className="block text-2xl font-black tracking-tight text-slate-950">
                  {STORE_CONTACT.brandName}
                </span>
                <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  {STORE_CONTACT.tagline}
                </span>
              </span>
            </button>

            <div className="hidden items-center gap-3 lg:flex">
              <button
                type="button"
                onClick={() => navigate("/store")}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <i className="fa-solid fa-fire mr-2 text-amber-500" />
                Ưu đãi hôm nay
              </button>
              <button
                type="button"
                onClick={() => navigate("/cart")}
                className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700"
              >
                <i className="fa-solid fa-bag-shopping mr-2" />
                Giỏ hàng {totalQuantity > 0 ? `(${totalQuantity})` : ""}
              </button>
            </div>

            <div className="flex items-center gap-3">
              {isAuthenticated ? (
                <>
                  <div className="hidden items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 sm:flex">
                    <div className="grid h-10 w-10 place-items-center rounded-full bg-emerald-100 font-semibold text-emerald-700">
                      {getInitials(user?.name)}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{user?.name}</div>
                      <div className="text-xs text-slate-500">{user?.email}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-xl bg-slate-900 px-4 py-2 text-white transition hover:bg-slate-700"
                  >
                    Đăng xuất
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-white transition hover:bg-slate-700"
                >
                  Đăng nhập
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <NavLink to="/store" className={navClass}>
              Trang chủ
            </NavLink>
            <NavLink to="/cart" className={navClass}>
              Giỏ hàng
            </NavLink>
            <NavLink to="/my-orders" className={navClass}>
              Đơn của tôi
            </NavLink>
            <NavLink to="/profile" className={navClass}>
              Hồ sơ
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin/dashboard" className={navClass}>
                Quản trị
              </NavLink>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        {location.pathname === "/store" && (
          <div className="mb-6 overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-950 px-5 py-3 text-white">
              <div className="flex flex-wrap items-center gap-3 text-sm font-semibold">
                <span className="rounded-full bg-amber-400 px-3 py-1 text-xs uppercase tracking-[0.18em] text-slate-950">
                  Sale online
                </span>
                <span>Miễn phí tư vấn chọn máy, chốt đơn nhanh qua hotline hoặc Zalo.</span>
              </div>
              <a href={phoneHref} className="rounded-full bg-white px-4 py-2 text-sm font-bold text-slate-950">
                Gọi {STORE_CONTACT.phone}
              </a>
            </div>
            <div className="grid gap-3 px-5 py-4 text-sm font-semibold text-slate-700 md:grid-cols-4">
              <span className="inline-flex items-center gap-2">
                <i className="fa-solid fa-shield-halved text-emerald-600" />
                Hàng chính hãng
              </span>
              <span className="inline-flex items-center gap-2">
                <i className="fa-solid fa-truck-fast text-sky-600" />
                Giao nhanh toàn quốc
              </span>
              <span className="inline-flex items-center gap-2">
                <i className="fa-solid fa-rotate-left text-indigo-600" />
                Bảo hành rõ ràng
              </span>
              <span className="inline-flex items-center gap-2">
                <i className="fa-solid fa-qrcode text-slate-700" />
                Thanh toán VietQR
              </span>
            </div>
          </div>
        )}
        <Outlet />
      </main>

      <FloatingContact />

      <footer className="mt-10 border-t border-slate-200 bg-white pb-24 sm:pb-8">
        <div className="mx-auto grid max-w-7xl gap-6 px-6 py-8 md:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <div className="text-2xl font-black text-slate-950">{STORE_CONTACT.brandName}</div>
            <p className="mt-2 max-w-lg text-sm leading-7 text-slate-600">
              Tư vấn điện thoại, phụ kiện và ưu đãi theo nhu cầu sử dụng. Khách có thể đặt hàng
              trực tuyến, chuyển khoản VietQR và theo dõi trạng thái đơn trong tài khoản.
            </p>
          </div>
          <div className="space-y-2 text-sm text-slate-600">
            <div className="font-bold text-slate-900">Liên hệ</div>
            <a href={phoneHref} className="block hover:text-sky-700">
              Hotline: {STORE_CONTACT.phone}
            </a>
            <a href={STORE_CONTACT.zaloUrl} target="_blank" rel="noreferrer" className="block hover:text-sky-700">
              Zalo: zalo.me/0372518198
            </a>
            <a
              href={STORE_CONTACT.facebookUrl}
              target="_blank"
              rel="noreferrer"
              className="block hover:text-sky-700"
            >
              Facebook: levanlam.05
            </a>
          </div>
          <div className="space-y-2 text-sm text-slate-600">
            <div className="font-bold text-slate-900">Cam kết</div>
            <div>Thông tin sản phẩm rõ ràng</div>
            <div>Giá bán hiển thị minh bạch</div>
            <div>Hỗ trợ khách hàng trước và sau mua</div>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FloatingContact() {
  return (
    <div className="fixed bottom-4 left-4 z-40 flex max-w-[calc(100vw-8rem)] gap-1.5 rounded-full bg-[#0d8cff] p-1.5 shadow-xl shadow-sky-900/20">
      <a
        href={phoneHref}
        className="flex h-11 items-center justify-center gap-2 rounded-full bg-white/15 px-3 text-xs font-bold text-white transition hover:bg-white/25"
      >
        <i className="fa-solid fa-phone-volume text-sm" />
        <span className="hidden md:inline">Gọi ngay</span>
        <span className="hidden sm:inline">{STORE_CONTACT.phone}</span>
      </a>
      <a
        href={STORE_CONTACT.facebookUrl}
        target="_blank"
        rel="noreferrer"
        className="flex h-11 items-center justify-center gap-2 rounded-full bg-white/15 px-3 text-xs font-bold text-white transition hover:bg-white/25"
      >
        <i className="fa-brands fa-facebook-messenger text-sm" />
        <span className="hidden sm:inline">Facebook</span>
      </a>
      <a
        href={STORE_CONTACT.zaloUrl}
        target="_blank"
        rel="noreferrer"
        className="flex h-11 items-center justify-center gap-2 rounded-full bg-white/15 px-3 text-xs font-bold text-white transition hover:bg-white/25"
      >
        <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-[10px] font-black text-[#0d8cff]">
          Zalo
        </span>
        <span className="hidden sm:inline">Chat Zalo</span>
      </a>
    </div>
  );
}
