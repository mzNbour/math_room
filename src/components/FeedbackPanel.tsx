import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Lightbulb,
  XCircle,
} from 'lucide-react';
import type { ProofEvaluationResult, ProofVerdict, StepStatus } from '../types/proof';
import { MathText } from './MathText';

interface FeedbackPanelProps {
  result: ProofEvaluationResult | null;
  isGrading: boolean;
  error: string | null;
  onRetry: () => void;
}

type FeedbackTab = 'steps' | 'model' | 'transcript';

function getVerdictStyle(verdict: ProofVerdict) {
  switch (verdict) {
    case 'excellent':
      return {
        textColor: 'text-emerald-700',
        bgColor: 'bg-emerald-50',
        borderColor: 'border-emerald-200',
        Icon: CheckCircle2,
      };
    case 'good':
      return {
        textColor: 'text-sky-700',
        bgColor: 'bg-sky-50',
        borderColor: 'border-sky-200',
        Icon: CheckCircle2,
      };
    case 'needs_improvement':
      return {
        textColor: 'text-amber-700',
        bgColor: 'bg-amber-50',
        borderColor: 'border-amber-200',
        Icon: AlertTriangle,
      };
    case 'incorrect':
    default:
      return {
        textColor: 'text-red-700',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        Icon: XCircle,
      };
  }
}

function getStepStatusMeta(status: StepStatus) {
  switch (status) {
    case 'valid':
      return {
        label: '妥当',
        textColor: 'text-emerald-700',
        Icon: CheckCircle2,
      };
    case 'partial':
      return {
        label: '補足推奨',
        textColor: 'text-amber-700',
        Icon: AlertTriangle,
      };
    case 'error':
    default:
      return {
        label: '論理不備',
        textColor: 'text-red-700',
        Icon: XCircle,
      };
  }
}

export const FeedbackPanel: React.FC<FeedbackPanelProps> = ({
  result,
  isGrading,
  error,
  onRetry,
}) => {
  const [activeTab, setActiveTab] = useState<FeedbackTab>('steps');

  if (isGrading) {
    return (
      <section
        aria-live="polite"
        aria-label="採点処理中"
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
      >
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 text-blue-700 font-semibold text-base">
            <span className="inline-block w-4 h-4 border-2 border-blue-700 border-t-transparent rounded-full animate-spin" />
            <span>画像を解析し、証明の論理構成を採点しています...</span>
          </div>
          <p className="text-sm text-slate-500">
            数式の読み取り、仮定・結論の整理、推論の飛躍や定理の適用条件を確認しています。
          </p>
        </div>

        <div className="space-y-4 pt-2 border-t border-slate-100">
          <div className="h-20 rounded-lg bg-slate-100 animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="h-16 rounded-lg bg-slate-100 animate-pulse" />
            <div className="h-16 rounded-lg bg-slate-100 animate-pulse" />
            <div className="h-16 rounded-lg bg-slate-100 animate-pulse" />
            <div className="h-16 rounded-lg bg-slate-100 animate-pulse" />
          </div>
          <div className="h-32 rounded-lg bg-slate-100 animate-pulse" />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section
        aria-live="assertive"
        aria-label="採点エラー"
        className="bg-white border border-red-200 rounded-xl p-6 sm:p-8 space-y-4"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">採点を完了できませんでした</h2>
            <p className="text-sm text-slate-600">{error}</p>
          </div>
        </div>
        <div>
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            もう一度採点する
          </button>
        </div>
      </section>
    );
  }

  if (!result) {
    return (
      <section
        aria-label="採点結果の案内"
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
      >
        <div className="space-y-1.5">
          <h2 className="text-base font-semibold text-slate-900">2. 採点結果・フィードバック</h2>
          <p className="text-sm text-slate-600">
            左側から証明問題の答案画像をアップロードして「採点・評価を実行」を押すと、ここに採点結果が表示されます。
          </p>
        </div>

        <div className="divide-y divide-slate-200 border-t border-slate-200">
          <div className="py-3.5 flex items-baseline gap-4">
            <span className="font-mono-tabular text-xs font-semibold text-slate-400 shrink-0">01</span>
            <div>
              <h3 className="text-sm font-medium text-slate-900">仮定と結論の整理</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                与えられた条件や定義、証明すべきゴールが正しく設定されているかを確認します。
              </p>
            </div>
          </div>
          <div className="py-3.5 flex items-baseline gap-4">
            <span className="font-mono-tabular text-xs font-semibold text-slate-400 shrink-0">02</span>
            <div>
              <h3 className="text-sm font-medium text-slate-900">論理の厳密性</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                議論の飛躍、循環論法、必要条件と十分条件の取り違えがないかをステップごとに点検します。
              </p>
            </div>
          </div>
          <div className="py-3.5 flex items-baseline gap-4">
            <span className="font-mono-tabular text-xs font-semibold text-slate-400 shrink-0">03</span>
            <div>
              <h3 className="text-sm font-medium text-slate-900">根拠と定理の適用</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                合同条件や帰納法、公式などの適用条件が満たされ、根拠が明示されているかを評価します。
              </p>
            </div>
          </div>
          <div className="py-3.5 flex items-baseline gap-4">
            <span className="font-mono-tabular text-xs font-semibold text-slate-400 shrink-0">04</span>
            <div>
              <h3 className="text-sm font-medium text-slate-900">模範解答と改善ポイント</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                減点箇所の具体的な直し方と、満点水準の模範証明を数式付きで提示します。
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!result.isValidMathImage) {
    return (
      <section
        aria-live="polite"
        aria-label="画像の判定結果"
        className="bg-white border border-amber-200 rounded-xl p-6 sm:p-8 space-y-4"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-slate-900">
              画像から数学の証明問題を読み取れませんでした
            </h2>
            <p className="text-sm text-slate-600">
              <MathText text={result.overallComment} />
            </p>
            <p className="text-xs text-slate-500 pt-1">
              明るい場所で文字や数式がはっきり写った画像を選び直して、再度お試しください。
            </p>
          </div>
        </div>
      </section>
    );
  }

  const verdictStyle = getVerdictStyle(result.verdict);
  const VerdictIcon = verdictStyle.Icon;

  return (
    <section
      aria-live="polite"
      aria-label="採点結果とフィードバック"
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-6"
    >
      {/* Score & Verdict Summary */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-2 min-w-0 flex-1">
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold ${verdictStyle.bgColor} ${verdictStyle.borderColor} ${verdictStyle.textColor}`}
          >
            <VerdictIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{result.verdictLabel}</span>
          </div>

          <h2 className="text-base font-semibold text-slate-900 leading-snug">
            <MathText text={result.problemSummary} />
          </h2>

          <p className="text-sm text-slate-600 leading-relaxed">
            <MathText text={result.overallComment} />
          </p>
        </div>

        <div className="sm:text-right shrink-0 sm:pl-4">
          <div className="text-xs font-medium text-slate-500">総合評価</div>
          <div className="mt-0.5 flex items-baseline sm:justify-end gap-1">
            <span className="font-mono-tabular text-4xl font-semibold tracking-tight text-slate-900">
              {result.totalScore}
            </span>
            <span className="font-mono-tabular text-sm text-slate-500">/ 100</span>
          </div>
        </div>
      </div>

      {/* 4 Criteria Breakdown */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">評価観点別スコア</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {result.criteriaScores.map((criterion, idx) => {
            const pct = criterion.maxScore > 0 ? Math.min(100, Math.round((criterion.score / criterion.maxScore) * 100)) : 0;
            const barColor =
              pct >= 80 ? 'bg-emerald-600' : pct >= 55 ? 'bg-blue-600' : 'bg-amber-500';
            return (
              <div
                key={idx}
                className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">{criterion.name}</span>
                  <span className="font-mono-tabular text-xs font-semibold text-slate-900 shrink-0">
                    {criterion.score} / {criterion.maxScore}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  <MathText text={criterion.comment} />
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Segmented Tabs for Detailed Feedback */}
      <div className="space-y-4 pt-2 border-t border-slate-200">
        <div
          role="tablist"
          aria-label="詳細フィードバックの表示切り替え"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'steps'}
            onClick={() => setActiveTab('steps')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'steps'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>ステップ別添削</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'model'}
            onClick={() => setActiveTab('model')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'model'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpenCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>模範解答・改善点</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'transcript'}
            onClick={() => setActiveTab('transcript')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'transcript'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>読み取りテキスト</span>
          </button>
        </div>

        {activeTab === 'steps' && (
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
            {result.stepByStepFeedback.length === 0 ? (
              <div className="p-4 text-sm text-slate-500">ステップ別の添削項目はありません。</div>
            ) : (
              result.stepByStepFeedback.map((step) => {
                const meta = getStepStatusMeta(step.status);
                const StepIcon = meta.Icon;
                return (
                  <div key={step.stepNumber} className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono-tabular text-xs font-semibold text-slate-500">
                        ステップ {String(step.stepNumber).padStart(2, '0')}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${meta.textColor}`}
                      >
                        <StepIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{meta.label}</span>
                      </span>
                    </div>

                    {step.excerpt && (
                      <div className="rounded-md bg-slate-50 border border-slate-200 px-3 py-2 text-sm text-slate-800">
                        <MathText text={step.excerpt} />
                      </div>
                    )}

                    <p className="text-sm text-slate-700 leading-relaxed">
                      <MathText text={step.comment} />
                    </p>
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'model' && (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-2">
              <h4 className="text-xs font-semibold text-slate-700">模範解答例</h4>
              <div className="text-sm text-slate-900 leading-relaxed">
                <MathText text={result.modelProof} />
              </div>
            </div>

            {result.nextSteps.length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <Lightbulb className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                  <span>次に意識したい改善ポイント</span>
                </div>
                <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                  {result.nextSteps.map((tip, i) => (
                    <li key={i} className="leading-relaxed">
                      <MathText text={tip} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {activeTab === 'transcript' && (
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-2">
            <h4 className="text-xs font-semibold text-slate-700">画像から読み取った答案内容</h4>
            <div className="text-sm text-slate-800 leading-relaxed">
              <MathText text={result.transcribedProof} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
