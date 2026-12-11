import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../../../services/authService';
import { supabase } from '../../../services/supabaseClient';
import { Button } from '../../../components/common/Button';

export const ResetPasswordPage: React.FC = () => {
  // Trạng thái phát hiện người dùng truy cập từ link khôi phục trong email (recovery)
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);

  // Form yêu cầu gửi email
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Form đặt lại mật khẩu mới
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateSuccess, setUpdateSuccess] = useState(false);

  const [errorMessage, setErrorMessage] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    // 1. Kiểm tra hash hoặc query params xem có tín hiệu recovery từ Supabase Auth hay không
    const hash = window.location.hash || '';
    const search = window.location.search || '';
    const params = new URLSearchParams(search);

    if (
      hash.includes('type=recovery') ||
      hash.includes('access_token=') ||
      params.get('type') === 'recovery' ||
      params.has('code')
    ) {
      setIsRecoveryMode(true);
    }

    // 2. Lắng nghe sự kiện PASSWORD_RECOVERY từ Supabase Auth
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Xử lý gửi email liên kết khôi phục
  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMessage('Vui lòng nhập địa chỉ email của Thầy/Cô.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    try {
      await authService.resetPasswordForEmail(email);
      setIsSuccess(true);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMessage(error.message || 'Không thể gửi email khôi phục. Vui lòng kiểm tra lại địa chỉ email.');
    } finally {
      setIsLoading(false);
    }
  };

  // Xử lý cập nhật mật khẩu mới sau khi xác thực
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      setErrorMessage('Mật khẩu mới phải có tối thiểu 6 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp với mật khẩu mới.');
      return;
    }

    setIsUpdating(true);
    setErrorMessage('');
    try {
      await authService.updatePassword(newPassword);
      setUpdateSuccess(true);
      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 2500);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMessage(error.message || 'Không thể cập nhật mật khẩu. Phiên khôi phục có thể đã hết hạn.');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4 bg-gradient-to-br from-primary via-secondary to-indigo-950 font-sans">
      <div className="w-full max-w-md p-6 md:p-8 bg-white rounded-3xl shadow-2xl border border-white/20">
        <div className="text-center mb-6">
          <div className="w-14 h-14 mx-auto mb-3 bg-amber-500 text-slate-950 rounded-2xl flex items-center justify-center text-3xl font-black shadow-lg">
            🔑
          </div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">
            {isRecoveryMode ? 'Đặt Lại Mật Khẩu Mới' : 'Khôi phục Mật khẩu'}
          </h1>
          <p className="text-xs font-semibold text-slate-500 mt-1">
            {isRecoveryMode
              ? 'Tài khoản đã được xác thực an toàn qua liên kết email'
              : 'Nhập email tài khoản để nhận liên kết đặt lại mật khẩu an toàn'}
          </p>
        </div>

        {/* TH1: Người dùng truy cập từ Email (Chế độ Đặt mật khẩu mới) */}
        {isRecoveryMode ? (
          updateSuccess ? (
            <div className="text-center space-y-4">
              <div className="p-4 bg-emerald-50 text-emerald-800 rounded-2xl border border-emerald-200 text-sm font-medium leading-relaxed">
                🎉 <strong>Đổi mật khẩu thành công!</strong> Hệ thống đang tự động chuyển hướng về trang đăng nhập...
              </div>
              <Button onClick={() => navigate('/login')} variant="primary" size="lg" className="w-full">
                ĐĂNG NHẬP NGAY
              </Button>
            </div>
          ) : (
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              {errorMessage && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold leading-relaxed">
                  ⚠️ {errorMessage}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                  Mật khẩu mới (tối thiểu 6 ký tự):
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm font-medium text-slate-800 bg-slate-50 focus:bg-white focus:border-primary outline-none transition-all shadow-xs pr-11"
                    placeholder="Nhập mật khẩu mới..."
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 text-sm font-bold"
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPassword ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                  Xác nhận mật khẩu mới:
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm font-medium text-slate-800 bg-slate-50 focus:bg-white focus:border-primary outline-none transition-all shadow-xs"
                  placeholder="Nhập lại mật khẩu mới..."
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full font-bold shadow-md shadow-primary/20"
                isLoading={isUpdating}
              >
                LƯU MẬT KHẨU MỚI
              </Button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setIsRecoveryMode(false)}
                  className="text-xs font-bold text-slate-500 hover:text-primary transition-colors cursor-pointer"
                >
                  ← Yêu cầu gửi lại liên kết khác
                </button>
              </div>
            </form>
          )
        ) : (
          /* TH2: Người dùng yêu cầu gửi email khôi phục */
          isSuccess ? (
            <div className="text-center space-y-4">
              <div className="p-4 bg-emerald-50 text-emerald-800 rounded-2xl border border-emerald-200 text-sm font-medium leading-relaxed">
                ✅ Hệ thống đã gửi thư hướng dẫn khôi phục mật khẩu tới <strong>{email}</strong>. Vui lòng kiểm tra hộp thư (hoặc mục Spam).
              </div>
              <Button onClick={() => navigate('/login')} variant="primary" size="lg" className="w-full">
                QUAY LẠI ĐĂNG NHẬP
              </Button>
            </div>
          ) : (
            <form onSubmit={handleResetRequest} className="space-y-4">
              {errorMessage && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold leading-relaxed">
                  ⚠️ {errorMessage}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                  Địa chỉ Email tài khoản:
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm font-medium text-slate-800 bg-slate-50 focus:bg-white focus:border-primary outline-none transition-all shadow-xs"
                  placeholder="phanvanbo.6a6@thcs-tanhai.edu.vn"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full font-bold shadow-md shadow-primary/20"
                isLoading={isLoading}
              >
                GỬI LIÊN KẾT KHÔI PHỤC
              </Button>

              <div className="text-center pt-2">
                <Link to="/login" className="text-xs font-bold text-slate-500 hover:text-primary transition-colors">
                  ← Quay lại màn hình Đăng nhập
                </Link>
              </div>
            </form>
          )
        )}
      </div>
    </div>
  );
};
