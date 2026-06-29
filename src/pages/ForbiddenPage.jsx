import React from "react";
import { Link } from "react-router-dom";

export default function ForbiddenPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-100 px-6">
      <div className="max-w-xl rounded-[2rem] border border-slate-200 bg-white p-10 text-center shadow-xl">
        <div className="text-xs uppercase tracking-[0.35em] text-red-400">403</div>
        <h1 className="mt-4 text-4xl font-black text-slate-900">Không có quyền truy cập</h1>
        <p className="mt-4 leading-8 text-slate-500">
          Tài khoản hiện tại của bạn không có quyền phù hợp để mở trang này.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link
            to="/store"
            className="rounded-2xl bg-slate-900 px-5 py-3 font-semibold text-white hover:bg-slate-700"
          >
            Về cửa hàng
          </Link>
          <Link
            to="/admin/dashboard"
            className="rounded-2xl border border-slate-200 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50"
          >
            Thử vào trang quản trị
          </Link>
        </div>
      </div>
    </div>
  );
}
