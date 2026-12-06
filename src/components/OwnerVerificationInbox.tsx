import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eraser,
  Eye,
  Inbox,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type { AgeVerificationRequest } from '../types';

type InboxFilter = 'pending' | 'approved' | 'rejected' | 'all';

interface OwnerVerificationInboxProps {
  requests: AgeVerificationRequest[];
  onReview: (
    targetUserId: string,
    decision: 'approved' | 'rejected' | 'pending',
    ownerReply?: string
  ) => Promise<void>;
  onRedactProof: (targetUserId: string) => Promise<void>;
  onDeleteRequest: (targetUserId: string) => Promise<void>;
}

function formatViDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export const OwnerVerificationInbox: React.FC<OwnerVerificationInboxProps> = ({
  requests,
  onReview,
  onRedactProof,
  onDeleteRequest,
}) => {
  const [filter, setFilter] = useState<InboxFilter>('pending');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [lightboxItem, setLightboxItem] = useState<AgeVerificationRequest | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionInfo, setActionInfo] = useState<string | null>(null);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const r of requests) {
      if (r.status === 'pending') pending += 1;
      else if (r.status === 'approved') approved += 1;
      else rejected += 1;
    }
    return { pending, approved, rejected, all: requests.length };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    if (filter === 'all') return requests;
    return requests.filter((r) => r.status === filter);
  }, [requests, filter]);

  const runAction = async (
    uid: string,
    fn: () => Promise<void>,
    successText: string
  ) => {
    setBusyId(uid);
    setActionError(null);
    setActionInfo(null);
    try {
      await fn();
      setActionInfo(successText);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Thao tác thất bại.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-3.5 bg-[#070B19] text-white border-2 border-[#E11D48] space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-pixel text-base font-bold text-[#FFE4E6]">
            <Inbox className="w-4 h-4 text-[#E11D48]" />
            <span>HÒM THƯ XÁC MINH ĐỘ TUỔI · CHỦ QUÁN</span>
          </div>
          <span className="px-2 py-0.5 bg-[#E11D48] text-white font-tech text-[10px] font-bold">
            {counts.pending} CHỜ DUYỆT
          </span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          Minh chứng người dùng gửi từ mục <strong>[?] NHÂN TÍNH</strong> sẽ chuyển trực tiếp vào đây. Chỉ khi bạn bấm <strong>DUYỆT</strong>, tài khoản đó mới được máy chủ mở khóa truy cập các hồ sơ <strong>Tần Số Ô Nhiễm (18+)</strong>. Sau khi duyệt, bạn có thể xóa ảnh minh chứng để bảo vệ riêng tư mà vẫn giữ quyền 18+ cho tài khoản.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-3">
        {(
          [
            { id: 'pending', label: `Chờ Duyệt (${counts.pending})` },
            { id: 'approved', label: `Đã Duyệt (${counts.approved})` },
            { id: 'rejected', label: `Từ Chối (${counts.rejected})` },
            { id: 'all', label: `Tất Cả (${counts.all})` },
          ] as Array<{ id: InboxFilter; label: string }>
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 font-pixel text-xs font-bold border-2 transition-colors ${
                active
                  ? tab.id === 'pending'
                    ? 'bg-[#E11D48] text-white border-[#070B19] shadow-[2px_2px_0px_#070B19]'
                    : 'bg-[#002BFF] text-white border-[#070B19] shadow-[2px_2px_0px_#070B19]'
                  : 'bg-white dark:bg-[#050814] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-[#002BFF]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {actionInfo && (
        <div className="p-2.5 bg-blue-50 dark:bg-blue-950/40 border border-[#002BFF] text-xs text-[#002BFF] dark:text-[#93C5FD]">
          {actionInfo}
        </div>
      )}
      {actionError && (
        <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-[#E11D48] text-xs text-[#E11D48]">
          {actionError}
        </div>
      )}

      {filteredRequests.length === 0 ? (
        <div className="p-8 text-center border-2 border-dashed border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#050814] space-y-2">
          <Inbox className="w-7 h-7 mx-auto text-slate-400" />
          <div className="font-pixel text-base font-bold text-slate-700 dark:text-slate-200">
            Hòm thư mục này hiện đang trống
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Khi Người Sang Đường gửi ảnh minh chứng từ [?] NHÂN TÍNH, thư sẽ tự động cập nhật trực tiếp tại đây.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((item) => {
            const isBusy = busyId === item.userId;
            const draftReply =
              replyDrafts[item.userId] !== undefined
                ? replyDrafts[item.userId]
                : item.ownerReply || '';

            return (
              <div
                key={item.userId}
                className={`p-4 border-2 bg-[#F8FAFC] dark:bg-[#050814] space-y-3 ${
                  item.status === 'pending'
                    ? 'border-[#E11D48]'
                    : item.status === 'approved'
                      ? 'border-emerald-600'
                      : 'border-slate-400 dark:border-slate-700'
                }`}
              >
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-dashed border-slate-300 dark:border-slate-700">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-pixel text-base font-bold text-[#070B19] dark:text-white">
                        {item.requesterName}
                      </span>
                      <span className="font-tech text-[11px] text-[#002BFF] dark:text-[#60A5FA]">
                        {item.requesterCallsign}
                      </span>
                      {item.declaredBirthYear && (
                        <span className="px-1.5 py-0.5 bg-[#070B19] text-[#38BDF8] font-tech text-[10px] font-bold">
                          NĂM SINH: {item.declaredBirthYear}
                        </span>
                      )}
                    </div>
                    <div className="font-tech text-[10px] text-slate-500 mt-0.5">
                      Gửi lúc: {formatViDateTime(item.submittedAt)} · UID: {item.userId.slice(0, 12)}…
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 font-tech text-[10px] font-bold inline-flex items-center gap-1 ${
                      item.status === 'pending'
                        ? 'bg-[#E11D48] text-white'
                        : item.status === 'approved'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-700 text-slate-100'
                    }`}
                  >
                    {item.status === 'pending' && <Clock className="w-3 h-3" />}
                    {item.status === 'approved' && <ShieldCheck className="w-3 h-3" />}
                    {item.status === 'rejected' && <ShieldAlert className="w-3 h-3" />}
                    <span>
                      {item.status === 'pending'
                        ? 'CHỜ DUYỆT'
                        : item.status === 'approved'
                          ? 'ĐÃ DUYỆT 18+'
                          : 'ĐÃ TỪ CHỐI'}
                    </span>
                  </span>
                </div>

                {/* Body: Proof Thumbnail + Note & Reply */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-start">
                  <div className="sm:col-span-5">
                    {item.proofImageUrl ? (
                      <button
                        type="button"
                        onClick={() => setLightboxItem(item)}
                        className="group relative w-full aspect-[4/3] border-2 border-[#070B19] dark:border-slate-600 bg-[#070B19] overflow-hidden block"
                        title="Bấm để phóng to ảnh minh chứng"
                      >
                        <img
                          src={item.proofImageUrl}
                          alt={`Ảnh minh chứng của ${item.requesterName}`}
                          className="w-full h-full object-contain"
                        />
                        <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 bg-[#040712]/90 text-white border border-white/40 font-tech text-[10px] font-bold inline-flex items-center gap-1 group-hover:bg-[#002BFF]">
                          <Eye className="w-3 h-3" />
                          <span>Phóng to</span>
                        </span>
                      </button>
                    ) : (
                      <div className="w-full aspect-[4/3] border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E22] flex flex-col items-center justify-center p-3 text-center">
                        <Eraser className="w-5 h-5 text-slate-400 mb-1" />
                        <span className="font-tech text-[10px] text-slate-500">
                          Ảnh minh chứng đã được Chủ Quán xóa để bảo mật
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="sm:col-span-7 space-y-2.5">
                    {item.note && (
                      <div className="p-2.5 bg-white dark:bg-[#080E22] border border-slate-300 dark:border-slate-700 text-xs">
                        <div className="font-tech text-[10px] font-bold text-[#002BFF] dark:text-[#60A5FA] mb-0.5">
                          LỜI NHẮN TỪ NGƯỜI GỬI:
                        </div>
                        <p className="text-slate-700 dark:text-slate-200 whitespace-pre-line">
                          {item.note}
                        </p>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor={`owner-reply-${item.userId}`}
                        className="block font-tech text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-1"
                      >
                        PHẢN HỒI CỦA CHỦ QUÁN (HIỂN THỊ CHO NGƯỜI GỬI · TÙY CHỌN):
                      </label>
                      <input
                        id={`owner-reply-${item.userId}`}
                        type="text"
                        maxLength={300}
                        value={draftReply}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [item.userId]: e.target.value,
                          }))
                        }
                        placeholder="Ví dụ: Đã duyệt mở khóa 18+ hoặc Ảnh mờ năm sinh, vui lòng gửi lại..."
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#080E22] border border-slate-300 dark:border-slate-700"
                      />
                    </div>

                    {/* Action Controls */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {item.status !== 'approved' ? (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runAction(
                                item.userId,
                                () => onReview(item.userId, 'approved', draftReply),
                                `Đã duyệt và mở khóa Tần Số Ô Nhiễm cho ${item.requesterName}.`
                              )
                            }
                            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white border-2 border-[#070B19] shadow-[2px_2px_0px_#070B19] font-pixel text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>DUYỆT (MỞ 18+)</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runAction(
                                item.userId,
                                () =>
                                  onReview(
                                    item.userId,
                                    'rejected',
                                    draftReply || 'Minh chứng chưa rõ năm sinh, vui lòng chụp rõ hơn và gửi lại.'
                                  ),
                                `Đã từ chối yêu cầu của ${item.requesterName}.`
                              )
                            }
                            className="px-3 py-1.5 bg-white dark:bg-[#080E22] text-[#E11D48] border-2 border-[#E11D48] hover:bg-[#E11D48] hover:text-white font-pixel text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>TỪ CHỐI</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              item.userId,
                              () =>
                                onReview(
                                  item.userId,
                                  'rejected',
                                  draftReply || 'Chủ Quán đã thu hồi quyền truy cập Tần Số Ô Nhiễm.'
                                ),
                              `Đã thu hồi quyền truy cập Tần Số Ô Nhiễm của ${item.requesterName}.`
                            )
                          }
                          className="px-3 py-1.5 bg-white dark:bg-[#080E22] text-[#E11D48] border-2 border-[#E11D48] hover:bg-[#E11D48] hover:text-white font-pixel text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50"
                        >
                          <ShieldOff className="w-3.5 h-3.5" />
                          <span>THU HỒI QUYỀN 18+</span>
                        </button>
                      )}

                      {item.proofImageUrl && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              item.userId,
                              () => onRedactProof(item.userId),
                              `Đã xóa ảnh minh chứng của ${item.requesterName} (giữ nguyên trạng thái duyệt).`
                            )
                          }
                          title="Xóa ảnh minh chứng sau khi kiểm tra để bảo mật thông tin người dùng"
                          className="px-2.5 py-1.5 border border-slate-400 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-[#002BFF] hover:text-[#002BFF] font-tech text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-50"
                        >
                          <Eraser className="w-3 h-3" />
                          <span>Xóa Ảnh</span>
                        </button>
                      )}

                      {confirmDeleteId === item.userId ? (
                        <div className="inline-flex items-center gap-1 ml-auto">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runAction(
                                item.userId,
                                async () => {
                                  await onDeleteRequest(item.userId);
                                  setConfirmDeleteId(null);
                                },
                                `Đã xóa thư xác minh của ${item.requesterName}.`
                              )
                            }
                            className="px-2 py-1 bg-[#E11D48] text-white font-tech text-[10px] font-bold"
                          >
                            Xác Nhận Xóa
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 border border-slate-300 dark:border-slate-700 font-tech text-[10px]"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(item.userId)}
                          className="ml-auto px-2 py-1.5 text-slate-500 hover:text-[#E11D48] font-tech text-[11px] inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Xóa Thư</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Fullscreen Proof Image Lightbox */}
      {lightboxItem?.proofImageUrl && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#040712]/90"
          role="dialog"
          aria-modal="true"
          aria-label={`Ảnh minh chứng của ${lightboxItem.requesterName}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxItem(null);
          }}
        >
          <div className="max-w-3xl w-full bg-[#070B19] border-2 border-white shadow-[8px_8px_0px_#E11D48] overflow-hidden">
            <div className="px-3.5 py-2 bg-[#002BFF] text-white flex items-center justify-between gap-2 font-tech text-xs font-bold">
              <span>
                MINH CHỨNG: {lightboxItem.requesterName} ({lightboxItem.requesterCallsign})
                {lightboxItem.declaredBirthYear
                  ? ` · Năm sinh khai báo: ${lightboxItem.declaredBirthYear}`
                  : ''}
              </span>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Đóng ảnh phóng to"
                className="w-6 h-6 bg-[#E11D48] text-white flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-4 flex items-center justify-center max-h-[80vh] overflow-auto bg-[#040712]">
              <img
                src={lightboxItem.proofImageUrl}
                alt={`Minh chứng độ tuổi của ${lightboxItem.requesterName}`}
                className="max-w-full max-h-[72vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
