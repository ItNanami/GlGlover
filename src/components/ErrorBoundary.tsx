import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Đã xảy ra gián đoạn tín hiệu không xác định.',
    };
  }

  render() {
    if (this.state.hasError) {
      let displayDetail = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && parsed.operationType) {
          displayDetail = `Thao tác [${parsed.operationType}] tại "${parsed.path}" bị từ chối: ${parsed.error}`;
        }
      } catch {
        // Plain text error
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAFC] text-[#070B19]">
          <div className="max-w-lg w-full bg-white border-2 border-[#070B19] shadow-[8px_8px_0px_#002BFF] p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-[#E11D48] font-bold">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>Gián Đoạn Tín Hiệu Lưu Trữ</span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed break-words">
              {displayDetail}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-[#002BFF] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Tải Lại Trang</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
