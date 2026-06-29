import React, { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../contexts/AuthContext";
import { PERMISSIONS, STORAGE_KEYS } from "../utils/security";

const PASSWORD_RULES = [
  { key: "length", label: "Ít nhất 8 ký tự", test: (value) => value.length >= 8 },
  { key: "upper", label: "Có chữ in hoa", test: (value) => /[A-Z]/.test(value) },
  { key: "number", label: "Có chữ số", test: (value) => /\d/.test(value) },
  { key: "special", label: "Có ký tự đặc biệt", test: (value) => /[^A-Za-z0-9]/.test(value) },
];

const initialRegisterState = {
  name: "",
  contact: "",
  password: "",
  confirmPassword: "",
};

function isEmailOrPhone(value) {
  const normalized = value.trim();
  if (!normalized) return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^[+]?[0-9\s\-().]{8,}$/;
  return emailRegex.test(normalized) || phoneRegex.test(normalized);
}

function getPasswordStrength(score) {
  if (score <= 1) return { label: "Yếu", bar: "w-1/4 bg-rose-500", text: "text-rose-500" };
  if (score === 2) return { label: "Trung bình", bar: "w-2/4 bg-amber-500", text: "text-amber-500" };
  if (score === 3) return { label: "Khá", bar: "w-3/4 bg-sky-500", text: "text-sky-500" };
  return { label: "Mạnh", bar: "w-full bg-emerald-500", text: "text-emerald-600" };
}

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, register, getDefaultRoute } = useAuth();
  const rememberedIdentifier =
    localStorage.getItem(STORAGE_KEYS.rememberedIdentifier) || "";

  const [activeTab, setActiveTab] = useState("login");
  const [loginData, setLoginData] = useState({
    identifier: rememberedIdentifier,
    password: "",
    rememberMe: Boolean(rememberedIdentifier),
  });
  const [registerData, setRegisterData] = useState(initialRegisterState);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const passwordChecks = useMemo(
    () =>
      PASSWORD_RULES.map((rule) => ({
        ...rule,
        passed: rule.test(registerData.password),
      })),
    [registerData.password],
  );

  const passwordScore = passwordChecks.filter((rule) => rule.passed).length;
  const passwordStrength = getPasswordStrength(passwordScore);
  const passwordsMatched =
    registerData.confirmPassword.length > 0 &&
    registerData.password === registerData.confirmPassword;

  const resolveTarget = (session) => {
    const requestedPath = location.state?.from?.pathname;
    return session.permissions?.includes(PERMISSIONS.DASHBOARD_VIEW)
      ? "/admin/dashboard"
      : requestedPath && requestedPath !== "/login"
        ? requestedPath
        : getDefaultRoute();
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const session = await login(loginData);
      if (loginData.rememberMe) {
        localStorage.setItem(
          STORAGE_KEYS.rememberedIdentifier,
          loginData.identifier.trim(),
        );
      } else {
        localStorage.removeItem(STORAGE_KEYS.rememberedIdentifier);
      }

      toast.success("Đăng nhập thành công.");
      navigate(resolveTarget(session), { replace: true });
    } catch (nextError) {
      setError(nextError.message || "Đăng nhập thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    if (!isEmailOrPhone(registerData.contact)) {
      setError("Vui lòng nhập email hoặc số điện thoại hợp lệ.");
      setSubmitting(false);
      return;
    }
    if (passwordScore < PASSWORD_RULES.length) {
      setError("Mật khẩu chưa đủ mạnh theo các tiêu chí bảo mật.");
      setSubmitting(false);
      return;
    }
    if (registerData.password !== registerData.confirmPassword) {
      setError("Mật khẩu nhập lại chưa khớp.");
      setSubmitting(false);
      return;
    }

    try {
      const session = await register(registerData);
      localStorage.setItem(
        STORAGE_KEYS.rememberedIdentifier,
        registerData.contact.trim(),
      );
      toast.success("Đăng ký thành công. Hệ thống đã đăng nhập cho bạn.");
      navigate(resolveTarget(session), { replace: true });
    } catch (nextError) {
      setError(nextError.message || "Đăng ký thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSocialClick = (provider) => {
    toast(
      `Đăng nhập ${provider} hiện mới ở mức giao diện. Nếu cần, mình sẽ nối OAuth thật ở bước tiếp theo.`,
      { icon: "ℹ️" },
    );
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[linear-gradient(180deg,_#eef5ff,_#f8fafc)] px-4 py-8 sm:px-6">
      <div className="grid w-full max-w-6xl overflow-hidden rounded-[32px] border border-slate-200 bg-white shadow-[0_30px_80px_rgba(15,23,42,0.12)] xl:grid-cols-[0.92fr_1.08fr]">
        <section className="border-b border-slate-200 bg-slate-950 px-7 py-8 text-white sm:px-10 sm:py-10 xl:border-b-0 xl:border-r xl:border-slate-800">
          <div className="max-w-lg">
            <div className="inline-flex rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium tracking-[0.18em] text-slate-300">
              XÁC THỰC TÀI KHOẢN
            </div>
            <h1 className="mt-6 text-3xl font-bold leading-tight sm:text-4xl">
              Đăng nhập và đăng ký theo cách gọn, rõ và dễ dùng.
            </h1>
            <p className="mt-4 text-base leading-8 text-slate-300">
              Khách hàng có thể tạo tài khoản để theo dõi đơn hàng và bảo hành.
              Nhân sự nội bộ sẽ được điều hướng vào khu quản trị đúng vai trò.
            </p>

            <div className="mt-8 space-y-3">
              <InfoRow
                title="Cho khách hàng"
                text="Dùng email hoặc số điện thoại để đăng nhập, mua hàng và xem lịch sử đơn."
              />
              <InfoRow
                title="Cho quản trị"
                text="Sau khi xác thực, hệ thống tự điều hướng về trang làm việc theo quyền."
              />
              <InfoRow
                title="Bảo mật"
                text="Kiểm tra độ mạnh mật khẩu ngay lúc đăng ký để giảm lỗi đầu vào."
              />
            </div>
          </div>
        </section>

        <section className="bg-white p-6 sm:p-8 lg:p-10">
          <div className="mx-auto max-w-xl">
            <div className="flex rounded-2xl bg-slate-100 p-1.5">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("login");
                  setError("");
                }}
                className={`flex-1 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  activeTab === "login"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("register");
                  setError("");
                }}
                className={`flex-1 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  activeTab === "register"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Đăng ký
              </button>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <SocialButton
                icon="fa-brands fa-google"
                label="Google"
                onClick={() => handleSocialClick("Google")}
              />
              <SocialButton
                icon="fa-brands fa-facebook-f"
                label="Facebook"
                onClick={() => handleSocialClick("Facebook")}
              />
            </div>

            <div className="my-6 flex items-center gap-3 text-sm text-slate-400">
              <div className="h-px flex-1 bg-slate-200" />
              hoặc dùng tài khoản hệ thống
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            {activeTab === "login" ? (
              <form onSubmit={handleLoginSubmit} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Email hoặc số điện thoại
                  </label>
                  <input
                    type="text"
                    value={loginData.identifier}
                    onChange={(event) =>
                      setLoginData((previous) => ({
                        ...previous,
                        identifier: event.target.value,
                      }))
                    }
                    className={inputClass()}
                    placeholder="example@gmail.com hoặc 0901234567"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Mật khẩu
                  </label>
                  <input
                    type="password"
                    value={loginData.password}
                    onChange={(event) =>
                      setLoginData((previous) => ({
                        ...previous,
                        password: event.target.value,
                      }))
                    }
                    className={inputClass()}
                    placeholder="Nhập mật khẩu"
                    required
                  />
                </div>

                <div className="flex flex-col gap-3 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={loginData.rememberMe}
                      onChange={(event) =>
                        setLoginData((previous) => ({
                          ...previous,
                          rememberMe: event.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    Ghi nhớ đăng nhập
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      toast(
                        "Chức năng quên mật khẩu chưa nối backend. Nếu cần, mình có thể làm luôn luồng reset mật khẩu bằng email hoặc SMS.",
                        { icon: "ℹ️" },
                      )
                    }
                    className="font-semibold text-emerald-600 transition hover:text-emerald-700"
                  >
                    Quên mật khẩu?
                  </button>
                </div>

                {error && <ErrorBox message={error} />}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-2xl bg-emerald-600 px-4 py-3.5 font-semibold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Tên khách hàng
                  </label>
                  <input
                    type="text"
                    value={registerData.name}
                    onChange={(event) =>
                      setRegisterData((previous) => ({
                        ...previous,
                        name: event.target.value,
                      }))
                    }
                    className={inputClass()}
                    placeholder="Nhập họ và tên"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Email hoặc số điện thoại
                  </label>
                  <input
                    type="text"
                    value={registerData.contact}
                    onChange={(event) =>
                      setRegisterData((previous) => ({
                        ...previous,
                        contact: event.target.value,
                      }))
                    }
                    className={inputClass()}
                    placeholder="Dùng để nhận đơn hàng và bảo hành"
                    required
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Mật khẩu
                    </label>
                    <input
                      type="password"
                      value={registerData.password}
                      onChange={(event) =>
                        setRegisterData((previous) => ({
                          ...previous,
                          password: event.target.value,
                        }))
                      }
                      className={inputClass()}
                      placeholder="Tạo mật khẩu"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Nhập lại mật khẩu
                    </label>
                    <input
                      type="password"
                      value={registerData.confirmPassword}
                      onChange={(event) =>
                        setRegisterData((previous) => ({
                          ...previous,
                          confirmPassword: event.target.value,
                        }))
                      }
                      className={inputClass()}
                      placeholder="Nhập lại mật khẩu"
                      required
                    />
                  </div>
                </div>

                <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-700">
                      Độ mạnh mật khẩu
                    </p>
                    <span className={`text-sm font-semibold ${passwordStrength.text}`}>
                      {passwordStrength.label}
                    </span>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full transition-all ${passwordStrength.bar}`}
                    />
                  </div>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {passwordChecks.map((rule) => (
                      <PasswordRule key={rule.key} passed={rule.passed}>
                        {rule.label}
                      </PasswordRule>
                    ))}
                    <PasswordRule passed={passwordsMatched}>
                      Mật khẩu nhập lại khớp
                    </PasswordRule>
                  </div>
                </div>

                {error && <ErrorBox message={error} />}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-2xl bg-slate-900 px-4 py-3.5 font-semibold text-white shadow-lg shadow-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "Đang tạo tài khoản..." : "Tạo tài khoản khách hàng"}
                </button>
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function InfoRow({ title, text }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4">
      <div className="text-sm font-semibold text-white">{title}</div>
      <p className="mt-1 text-sm leading-7 text-slate-300">{text}</p>
    </div>
  );
}

function SocialButton({ icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
    >
      <i className={icon} />
      Tiếp tục với {label}
    </button>
  );
}

function PasswordRule({ passed, children }) {
  return (
    <div
      className={`inline-flex items-center gap-2 text-sm ${
        passed ? "text-emerald-600" : "text-slate-500"
      }`}
    >
      <i className={`fa-solid ${passed ? "fa-circle-check" : "fa-circle"} text-xs`} />
      {children}
    </div>
  );
}

function ErrorBox({ message }) {
  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
      {message}
    </div>
  );
}

function inputClass() {
  return "w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-100";
}
