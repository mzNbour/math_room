import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { FeedbackPanel } from './components/FeedbackPanel';
import { UploadPanel, type UploadedImageInfo } from './components/UploadPanel';
import { MathText } from './components/MathText';
import type { HistoryEntry, ProofEvaluationResult } from './types/proof';
import { createThumbnailDataUrl, type SampleProofAsset } from './utils/sampleProofs';

const HISTORY_STORAGE_KEY = 'proofgrade_history_v1';
const MAX_HISTORY_ITEMS = 8;

function loadImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.width, height: img.height });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = dataUrl;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('画像の読み込みに失敗しました。'));
      }
    };
    reader.onerror = () => reject(new Error('画像の読み込みに失敗しました。'));
    reader.readAsDataURL(file);
  });
}

function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory(entries: HistoryEntry[]) {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY_ITEMS)));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function formatJapaneseDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ja-JP', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export default function App() {
  const [image, setImage] = useState<UploadedImageInfo | null>(null);
  const [problemHint, setProblemHint] = useState('');
  const [result, setResult] = useState<ProofEvaluationResult | null>(null);
  const [isGrading, setIsGrading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSelectFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('画像ファイル（PNG / JPEG / WebP）を選択してください。');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('ファイルサイズが10MBを超えています。もう少し小さい画像をご利用ください。');
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      const dims = await loadImageDimensions(dataUrl);
      setImage({
        dataUrl,
        mimeType: file.type || 'image/png',
        fileName: file.name,
        fileSizeBytes: file.size,
        width: dims.width || undefined,
        height: dims.height || undefined,
      });
      setResult(null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : '画像の読み込みに失敗しました。');
    }
  }, []);

  const handleSelectSample = useCallback(async (sample: SampleProofAsset) => {
    const dataUrl = sample.generateDataUrl();
    if (!dataUrl) return;
    const dims = await loadImageDimensions(dataUrl);
    const approxBytes = Math.round((dataUrl.length * 3) / 4);
    setImage({
      dataUrl,
      mimeType: 'image/png',
      fileName: sample.fileName,
      fileSizeBytes: approxBytes,
      width: dims.width || undefined,
      height: dims.height || undefined,
    });
    setProblemHint(sample.problemHint);
    setResult(null);
    setError(null);
  }, []);

  const handleClearImage = useCallback(() => {
    setImage(null);
    setResult(null);
    setError(null);
  }, []);

  const handleResetAndPick = useCallback(() => {
    const workspaceEl = document.getElementById('workspace');
    workspaceEl?.scrollIntoView({ behavior: 'smooth' });
    fileInputRef.current?.click();
  }, []);

  // Support Ctrl+V / Cmd+V screenshot paste
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            void handleSelectFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleSelectFile]);

  // Close zoom modal on Escape
  useEffect(() => {
    if (!isZoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsZoomOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isZoomOpen]);

  const handleSubmitGrade = useCallback(async () => {
    if (!image || isGrading) return;

    setIsGrading(true);
    setError(null);

    try {
      const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
      const response = await fetch(`${apiBase}/api/grade-proof`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: image.dataUrl,
          mimeType: image.mimeType,
          problemHint: problemHint.trim(),
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          '採点 API サーバーに接続できません。GitHub Pages などの静的サイトから利用する場合は、Repository Variables の VITE_API_BASE_URL にバックエンド URL を設定してください。',
        );
      }

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || '採点リクエストに失敗しました。');
      }

      const evaluation = payload as ProofEvaluationResult;
      setResult(evaluation);

      if (evaluation.isValidMathImage) {
        const thumbnailDataUrl = await createThumbnailDataUrl(image.dataUrl, 360);
        const newEntry: HistoryEntry = {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          createdAt: new Date().toISOString(),
          imageName: image.fileName,
          thumbnailDataUrl,
          problemHint: problemHint.trim(),
          result: evaluation,
        };
        setHistory((prev) => {
          const next = [newEntry, ...prev].slice(0, MAX_HISTORY_ITEMS);
          saveHistory(next);
          return next;
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '通信エラーが発生しました。');
    } finally {
      setIsGrading(false);
    }
  }, [image, isGrading, problemHint]);

  const handleRestoreHistory = useCallback(async (entry: HistoryEntry) => {
    const dims = await loadImageDimensions(entry.thumbnailDataUrl);
    setImage({
      dataUrl: entry.thumbnailDataUrl,
      mimeType: 'image/jpeg',
      fileName: entry.imageName,
      fileSizeBytes: Math.round((entry.thumbnailDataUrl.length * 3) / 4),
      width: dims.width || undefined,
      height: dims.height || undefined,
    });
    setProblemHint(entry.problemHint);
    setResult(entry.result);
    setError(null);
    document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const handleDeleteHistoryItem = useCallback((id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveHistory(next);
      return next;
    });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#workspace"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            証明採点ラボ
          </a>

          <nav
            aria-label="メインナビゲーション"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#workspace"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              採点ワークスペース
            </a>
            <a
              href="#rubric"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              評価基準
            </a>
            <a
              href="#history"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              採点履歴
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleResetAndPick}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              画像を選択
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-12">
          {/* Focused Header Intro */}
          <section id="workspace" className="space-y-6">
            <div className="max-w-2xl space-y-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                数学の証明問題を自動採点・添削
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                手書きノートや答案の画像をアップロードするだけで、仮定と結論の整理・論理の厳密性・模範解答までの改善点をわかりやすく評価します。
              </p>
            </div>

            {/* Two-Zone Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5">
                <UploadPanel
                  image={image}
                  problemHint={problemHint}
                  isGrading={isGrading}
                  fileInputRef={fileInputRef}
                  onSelectFile={handleSelectFile}
                  onSelectSample={handleSelectSample}
                  onClearImage={handleClearImage}
                  onChangeProblemHint={setProblemHint}
                  onSubmitGrade={handleSubmitGrade}
                  onOpenZoom={() => setIsZoomOpen(true)}
                />
              </div>

              <div className="lg:col-span-7">
                <FeedbackPanel
                  result={result}
                  isGrading={isGrading}
                  error={error}
                  onRetry={handleSubmitGrade}
                />
              </div>
            </div>
          </section>

          {/* Evaluation Rubric Section */}
          <section id="rubric" className="pt-8 border-t border-slate-200 space-y-5">
            <div className="max-w-2xl space-y-1">
              <h2 className="text-lg font-semibold text-slate-900">採点基準（100点満点）</h2>
              <p className="text-sm text-slate-600">
                すべての証明答案は以下の4つの観点（各25点満点）に基づいて分析・評価されます。
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono-tabular text-slate-500">
                  <span>01</span>
                  <span>25点</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900">仮定と結論の整理</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  問題の前提条件・文字の定義・証明すべき目標が冒頭で正しく整理されているかを確認します。
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono-tabular text-slate-500">
                  <span>02</span>
                  <span>25点</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900">論理の厳密性</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  同値変形の誤り、循環論法、場合分けの漏れ、推論の飛躍がないかを精密に検証します。
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono-tabular text-slate-500">
                  <span>03</span>
                  <span>25点</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900">根拠と定理の適用</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  三角形の合同条件や数学的帰納法の基底確認など、定理を使うための条件が明記されているかを見ます。
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono-tabular text-slate-500">
                  <span>04</span>
                  <span>25点</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900">記述の明確さ・完結性</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  採点者に意図が正確に伝わる式変形・接続詞・結論の締めくくりができているかを評価します。
                </p>
              </div>
            </div>
          </section>

          {/* Local History Section */}
          <section id="history" className="pt-8 border-t border-slate-200 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">最近の採点履歴</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  このブラウザに保存された過去の採点結果を呼び出して確認できます。
                </p>
              </div>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setHistory([]);
                    saveHistory([]);
                  }}
                  className="text-xs font-medium text-slate-500 hover:text-red-700 transition-colors whitespace-nowrap shrink-0"
                >
                  履歴をすべて削除
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
                まだ採点履歴はありません。画像をアップロードして採点するとここに記録されます。
              </div>
            ) : (
              <div className="divide-y divide-slate-200 bg-white border border-slate-200 rounded-xl">
                {history.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => void handleRestoreHistory(entry)}
                      className="flex items-center gap-4 min-w-0 flex-1 text-left"
                    >
                      <img
                        src={entry.thumbnailDataUrl}
                        alt={entry.imageName}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 rounded-md object-cover border border-slate-200 bg-slate-100 shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          <MathText text={entry.result.problemSummary} />
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-medium text-slate-700">
                            {entry.result.verdictLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-[180px]">{entry.imageName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">
                            {formatJapaneseDate(entry.createdAt)}
                          </span>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-4 shrink-0">
                      <span className="font-mono-tabular text-base font-semibold text-slate-900">
                        {entry.result.totalScore}点
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteHistoryItem(entry.id)}
                        aria-label={`${entry.imageName} の履歴を削除`}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>証明採点ラボ</span>
          <span>採点結果および模範解答は学習の補助としてご活用ください</span>
        </div>
      </footer>

      {/* Image Zoom Lightbox */}
      {isZoomOpen && image && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="答案画像の拡大プレビュー"
          onClick={() => setIsZoomOpen(false)}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full max-h-[90vh] bg-white border border-slate-200 rounded-xl p-3 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between px-2 pt-1">
              <span className="text-xs font-medium text-slate-600 truncate">{image.fileName}</span>
              <button
                type="button"
                onClick={() => setIsZoomOpen(false)}
                aria-label="拡大プレビューを閉じる"
                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="overflow-auto rounded-lg bg-slate-50 border border-slate-200">
              <img
                src={image.dataUrl}
                alt="アップロードされた証明答案の拡大画像"
                referrerPolicy="no-referrer"
                className="w-full h-auto object-contain block"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
