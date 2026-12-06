import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Inbox,
  Loader2,
  Lock,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AgeVerificationRequest,
  AgeVerificationSubmissionDraft,
  PasserbyProfile,
} from '../types';
import {
  buildDefaultPasserbyProfile,
  validateAgeVerificationDraft,
} from '../utils/archiveLogic';
import { compressImageFileToDataUrl, estimateDataUrlKb } from '../utils/imageUpload';

interface RealityCheckModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  isOwner: boolean;
  profile: PasserbyProfile | null;
  verificationRecord: AgeVerificationRequest | null;
  pendingInboxCount?: number;
  onSignIn: () => Promise<void>;
  onSubmitProof: (draft: AgeVerificationSubmissionDraft) => Promise<void>;
  onWithdrawRequest: () => Promise<void>;
  onEnterContaminated: () => void;
  onOpenOwnerInbox?: () => void;
}

export const RealityCheckModal: React.FC<RealityCheckModalProps> = ({
  isOpen,
  onClose,
  user,
  isOwner,
  profile,
  verificationRecord,
  pendingInboxCount = 0,
  onSignIn,
  onSubmitProof,
  onWithdrawRequest,
  onEnterContaminated,
  onOpenOwnerInbox,
}) => {
  const [proofImageUrl, setProofImageUrl] = useState('');
  const [declaredBirthYear, setDeclaredBirthYear] = useState('');
  const [note, setNote] = useState('');
  const [confirmedAdult, setConfirmedAdult] = useState(false);
  const [isEditingPending, setIsEditingPending] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadInfo, setUploadInfo] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setUploadInfo(null);
    setIsEditingPending(false);
    setConfirmedAdult(false);
    if (verificationRecord && verificationRecord.status !== 'approved') {
      setProofImageUrl(verificationRecord.proofImageUrl || '');
      setDeclaredBirthYear(
        verificationRecord.declaredBirthYear ? String(verificationRecord.declaredBirthYear) : ''
      );
      setNote(verificationRecord.note || '');
    } else {
      setProofImageUrl('');
      setDeclaredBirthYear('');
      setNote('');
    }
  }, [isOpen, verificationRecord]);

  if (!isOpen) return null;

  const activeProfile =
    user
      ? profile || buildDefaultPasserbyProfile(user.uid, user.displayName, user.photoURL)
      : null;

  const handleUploadProofFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setErrorMsg(null);
    setUploadInfo(null);
    try {
      const result = await compressImageFileToDataUrl(file, {
        maxWidth: 1024,
        maxHeight: 1024,
        maxChars: 260000,
      });
      setProofImageUrl(result.dataUrl);
      setUploadInfo(
        `Đã tải & nén ảnh minh chứng (${result.kb} KB · ${result.width}×${result.height}).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể đọc ảnh minh chứng đã chọn.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleSignInClick = async () => {
    setIsSigningIn(true);
    setErrorMsg(null);
    try {
      await onSignIn();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể đăng nhập Google.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeProfile) return;

    if (!confirmedAdult) {
      setErrorMsg('Vui lòng đánh dấu xác nhận bạn đã đủ 18 tuổi trước khi gửi minh chứng.');
      return;
    }

    const draft: AgeVerificationSubmissionDraft = {
      requesterName: activeProfile.displayName,
      requesterCallsign: activeProfile.callsign,
      declaredBirthYear: declaredBirthYear.trim() || undefined,
      note: note.trim() || undefined,
      proofImageUrl,
    };

    const check = validateAgeVerificationDraft(draft);
    if (!check.valid) {
      const firstErr = Object.values(check.errors)[0] || 'Vui lòng kiểm tra lại ảnh minh chứng.';
      setErrorMsg(firstErr);
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await onSubmitProof(draft);
      setIsEditingPending(false);
      setSuccessMsg(
        'Đã gửi ảnh minh chứng trực tiếp vào Hòm Thư Chủ Quán. Vui lòng chờ Chủ Quán xét duyệt để mở khóa Tần Số Ô Nhiễm.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể gửi minh chứng.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWithdraw = async () => {
    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await onWithdrawRequest();
      setProofImageUrl('');
      setDeclaredBirthYear('');
      setNote('');
      setIsEditingPending(false);
      setSuccessMsg('Đã thu hồi yêu cầu và xóa ảnh minh chứng khỏi hòm thư.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể thu hồi yêu cầu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const status = verificationRecord?.status ?? 'none';
  const showUploadForm =
    Boolean(user && !isOwner) &&
    (status === 'none' || status === 'rejected' || (status === 'pending' && isEditingPending));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040712]/85 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-verify-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        data-testid="age-verification-modal"
        className="retro-box w-full max-w-[540px] max-h-[92vh] flex flex-col overflow-hidden my-auto"
      >
        {/* Titlebar */}
        <div className="retro-titlebar shrink-0">
          <span className="font-bold truncate">
            SYSTEM://XAC_MINH_NHAN_TINH_18+.EXE
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ xác minh độ tuổi"
            className="w-6 h-6 bg-white text-[#002BFF] border border-[#070B19] font-black text-base leading-none flex items-center justify-center hover:bg-[#E11D48] hover:text-white"
          >
            ×
          </button>
        </div>

        {/* Weirdcore BSOD Header Banner */}
        <div className="relative p-4 text-white bg-gradient-to-br from-[#18040E] via-[#4C0519] to-[#002BFF] border-b-2 border-[#070B19] shrink-0">
          <div className="font-tech text-[10px] tracking-wider text-[#FFE4E6] uppercase">
            CỔNG KIỂM CHỨNG NHÂN TÍNH · PHÂN KHU 18+
          </div>
          <h2
            id="age-verify-modal-title"
            className="font-pixel text-2xl sm:text-3xl font-bold leading-tight mt-0.5"
          >
            Xác Minh Độ Tuổi · Tần Số Ô Nhiễm
          </h2>
          <p className="font-tech text-[11px] text-sky-100/90 mt-1 leading-relaxed">
            Các hồ sơ thuộc phân loại <strong>Tần Số Ô Nhiễm (CONTAMINATED // 汚染波長)</strong> bị niêm phong. Chỉ tài khoản đã gửi minh chứng ảnh và được <strong>Chủ Quán duyệt</strong> mới được phép truy cập.
          </p>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto bg-[var(--bg-surface)] space-y-4">
          {/* State 1: Guest not signed in */}
          {!user && (
            <div className="space-y-4">
              <div className="p-3.5 bg-[var(--bg-sub)] border-2 border-[var(--border)] space-y-2">
                <div className="flex items-center gap-2 font-pixel text-sm font-bold text-[var(--crimson)]">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>CẦN ĐĂNG NHẬP TÀI KHOẢN NGƯỜI SANG ĐƯỜNG</span>
                </div>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Quyền truy cập <strong>Tần Số Ô Nhiễm</strong> được cấp trực tiếp theo từng tài khoản Google sau khi Chủ Quán kiểm duyệt ảnh minh chứng trong Hòm Thư.
                </p>
                <ol className="text-xs text-[var(--text-main)] space-y-1 list-decimal list-inside pt-1">
                  <li>Đăng nhập Google để định danh tài khoản Người Sang Đường.</li>
                  <li>Tải ảnh minh chứng độ tuổi (che thông tin nhạy cảm, chỉ giữ rõ năm sinh).</li>
                  <li>Ảnh được gửi trực tiếp vào Hòm Thư Chủ Quán để xét duyệt mở khóa.</li>
                </ol>
              </div>

              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={handleSignInClick}
                  data-testid="age-verify-signin-btn"
                  className="px-4 py-2.5 bg-[#002BFF] text-white border-2 border-[#070B19] shadow-[3px_3px_0px_#070B19] hover:bg-[#1D4ED8] font-pixel text-xs sm:text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {isSigningIn ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  <span>
                    {isSigningIn ? 'ĐANG XÁC THỰC...' : 'ĐĂNG NHẬP GOOGLE ĐỂ XÁC MINH'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* State 2: Verified Owner */}
          {user && isOwner && (
            <div className="space-y-4">
              <div className="p-4 bg-[#070B19] text-white border-2 border-[#38BDF8] space-y-2">
                <div className="flex items-center gap-2 font-pixel text-base font-bold text-[#38BDF8]">
                  <ShieldCheck className="w-5 h-5" />
                  <span>CHỦ QUÁN · TỰ ĐỘNG MỞ KHÓA TẦN SỐ Ô NHIỄM</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Bạn đang đăng nhập bằng tài khoản Chủ Quán ({user.email}). Bạn có toàn quyền xem, đăng tải hồ sơ Tần Số Ô Nhiễm và xét duyệt ảnh minh chứng của Người Sang Đường trong Hòm Thư Chủ Quán.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {onOpenOwnerInbox && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenOwnerInbox();
                    }}
                    className="flex-1 px-3.5 py-2.5 bg-[#E11D48] text-white border-2 border-[#070B19] shadow-[3px_3px_0px_#070B19] hover:bg-[#BE123C] font-pixel text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Inbox className="w-4 h-4" />
                    <span>
                      MỞ HÒM THƯ CHỦ QUÁN
                      {pendingInboxCount > 0 ? ` (${pendingInboxCount} CHỜ)` : ''}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onEnterContaminated();
                    onClose();
                  }}
                  className="px-3.5 py-2.5 bg-[#002BFF] text-white border-2 border-[#070B19] shadow-[3px_3px_0px_#070B19] hover:bg-[#1D4ED8] font-pixel text-xs font-bold"
                >
                  VÀO TẦN SỐ Ô NHIỄM →
                </button>
              </div>
            </div>
          )}

          {/* State 3: Approved User */}
          {user && !isOwner && status === 'approved' && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/35 border-2 border-emerald-600 space-y-2">
                <div className="flex items-center gap-2 font-pixel text-base font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>[✓] ĐÃ XÁC MINH ĐỘ TUỔI 18+</span>
                </div>
                <p className="text-xs text-[var(--text-main)] leading-relaxed">
                  Chủ Quán đã phê duyệt minh chứng của tài khoản{' '}
                  <strong>{activeProfile?.displayName}</strong> ({activeProfile?.callsign}). Bạn hiện có toàn quyền truy cập các hồ sơ thuộc phân loại <strong>Tần Số Ô Nhiễm</strong>.
                </p>
                {verificationRecord?.ownerReply && (
                  <div className="p-2 bg-white dark:bg-[#070B19] border border-emerald-500/50 text-xs">
                    <span className="font-tech text-[10px] font-bold text-emerald-700 dark:text-emerald-300 block">
                      PHẢN HỒI TỪ CHỦ QUÁN:
                    </span>
                    <span>{verificationRecord.ownerReply}</span>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 border-2 border-[var(--border)] font-pixel text-xs font-bold"
                >
                  ĐÓNG
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onEnterContaminated();
                    onClose();
                  }}
                  className="px-4 py-2 bg-[#E11D48] text-white border-2 border-[#070B19] shadow-[3px_3px_0px_#070B19] hover:bg-[#BE123C] font-pixel text-xs font-bold"
                >
                  TRUY CẬP TẦN SỐ Ô NHIỄM →
                </button>
              </div>
            </div>
          )}

          {/* State 4: Pending Review */}
          {user && !isOwner && status === 'pending' && !isEditingPending && (
            <div className="space-y-4">
              <div className="p-4 bg-blue-50 dark:bg-blue-950/40 border-2 border-[#002BFF] space-y-2.5">
                <div className="flex items-center gap-2 font-pixel text-base font-bold text-[#002BFF] dark:text-[#60A5FA]">
                  <Clock className="w-4 h-4" />
                  <span>[⏳] ĐANG CHỜ CHỦ QUÁN XÉT DUYỆT</span>
                </div>
                <p className="text-xs text-[var(--text-main)] leading-relaxed">
                  Ảnh minh chứng của bạn đã được chuyển thẳng vào <strong>Hòm Thư Chủ Quán</strong>. Ngay khi Chủ Quán bấm duyệt, phân khu <strong>Tần Số Ô Nhiễm</strong> sẽ tự động mở khóa cho tài khoản này.
                </p>

                {verificationRecord?.proofImageUrl && (
                  <div className="border-2 border-[#070B19] bg-[#070B19] max-h-[200px] overflow-hidden flex items-center justify-center">
                    <img
                      src={verificationRecord.proofImageUrl}
                      alt="Ảnh minh chứng bạn đã gửi"
                      className="max-h-[200px] w-auto object-contain"
                    />
                  </div>
                )}

                {verificationRecord?.declaredBirthYear && (
                  <div className="font-tech text-[11px] text-[var(--text-muted)]">
                    Năm sinh khai báo:{' '}
                    <strong className="text-[var(--text-main)]">
                      {verificationRecord.declaredBirthYear}
                    </strong>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleWithdraw}
                  className="px-3 py-1.5 border border-[#E11D48] text-[#E11D48] hover:bg-[#E11D48] hover:text-white font-tech text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Thu hồi &amp; xóa ảnh</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsEditingPending(true)}
                  className="px-3.5 py-1.5 bg-[#002BFF] text-white border-2 border-[#070B19] shadow-[2px_2px_0px_#070B19] font-pixel text-xs font-bold"
                >
                  Cập nhật ảnh minh chứng
                </button>
              </div>
            </div>
          )}

          {/* State 5: Proof Upload / Resubmit Form */}
          {showUploadForm && (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {status === 'rejected' && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border-2 border-[#E11D48] space-y-1">
                  <div className="flex items-center gap-1.5 font-pixel text-xs font-bold text-[#E11D48]">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>MINH CHỨNG TRƯỚC ĐÓ CHƯA ĐƯỢC DUYỆT</span>
                  </div>
                  <p className="text-xs text-[var(--text-main)]">
                    {verificationRecord?.ownerReply ||
                      'Chủ Quán yêu cầu gửi lại ảnh minh chứng rõ năm sinh hơn.'}
                  </p>
                </div>
              )}

              <div className="p-3 bg-[var(--bg-sub)] border border-dashed border-[var(--border)] text-xs text-[var(--text-muted)] leading-relaxed space-y-1">
                <div className="font-tech text-[10px] font-bold text-[var(--cobalt)]">
                  ✦ HƯỚNG DẪN BẢO MẬT KHI GỬI MINH CHỨNG
                </div>
                <p>
                  Hãy che mờ số định danh, ảnh mặt hoặc địa chỉ — chỉ cần thể hiện rõ <strong>năm sinh (đủ 18 tuổi)</strong>. Ảnh chỉ gửi riêng tư vào Hòm Thư Chủ Quán, tuyệt đối không công khai.
                </p>
              </div>

              {/* Image Proof Uploader */}
              <div>
                <span className="block font-sans text-xs font-bold mb-1.5">
                  Ảnh Minh Chứng Độ Tuổi (Bắt buộc · JPG / PNG / WebP) *
                </span>
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-2.5 px-3 border-2 border-dashed border-[#E11D48] text-[#E11D48] bg-[var(--bg-sub)] hover:bg-[#E11D48]/5 font-sans text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60 transition-colors"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang nén &amp; xử lý ảnh minh chứng...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>
                        {proofImageUrl ? 'Chọn Ảnh Minh Chứng Khác Từ Máy' : 'Tải Ảnh Minh Chứng Từ Máy'}
                      </span>
                    </>
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  id="age-proof-file-input"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleUploadProofFile}
                  className="hidden"
                />

                {proofImageUrl && (
                  <div className="mt-2.5 space-y-1.5">
                    <div className="relative border-2 border-[#070B19] bg-[#070B19] max-h-[210px] overflow-hidden flex items-center justify-center">
                      <img
                        src={proofImageUrl}
                        alt="Xem trước ảnh minh chứng độ tuổi"
                        className="max-h-[210px] w-auto object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-tech text-[var(--text-muted)]">
                      <span>
                        {uploadInfo || `Ảnh đã sẵn sàng (${estimateDataUrlKb(proofImageUrl)} KB)`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setProofImageUrl('');
                          setUploadInfo(null);
                        }}
                        className="text-[#E11D48] font-bold hover:underline"
                      >
                        Gỡ ảnh
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="age-birth-year-input"
                    className="block font-sans text-xs font-bold mb-1"
                  >
                    Năm Sinh (Tùy chọn)
                  </label>
                  <input
                    id="age-birth-year-input"
                    type="number"
                    min={1920}
                    max={2015}
                    value={declaredBirthYear}
                    onChange={(e) => setDeclaredBirthYear(e.target.value)}
                    placeholder="VD: 2002"
                    className="w-full px-2.5 py-2 font-tech text-xs bg-[var(--bg-sub)] border border-[var(--border)]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="age-note-input"
                    className="block font-sans text-xs font-bold mb-1"
                  >
                    Ghi Chú Gửi Chủ Quán (Tùy chọn)
                  </label>
                  <input
                    id="age-note-input"
                    type="text"
                    maxLength={300}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ví dụ: Đã che thông tin cá nhân, chỉ để lộ năm sinh..."
                    className="w-full px-2.5 py-2 text-xs bg-[var(--bg-sub)] border border-[var(--border)]"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2 text-xs text-[var(--text-main)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={confirmedAdult}
                  onChange={(e) => setConfirmedAdult(e.target.checked)}
                  className="mt-0.5 accent-[#E11D48]"
                />
                <span>
                  Tôi xác nhận bản thân đã đủ <strong>18 tuổi</strong>, ảnh minh chứng là trung thực và đồng ý gửi riêng cho Chủ Quán xét duyệt.
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-dashed border-[var(--border)]">
                {isEditingPending && (
                  <button
                    type="button"
                    onClick={() => setIsEditingPending(false)}
                    className="px-3 py-2 border border-[var(--border)] font-pixel text-xs font-bold"
                  >
                    QUAY LẠI
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting || isUploading}
                  className="px-4 py-2 bg-[#E11D48] text-white border-2 border-[#070B19] shadow-[3px_3px_0px_#070B19] hover:bg-[#BE123C] disabled:opacity-50 font-pixel text-xs font-bold inline-flex items-center gap-1.5"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Inbox className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isSubmitting ? 'ĐANG GỬI...' : 'GỬI MINH CHỨNG VÀO HÒM THƯ CHỦ QUÁN'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {successMsg && (
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-600 text-xs text-emerald-700 dark:text-emerald-300">
              {successMsg}
            </div>
          )}

          {errorMsg && (
            <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-[#E11D48] text-xs text-[#E11D48]">
              {errorMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
