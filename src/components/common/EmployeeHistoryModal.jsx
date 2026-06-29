import React from "react";

export default function EmployeeHistoryModal({ isOpen, onClose, employee }) {
  if (!isOpen || !employee) return null;

  const history = employee.resumeHistory || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900 bg-opacity-60 px-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50/50 px-8 py-5">
          <h3 className="text-xl font-bold text-gray-800">Lịch sử cập nhật hồ sơ</h3>
          <button
            onClick={onClose}
            className="text-gray-400 transition-all duration-300 hover:text-red-500 hover:rotate-90"
          >
            <i className="fa-solid fa-xmark text-2xl" />
          </button>
        </div>

        <div className="p-6">
          <p className="mb-4 text-sm text-slate-600">
            Nhân viên: <span className="font-semibold text-slate-800">{employee.name}</span>
          </p>

          {history.length === 0 ? (
            <div className="text-sm text-slate-500">Chưa có lần cập nhật hồ sơ nào.</div>
          ) : (
            <ul className="space-y-4">
              {history.map((entry, index) => (
                <li key={index} className="rounded-xl border border-slate-200 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-800">
                      {new Date(entry.updatedAt).toLocaleString("vi-VN")}
                    </span>
                    <span className="text-xs text-slate-500">
                      Phiên bản #{history.length - index}
                    </span>
                  </div>
                  <p className="whitespace-pre-line text-sm text-slate-700">{entry.value}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
