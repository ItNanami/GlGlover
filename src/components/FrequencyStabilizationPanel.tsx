import React, { useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Heart,
  Loader2,
  Lock,
  LogIn,
  MessageSquare,
  Radio,
  Send,
  ShieldCheck,
  Trash2,
  Unlock,
  User as UserIcon,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  EntityComment,
  PasserbyProfile,
  StabilizationState,
} from '../types';
import {
  sanitizeDisplayImageUrl,
  validateCommentContent,
} from '../utils/archiveLogic';

interface FrequencyStabilizationPanelProps {
  user: User | null;
  isOwner: boolean;
  profile: PasserbyProfile | null;
  stabilization: StabilizationState;
  likeCount: number;
  comments: EntityComment[];
  highlightLockNotice?: boolean;
  onSignIn: () => Promise<void>;
  onOpenProfile: () => void;
  onToggleLike: () => Promise<void>;
  onToggleSave: () => Promise<void>;
  onSubmitComment: (content: string) => Promise<void>;
  onDeleteComment: (commentId: string) => Promise<void>;
}

export const FrequencyStabilizationPanel: React.FC<FrequencyStabilizationPanelProps> = ({
  user,
  isOwner,
  profile,
  stabilization,
  likeCount,
  comments,
  highlightLockNotice = false,
  onSignIn,
  onOpenProfile,
  onToggleLike,
  onToggleSave,
  onSubmitComment,
  onDeleteComment,
}) => {
  const [commentInput, setCommentInput] = useState('');
  const [busyAction, setBusyAction] = useState<'like' | 'save' | 'comment' | 'signin' | null>(null);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const commentTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const handleSignInClick = async () => {
    setBusyAction('signin');
    setActionError(null);
    try {
      await onSignIn();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Không thể đăng nhập Google lúc này.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleLikeClick = async () => {
    if (!user) {
      await handleSignInClick();
      return;
    }
    setBusyAction('like');
    setActionError(null);
    try {
      await onToggleLike();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể cập nhật lượt thích.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveClick = async () => {
    if (!user) {
      await handleSignInClick();
      return;
    }
    setBusyAction('save');
    setActionError(null);
    try {
      await onToggleSave();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể lưu hồ sơ nhân vật.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await handleSignInClick();
      return;
    }
    const check = validateCommentContent(commentInput);
    if (!check.valid) {
      setActionError(check.error || 'Bình luận không hợp lệ.');
      return;
    }
    setBusyAction('comment');
    setActionError(null);
    try {
      await onSubmitComment(check.trimmed);
      setCommentInput('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể gửi bình luận.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteCommentClick = async (commentId: string) => {
    setDeletingCommentId(commentId);
    setActionError(null);
    try {
      await onDeleteComment(commentId);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể xóa bình luận.');
    } finally {
      setDeletingCommentId(null);
    }
  };

  const isUnlocked = stabilization.isStabilized || isOwner;

  return (
    <section
      data-testid="frequency-stabilization-panel"
      aria-label="Ổn Định Tần Số và Bình Luận Hồ Sơ"
      className={`mt-5 pt-4 border-t-2 border-dashed ${
        highlightLockNotice && !isUnlocked
          ? 'border-[#E11D48]'
          : 'border-[var(--border)]'
      } space-y-3.5`}
    >
      {/* Header & Stabilization Meter */}
      <div
        className={`p-3.5 border-2 transition-colors ${
          stabilization.isStabilized
            ? 'border-[#002BFF] bg-blue-50/70 dark:bg-[#081330]'
            : highlightLockNotice && !isOwner
              ? 'border-[#E11D48] bg-rose-50/80 dark:bg-rose-950/30'
              : 'border-[var(--border)] bg-[var(--bg-sub)]'
        } space-y-3`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Radio
              className={`w-4 h-4 shrink-0 ${
                stabilization.isStabilized ? 'text-[#002BFF] dark:text-[#38BDF8]' : 'text-[#E11D48]'
              }`}
            />
            <h3 className="font-pixel text-sm sm:text-[15px] font-bold text-[var(--text-main)]">
              ỔN ĐỊNH TẦN SỐ · MỞ KHÓA LẤY LINK
            </h3>
          </div>

          <div className="flex items-center gap-1.5 font-tech text-[11px] font-bold tabular-nums">
            {stabilization.isStabilized ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#002BFF] text-white">
                <Unlock className="w-3 h-3" />
                <span>ĐÃ ỔN ĐỊNH · ĐÃ MỞ LINK</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#070B19] text-[#FF85A1] border border-[#E11D48]">
                <Lock className="w-3 h-3" />
                <span>CHƯA ỔN ĐỊNH · CẦN BẤM THÍCH</span>
              </span>
            )}
          </div>
        </div>

        {/* Single-step Stabilization Progress Bar */}
        <div
          className="w-full h-2 border border-[var(--border)] bg-[var(--bg-surface)] overflow-hidden"
          aria-label={`Tiến độ ổn định tần số: ${stabilization.percent}%`}
        >
          <div
            className={`h-full transition-all duration-300 ${
              stabilization.hasLiked ? 'w-full bg-[#002BFF]' : 'w-0 bg-[#E11D48]'
            }`}
          />
        </div>

        {/* Status Explanation */}
        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          {stabilization.isStabilized ? (
            <strong className="text-[var(--cobalt)]">
              ✦ Tần số đã ổn định! Nút LẤY LINK GG AI STUDIO phía trên đã được mở khóa cho bạn.
            </strong>
          ) : isOwner ? (
            <span>
              Bạn đang dùng quyền <strong>Chủ Quán</strong> (mở sẵn link). Người Sang Đường chỉ cần <strong>Bấm Thích</strong> nhân vật để ổn định tần số và mở khóa nút Lấy Link (Lưu hồ sơ &amp; Bình luận là tùy chọn).
            </span>
          ) : highlightLockNotice ? (
            <strong className="text-[#E11D48]">
              [!] Chưa thể lấy link: Bạn chỉ cần <strong>Bấm Thích nhân vật</strong> bên dưới để ổn định tần số và mở khóa link.
            </strong>
          ) : (
            <span>
              Để mở khóa nút <strong>LẤY LINK GG AI STUDIO</strong>, Người Sang Đường chỉ cần <strong>Bấm Thích</strong> nhân vật bên dưới. <strong>Lưu hồ sơ</strong> &amp; <strong>Bình luận</strong> là tùy chọn thêm.
            </span>
          )}
        </p>

        {/* Sign-in Prompt for Guests */}
        {!user && (
          <div className="p-2.5 border border-[var(--cobalt)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-main)]">
              Đăng nhập Google (Người Sang Đường) để Bấm Thích &amp; mở khóa link.
            </span>
            <button
              type="button"
              disabled={busyAction === 'signin'}
              onClick={handleSignInClick}
              className="px-3 py-1.5 bg-[#002BFF] text-white border border-[#070B19] font-pixel text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {busyAction === 'signin' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LogIn className="w-3.5 h-3.5" />
              )}
              <span>ĐĂNG NHẬP GOOGLE</span>
            </button>
          </div>
        )}

        {/* Interactive Controls: Like (Required to Unlock) + Optional Save & Comment */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {/* Required Step: Like */}
          <button
            type="button"
            disabled={busyAction === 'like'}
            onClick={handleLikeClick}
            aria-pressed={stabilization.hasLiked}
            data-testid="stabilize-like-btn"
            className={`px-3 py-2 border-2 font-pixel text-xs font-bold flex items-center justify-between gap-2 transition-all ${
              stabilization.hasLiked
                ? 'bg-[#E11D48] text-white border-[#070B19] shadow-[2px_2px_0px_#070B19]'
                : 'bg-[var(--bg-surface)] text-[var(--text-main)] border-[#E11D48] hover:bg-[#E11D48] hover:text-white'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              {busyAction === 'like' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Heart
                  className={`w-3.5 h-3.5 shrink-0 ${
                    stabilization.hasLiked ? 'fill-white' : ''
                  }`}
                />
              )}
              <span className="truncate">
                {stabilization.hasLiked ? 'ĐÃ THÍCH · ĐÃ MỞ ✓' : 'BẤM THÍCH ĐỂ MỞ'}
              </span>
            </span>
            <span className="font-tech text-[10px] tabular-nums opacity-90 shrink-0">
              {likeCount}
            </span>
          </button>

          {/* Optional: Save */}
          <button
            type="button"
            disabled={busyAction === 'save'}
            onClick={handleSaveClick}
            aria-pressed={stabilization.hasSaved}
            data-testid="stabilize-save-btn"
            className={`px-3 py-2 border-2 font-pixel text-xs font-bold flex items-center justify-between gap-2 transition-all ${
              stabilization.hasSaved
                ? 'bg-[#002BFF] text-white border-[#070B19] shadow-[2px_2px_0px_#070B19]'
                : 'bg-[var(--bg-surface)] text-[var(--text-main)] border-[var(--border)] hover:border-[#002BFF]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              {busyAction === 'save' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Bookmark
                  className={`w-3.5 h-3.5 shrink-0 ${
                    stabilization.hasSaved ? 'fill-white' : 'text-[var(--cobalt)]'
                  }`}
                />
              )}
              <span className="truncate">
                {stabilization.hasSaved ? 'ĐÃ LƯU HỒ SƠ ✓' : 'LƯU HỒ SƠ'}
              </span>
            </span>
          </button>

          {/* Optional: Comment */}
          <button
            type="button"
            onClick={() => {
              if (!user) {
                void handleSignInClick();
                return;
              }
              commentTextareaRef.current?.focus();
            }}
            data-testid="stabilize-comment-step-btn"
            className={`px-3 py-2 border-2 font-pixel text-xs font-bold flex items-center justify-between gap-2 transition-all ${
              stabilization.hasCommented
                ? 'bg-[#002BFF] text-white border-[#070B19] shadow-[2px_2px_0px_#070B19]'
                : 'bg-[var(--bg-surface)] text-[var(--text-main)] border-[var(--border)] hover:border-[#002BFF]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              {stabilization.hasCommented ? (
                <Check className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <MessageSquare className="w-3.5 h-3.5 shrink-0 text-[var(--cobalt)]" />
              )}
              <span className="truncate">
                {stabilization.hasCommented ? 'ĐÃ BÌNH LUẬN ✓' : 'BÌNH LUẬN'}
              </span>
            </span>
            <span className="font-tech text-[10px] tabular-nums opacity-90 shrink-0">
              {comments.length}
            </span>
          </button>
        </div>

        {actionError && (
          <p className="p-2 border border-[#E11D48] bg-rose-50 dark:bg-rose-950/40 text-xs text-[#E11D48]">
            {actionError}
          </p>
        )}
      </div>

      {/* Comment Composer + Public Comments Feed */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-pixel text-xs font-bold text-[var(--cobalt)]">
            ✦ BÌNH LUẬN HỒ SƠ ({comments.length})
          </div>
          {user && profile && (
            <div className="flex items-center gap-2 font-tech text-[10px] text-[var(--text-muted)]">
              <span>
                Đang phát sóng dưới tên{' '}
                <strong className="text-[var(--text-main)]">{profile.displayName}</strong>{' '}
                ({profile.callsign})
              </span>
              <button
                type="button"
                onClick={onOpenProfile}
                className="text-[var(--cobalt)] hover:text-[var(--crimson)] underline font-bold"
              >
                Sửa hồ sơ
              </button>
            </div>
          )}
        </div>

        {/* Comment Input Form */}
        {user && (
          <form onSubmit={handleCommentSubmit} className="space-y-2">
            <label htmlFor="entity-comment-input" className="sr-only">
              Viết bình luận vào hồ sơ nhân vật
            </label>
            <textarea
              ref={commentTextareaRef}
              id="entity-comment-input"
              rows={2}
              maxLength={600}
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder="Để lại cảm nhận, lời nhắn hoặc tín hiệu ổn định cho hồ sơ nhân vật này (2–600 ký tự)..."
              className="w-full p-2.5 text-xs sm:text-[13px] bg-[var(--bg-sub)] border-2 border-[var(--border)] text-[var(--text-main)] focus:border-[var(--cobalt)] focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-tech text-[10px] text-[var(--text-muted)] tabular-nums">
                {commentInput.trim().length}/600 ký tự
              </span>
              <button
                type="submit"
                disabled={busyAction === 'comment' || commentInput.trim().length < 2}
                className="px-3.5 py-1.5 bg-[#002BFF] text-white border-2 border-[#070B19] shadow-[2px_2px_0px_#070B19] hover:bg-[#1D4ED8] disabled:opacity-50 font-pixel text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                {busyAction === 'comment' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>GỬI BÌNH LUẬN</span>
              </button>
            </div>
          </form>
        )}

        {/* Comments List */}
        {comments.length === 0 ? (
          <div className="p-3 border border-dashed border-[var(--border)] bg-[var(--bg-sub)] text-xs text-[var(--text-muted)] font-tech">
            Chưa có bình luận tín hiệu nào trên hồ sơ này. Hãy là Người Sang Đường đầu tiên để lại dấu ấn!
          </div>
        ) : (
          <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
            {comments.map((cmt) => {
              const cmtAvatar = sanitizeDisplayImageUrl(cmt.authorAvatarUrl);
              const canDelete = Boolean(user && (user.uid === cmt.userId || isOwner));
              return (
                <article
                  key={cmt.id}
                  className="p-2.5 border border-[var(--border)] bg-[var(--bg-sub)] flex items-start gap-2.5"
                >
                  <div className="w-8 h-8 shrink-0 border border-[var(--border)] bg-[#070B19] overflow-hidden flex items-center justify-center">
                    {cmtAvatar ? (
                      <img
                        src={cmtAvatar}
                        alt={`Ảnh đại diện ${cmt.authorName}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <UserIcon className="w-4 h-4 text-[#38BDF8]" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span className="font-sans text-xs font-bold text-[var(--text-main)] truncate">
                          {cmt.authorName}
                        </span>
                        {cmt.authorCallsign && (
                          <span className="font-tech text-[10px] text-[var(--cobalt)]">
                            {cmt.authorCallsign}
                          </span>
                        )}
                        {cmt.isOwnerAuthor && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#E11D48] text-white font-tech text-[9px] font-bold">
                            <ShieldCheck className="w-2.5 h-2.5" />
                            CHỦ QUÁN
                          </span>
                        )}
                        {cmt.authorTitle && (
                          <span className="font-tech text-[10px] text-[var(--text-muted)]">
                            · {cmt.authorTitle}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-tech text-[10px] text-[var(--text-muted)] tabular-nums">
                          {new Date(cmt.createdAt).toLocaleDateString('vi-VN')}
                        </span>
                        {canDelete && (
                          <button
                            type="button"
                            disabled={deletingCommentId === cmt.id}
                            onClick={() => handleDeleteCommentClick(cmt.id)}
                            aria-label={`Xóa bình luận của ${cmt.authorName}`}
                            className="text-[var(--text-muted)] hover:text-[#E11D48] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs sm:text-[13px] text-[var(--text-main)] leading-relaxed whitespace-pre-line break-words">
                      {cmt.content}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
