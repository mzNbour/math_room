import 'dotenv/config';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
]);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const EVALUATION_SYSTEM_INSTRUCTION = `あなたは大学入試・中高数学・大学教養数学の指導経験が豊富な数学の専門採点官です。
アップロードされた画像に含まれる数学の証明問題の答案（手書きまたは印刷・デジタル記述）を丁寧に読み取り、論理の厳密性・根拠の妥当性・記述の明確さを厳正かつ教育的配慮をもって採点・評価してください。

採点・出力の厳守事項:
1. 画像に数学の問題や証明の記述がまったく写っていない場合（風景写真・白紙・無関係な画像など）は、isValidMathImage を false に設定し、totalScore を 0、overallComment に画像から数学の証明を読み取れなかった理由を簡潔に記載してください。
2. 4つの評価観点（criteriaScores）は必ず以下の4項目で、それぞれ maxScore = 25（合計100点満点）として採点してください。totalScore は必ず 4項目の score の合計と一致させてください。
   - 仮定と結論の整理
   - 論理の厳密性
   - 根拠と定理の適用
   - 記述の明確さ・完結性
3. verdict と verdictLabel の対応:
   - "excellent" -> "正解（論理完璧）" （90〜100点目安）
   - "good" -> "概ね正解（軽微な不備）" （70〜89点目安）
   - "needs_improvement" -> "部分点（論理の飛躍・不足あり）" （40〜69点目安）
   - "incorrect" -> "要見直し（根本的な誤り・未完成）" （0〜39点目安）
4. 数式表記について:
   transcribedProof、excerpt、comment、overallComment、modelProof、nextSteps の中で数式や記号を書く場合は、必ず $...$（インライン数式）または $$...$$（独立行数式）の LaTeX 形式で記述してください（例: $\\triangle ABC \\equiv \\triangle DEF$, $\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}$）。
5. stepByStepFeedback では、答案の流れを論理的なステップに分解し、それぞれの該当記述（excerpt）と判定（valid / partial / error）、および「どこが良いか・何が不足しているか・どう書き直せばよいか」の具体的なフィードバックを日本語で簡潔に記述してください。
6. 補足の問題文（problemHint）が提供されている場合は、その問題設定を基準として解答の正当性を厳密に照合してください。画像内に問題文がある場合はそれも併せて読み取ってください。`;

interface GradeProofBody {
  imageBase64?: unknown;
  mimeType?: unknown;
  problemHint?: unknown;
}

function extractBase64Payload(raw: string): string {
  const commaIdx = raw.indexOf(',');
  if (raw.startsWith('data:') && commaIdx !== -1) {
    return raw.slice(commaIdx + 1).trim();
  }
  return raw.trim();
}

function getErrorMessage(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  if (rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('API key')) {
    return {
      status: 400,
      message: 'APIキーの設定を確認してください。AI Studio の Settings > Secrets パネルで GEMINI_API_KEY を確認できます。',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return {
      status: 429,
      message: 'リクエストが集中しているか利用上限に達しました。しばらく待ってから再度お試しください。',
    };
  }
  return {
    status: 500,
    message: '採点処理中にエラーが発生しました。画像の形式やサイズを確認し、もう一度お試しください。',
  };
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '16mb' }));

  app.use('/api', (req: Request, res: Response, next) => {
    const origin = req.headers.origin;
    const allowed = process.env.ALLOWED_ORIGIN;
    if (
      origin &&
      (!allowed ||
        allowed === '*' ||
        allowed
          .split(',')
          .map((item) => item.trim())
          .includes(origin))
    ) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/grade-proof', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: 'サーバーに GEMINI_API_KEY が設定されていません。Settings > Secrets パネルを確認してください。',
        });
        return;
      }

      const body = (req.body ?? {}) as GradeProofBody;
      const rawImage = typeof body.imageBase64 === 'string' ? body.imageBase64 : '';
      const rawMime = typeof body.mimeType === 'string' ? body.mimeType.toLowerCase().trim() : '';
      const problemHint = typeof body.problemHint === 'string' ? body.problemHint.trim().slice(0, 2000) : '';

      if (!rawImage) {
        res.status(400).json({ error: '証明問題の画像データが指定されていません。' });
        return;
      }

      const normalizedMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
      if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
        res.status(400).json({ error: '対応していない画像形式です。PNG / JPEG / WebP 形式の画像を選択してください。' });
        return;
      }

      const base64Data = extractBase64Payload(rawImage);
      if (base64Data.length < 32 || base64Data.length > 14 * 1024 * 1024) {
        res.status(400).json({ error: '画像データのサイズが無効です（10MB以下の画像をご利用ください）。' });
        return;
      }

      const promptText = problemHint
        ? `以下の問題設定・補足条件を前提として、添付された証明答案の画像を採点・評価してください。\n\n【補足の問題文・採点メモ】\n${problemHint}`
        : '添付された画像に含まれる数学の証明問題と解答を読み取り、厳密に採点・評価してください。';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: normalizedMime,
                data: base64Data,
              },
            },
            {
              text: promptText,
            },
          ],
        },
        config: {
          systemInstruction: EVALUATION_SYSTEM_INSTRUCTION,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isValidMathImage: {
                type: Type.BOOLEAN,
                description: '画像から数学の問題または証明の解答が読み取れる場合は true、無関係な画像や白紙の場合は false。',
              },
              problemSummary: {
                type: Type.STRING,
                description: '画像または補足から把握した証明問題の概要（1〜2文、LaTeX数式可）。',
              },
              transcribedProof: {
                type: Type.STRING,
                description: '画像から文字起こしした解答内容の全文（LaTeX数式は $...$ または $$...$$ で表現）。',
              },
              totalScore: {
                type: Type.INTEGER,
                description: '100点満点の総合得点（criteriaScores の合計値）。',
              },
              verdict: {
                type: Type.STRING,
                enum: ['excellent', 'good', 'needs_improvement', 'incorrect'],
                description: '総合評価ランク。',
              },
              verdictLabel: {
                type: Type.STRING,
                description: '判定の日本語ラベル（例: 正解（論理完璧）、概ね正解（軽微な不備））。',
              },
              overallComment: {
                type: Type.STRING,
                description: '全体の講評（良い点と改善点を2〜4文で明確に説明）。',
              },
              criteriaScores: {
                type: Type.ARRAY,
                description: '4つの評価観点ごとの採点結果（各25点満点）。',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    score: { type: Type.INTEGER },
                    maxScore: { type: Type.INTEGER },
                    comment: { type: Type.STRING },
                  },
                  required: ['name', 'score', 'maxScore', 'comment'],
                },
              },
              stepByStepFeedback: {
                type: Type.ARRAY,
                description: '証明のステップごとの添削フィードバック。',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stepNumber: { type: Type.INTEGER },
                    excerpt: { type: Type.STRING },
                    status: {
                      type: Type.STRING,
                      enum: ['valid', 'partial', 'error'],
                    },
                    comment: { type: Type.STRING },
                  },
                  required: ['stepNumber', 'excerpt', 'status', 'comment'],
                },
              },
              modelProof: {
                type: Type.STRING,
                description: '満点水準の模範解答・改善例（LaTeX数式を使用）。',
              },
              nextSteps: {
                type: Type.ARRAY,
                description: '今後の記述力向上のための具体的な改善ポイント（1〜3件）。',
                items: { type: Type.STRING },
              },
            },
            required: [
              'isValidMathImage',
              'problemSummary',
              'transcribedProof',
              'totalScore',
              'verdict',
              'verdictLabel',
              'overallComment',
              'criteriaScores',
              'stepByStepFeedback',
              'modelProof',
              'nextSteps',
            ],
          },
        },
      });

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({ error: '採点結果の生成が空でした。もう一度お試しください。' });
        return;
      }

      const parsed = JSON.parse(rawJson);
      res.json(parsed);
    } catch (error) {
      console.error('Error grading proof:', error);
      const mapped = getErrorMessage(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: { server: httpServer },
        hmr: { server: httpServer },
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
