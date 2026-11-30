import React, { useRef, useState } from 'react';
import { ImagePlus, Maximize2, RotateCcw, Sparkles, Trash2, Upload } from 'lucide-react';
import type { SampleProofAsset } from '../utils/sampleProofs';
import { SAMPLE_PROOFS } from '../utils/sampleProofs';

export interface UploadedImageInfo {
  dataUrl: string;
  mimeType: string;
  fileName: string;
  fileSizeBytes: number;
  width?: number;
  height?: number;
}

interface UploadPanelProps {
  image: UploadedImageInfo | null;
  problemHint: string;
  isGrading: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onSelectFile: (file: File) => void;
  onSelectSample: (sample: SampleProofAsset) => void;
  onClearImage: () => void;
  onChangeProblemHint: (value: string) => void;
  onSubmitGrade: () => void;
  onOpenZoom: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const UploadPanel: React.FC<UploadPanelProps> = ({
  image,
  problemHint,
  isGrading,
  fileInputRef,
  onSelectFile,
  onSelectSample,
  onClearImage,
  onChangeProblemHint,
  onSubmitGrade,
  onOpenZoom,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const dragDepthRef = useRef(0);

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onSelectFile(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectFile(file);
    }
    e.target.value = '';
  };

  return (
    <section
      aria-label="答案画像のアップロード"
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">1. 証明答案の画像をアップロード</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            ノート写真やスクリーンショットに対応（PNG / JPEG / WebP・貼り付け可）
          </p>
        </div>
        {image && (
          <button
            type="button"
            onClick={onClearImage}
            disabled={isGrading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>削除</span>
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif"
        onChange={handleInputChange}
        className="sr-only"
        aria-label="証明答案の画像ファイルを選択"
      />

      {!image ? (
        <div
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className={`rounded-lg border border-dashed transition-colors p-8 text-center ${
            isDragging
              ? 'border-blue-600 bg-blue-50/60'
              : 'border-slate-300 bg-slate-50/60 hover:border-slate-400'
          }`}
        >
          <div className="mx-auto w-11 h-11 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 mb-3">
            <ImagePlus className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-medium text-slate-800">
            ここに画像をドラッグ＆ドロップ
          </p>
          <p className="text-xs text-slate-500 mt-1">
            またはクリップボードから Ctrl+V / Cmd+V で貼り付け
          </p>
          <div className="mt-5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>ファイルを選択</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="relative rounded-lg border border-slate-200 bg-slate-50 overflow-hidden">
            <img
              src={image.dataUrl}
              alt="アップロードされた証明答案"
              referrerPolicy="no-referrer"
              className="w-full max-h-[380px] object-contain mx-auto block bg-[#FCFBF7]"
            />
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenZoom}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white/95 border border-slate-200 rounded-md hover:bg-white shadow-xs transition-colors whitespace-nowrap shrink-0"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>拡大</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isGrading}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white/95 border border-slate-200 rounded-md hover:bg-white shadow-xs transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>変更</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono-tabular">
            <span className="truncate max-w-[200px]">{image.fileName}</span>
            {image.width && image.height && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {image.width} × {image.height}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{formatBytes(image.fileSizeBytes)}</span>
          </div>
        </div>
      )}

      {!image && (
        <div className="pt-1 border-t border-slate-100">
          <p className="text-xs font-medium text-slate-600 mb-2">サンプル答案で試す</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SAMPLE_PROOFS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => onSelectSample(sample)}
                disabled={isGrading}
                className="text-left px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors truncate"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-1.5 pt-1 border-t border-slate-100">
        <label htmlFor="problem-hint" className="block text-xs font-medium text-slate-700">
          問題文・採点条件の補足（任意）
        </label>
        <textarea
          id="problem-hint"
          rows={3}
          value={problemHint}
          onChange={(e) => onChangeProblemHint(e.target.value)}
          disabled={isGrading}
          placeholder="画像内に問題文が写っていない場合や、特定の前提条件がある場合は入力してください。"
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 disabled:bg-slate-50"
        />
      </div>

      <button
        type="button"
        onClick={onSubmitGrade}
        disabled={!image || isGrading}
        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
      >
        <Sparkles className="w-4 h-4" aria-hidden="true" />
        <span>{isGrading ? '採点・評価を実行中...' : '採点・評価を実行'}</span>
      </button>
    </section>
  );
};
