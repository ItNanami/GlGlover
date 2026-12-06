import React, { useState } from 'react';
import { Check, Loader2, Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import type { Entity } from '../types';
import { countTagUsage } from '../utils/archiveLogic';

interface TagManagerPanelProps {
  tags: string[];
  entities: Entity[];
  onAddTag?: (rawTag: string) => Promise<void>;
  onRenameTag: (oldTag: string, newRawTag: string) => Promise<void>;
  onDeleteTag: (tag: string) => Promise<void>;
  compact?: boolean;
}

export const TagManagerPanel: React.FC<TagManagerPanelProps> = ({
  tags,
  entities,
  onAddTag,
  onRenameTag,
  onDeleteTag,
  compact = false,
}) => {
  const [newTagInput, setNewTagInput] = useState('');
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [confirmDeleteTag, setConfirmDeleteTag] = useState<string | null>(null);
  const [busyTag, setBusyTag] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const handleStartEdit = (tag: string) => {
    setConfirmDeleteTag(null);
    setFeedback(null);
    setEditingTag(tag);
    setEditValue(tag);
  };

  const handleCancelEdit = () => {
    setEditingTag(null);
    setEditValue('');
  };

  const handleCommitRename = async (oldTag: string) => {
    setBusyTag(oldTag);
    setFeedback(null);
    try {
      await onRenameTag(oldTag, editValue);
      setEditingTag(null);
      setEditValue('');
      setFeedback({
        kind: 'ok',
        text: `Đã cập nhật nhãn ${oldTag} và đồng bộ tất cả hồ sơ liên quan.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Không thể đổi tên nhãn.',
      });
    } finally {
      setBusyTag(null);
    }
  };

  const handleCommitDelete = async (tag: string) => {
    setBusyTag(tag);
    setFeedback(null);
    try {
      await onDeleteTag(tag);
      setConfirmDeleteTag(null);
      setFeedback({
        kind: 'ok',
        text: `Đã xóa nhãn ${tag} khỏi danh mục và gỡ khỏi các hồ sơ liên quan.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Không thể xóa nhãn.',
      });
    } finally {
      setBusyTag(null);
    }
  };

  const handleCreateTag = async () => {
    if (!onAddTag || !newTagInput.trim()) return;
    setBusyTag('__add__');
    setFeedback(null);
    try {
      await onAddTag(newTagInput);
      setNewTagInput('');
      setFeedback({ kind: 'ok', text: 'Đã thêm nhãn phân loại mới lên đám mây.' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Không thể thêm nhãn mới.',
      });
    } finally {
      setBusyTag(null);
    }
  };

  return (
    <div
      data-testid={compact ? 'inline-tag-manager' : 'admin-tag-manager'}
      className={
        compact
          ? 'p-3 bg-[var(--bg-sub)] border-2 border-[var(--cobalt)] space-y-2.5'
          : 'p-4 border-2 border-[#070B19] dark:border-[#38BDF8] bg-[#F8FAFC] dark:bg-[#050814] space-y-3'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-pixel text-sm sm:text-base font-bold text-[#002BFF] dark:text-[#60A5FA]">
          <Tag className="w-3.5 h-3.5 text-[#E11D48]" />
          <span>Quản Lý Nhãn Đang Có (Sửa Tên / Xóa Nhãn)</span>
        </div>
        <span className="font-tech text-[10px] text-[var(--text-muted)] tabular-nums">
          {tags.length} NHÃN HIỆN HÀNH
        </span>
      </div>

      {!compact && onAddTag && (
        <div className="flex gap-2">
          <label htmlFor="admin-new-tag-input" className="sr-only">
            Thêm nhãn mới
          </label>
          <input
            id="admin-new-tag-input"
            type="text"
            value={newTagInput}
            onChange={(e) => setNewTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleCreateTag();
              }
            }}
            placeholder="Nhập nhãn mới (ví dụ: #Thiên-Nhãn)..."
            className="flex-1 px-3 py-1.5 font-tech text-xs bg-white dark:bg-[#080E22] border border-slate-300 dark:border-slate-700"
          />
          <button
            type="button"
            disabled={busyTag === '__add__' || !newTagInput.trim()}
            onClick={() => void handleCreateTag()}
            className="px-3 py-1.5 bg-[#002BFF] text-white border border-[#070B19] font-pixel text-xs font-bold hover:bg-[#1D4ED8] disabled:opacity-50 inline-flex items-center gap-1 whitespace-nowrap"
          >
            {busyTag === '__add__' ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Plus className="w-3 h-3" />
            )}
            <span>THÊM NHÃN</span>
          </button>
        </div>
      )}

      <p className="font-tech text-[10px] text-[var(--text-muted)] leading-relaxed">
        Đổi tên hoặc xóa một nhãn sẽ tự động cập nhật đồng bộ trên danh mục lọc và toàn bộ hồ sơ nhân vật mang nhãn đó.
      </p>

      {/* Tag Items List */}
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => {
          const usage = countTagUsage(entities, tag);
          const isEditing = editingTag === tag;
          const isConfirmingDelete = confirmDeleteTag === tag;
          const isBusy = busyTag === tag;
          const cannotDelete = tags.length <= 1;

          if (isEditing) {
            return (
              <div
                key={tag}
                className="flex items-center gap-1 p-1 bg-[var(--bg-surface)] border-2 border-[#002BFF]"
              >
                <label htmlFor={`rename-tag-${tag}`} className="sr-only">
                  Tên mới cho nhãn {tag}
                </label>
                <input
                  id={`rename-tag-${tag}`}
                  type="text"
                  autoFocus
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleCommitRename(tag);
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      handleCancelEdit();
                    }
                  }}
                  className="w-32 sm:w-36 px-1.5 py-0.5 font-tech text-[11px] bg-[var(--bg-sub)] border border-[var(--border)] text-[var(--text-main)] focus:outline-none focus:border-[#002BFF]"
                />
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleCommitRename(tag)}
                  aria-label={`Lưu tên mới cho nhãn ${tag}`}
                  className="px-1.5 py-1 bg-[#002BFF] text-white font-tech text-[10px] font-bold hover:bg-[#1D4ED8] disabled:opacity-50 inline-flex items-center gap-0.5"
                >
                  {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                  <span>Lưu</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleCancelEdit}
                  aria-label={`Hủy sửa nhãn ${tag}`}
                  className="p-1 border border-[var(--border)] text-[var(--text-muted)] hover:text-[#E11D48]"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          }

          if (isConfirmingDelete) {
            return (
              <div
                key={tag}
                className="flex items-center gap-1.5 px-2 py-1 bg-rose-50 dark:bg-rose-950/60 border-2 border-[#E11D48] font-tech text-[10px]"
              >
                <span className="font-bold text-[#E11D48]">
                  Xóa {tag}
                  {usage > 0 ? ` (${usage} hồ sơ)` : ''}?
                </span>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleCommitDelete(tag)}
                  aria-label={`Xác nhận xóa nhãn ${tag}`}
                  className="px-1.5 py-0.5 bg-[#E11D48] text-white font-bold hover:bg-[#BE123C] disabled:opacity-50 inline-flex items-center gap-1"
                >
                  {isBusy ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : null}
                  <span>Xóa</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setConfirmDeleteTag(null)}
                  className="px-1.5 py-0.5 border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E22] text-[var(--text-main)]"
                >
                  Hủy
                </button>
              </div>
            );
          }

          return (
            <div
              key={tag}
              className="inline-flex items-center border border-[var(--border)] bg-[var(--bg-surface)] font-tech text-[11px]"
            >
              <span className="px-2 py-1 text-[var(--text-main)] font-bold">
                {tag}{' '}
                <span className="text-[10px] font-normal text-[var(--text-muted)] tabular-nums">
                  ({usage})
                </span>
              </span>
              <button
                type="button"
                disabled={Boolean(busyTag)}
                onClick={() => handleStartEdit(tag)}
                aria-label={`Đổi tên nhãn ${tag}`}
                title={`Đổi tên nhãn ${tag}`}
                className="px-1.5 py-1 border-l border-[var(--border)] text-[#002BFF] dark:text-[#60A5FA] hover:bg-[#002BFF] hover:text-white transition-colors disabled:opacity-40"
              >
                <Pencil className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={Boolean(busyTag) || cannotDelete}
                onClick={() => {
                  setEditingTag(null);
                  setFeedback(null);
                  setConfirmDeleteTag(tag);
                }}
                aria-label={`Xóa nhãn ${tag}`}
                title={cannotDelete ? 'Cần giữ lại ít nhất 1 nhãn phân loại' : `Xóa nhãn ${tag}`}
                className="px-1.5 py-1 border-l border-[var(--border)] text-[#E11D48] hover:bg-[#E11D48] hover:text-white transition-colors disabled:opacity-35"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>

      {feedback && (
        <div
          role="status"
          className={`px-2.5 py-1.5 font-sans text-xs border ${
            feedback.kind === 'ok'
              ? 'bg-blue-50 dark:bg-blue-950/40 border-[#002BFF] text-[#002BFF] dark:text-[#93C5FD]'
              : 'bg-rose-50 dark:bg-rose-950/40 border-[#E11D48] text-[#E11D48]'
          }`}
        >
          {feedback.text}
        </div>
      )}
    </div>
  );
};
