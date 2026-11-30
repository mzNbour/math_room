export interface SampleProofAsset {
  id: string;
  label: string;
  fileName: string;
  problemHint: string;
  generateDataUrl: () => string;
}

function drawRuledPaper(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = '#FCFBF7';
  ctx.fillRect(0, 0, width, height);

  // Subtle horizontal notebook rules
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  for (let y = 76; y < height - 30; y += 44) {
    ctx.beginPath();
    ctx.moveTo(36, y);
    ctx.lineTo(width - 36, y);
    ctx.stroke();
  }

  // Subtle vertical margin line
  ctx.strokeStyle = '#FECACA';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(84, 24);
  ctx.lineTo(84, height - 24);
  ctx.stroke();
}

function generateTriangleCongruenceSample(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  drawRuledPaper(ctx, canvas.width, canvas.height);

  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 26px "Noto Sans JP", sans-serif';
  ctx.fillText('【問】 右の図で、AB = DE, BC = EF, ∠B = ∠E のとき、', 105, 62);
  ctx.fillText('△ABC ≡ △DEF であることを証明しなさい。', 105, 106);

  // Draw two clean triangles on the right
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(640, 145);
  ctx.lineTo(590, 275);
  ctx.lineTo(740, 275);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(815, 145);
  ctx.lineTo(765, 275);
  ctx.lineTo(915, 275);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('A', 634, 136);
  ctx.fillText('B', 570, 286);
  ctx.fillText('C', 746, 286);
  ctx.fillText('D', 809, 136);
  ctx.fillText('E', 746, 286);
  ctx.fillText('F', 921, 286);

  // Proof body in dark ink
  ctx.fillStyle = '#1E3A8A';
  ctx.font = '24px "Noto Sans JP", sans-serif';
  const lines = [
    '[証明]',
    '△ABC と △DEF において、',
    '仮定より',
    '  AB = DE   … ①',
    '  BC = EF   … ②',
    '  ∠B = ∠E   … ③',
    '',
    '①, ②, ③ より、',
    '2組の辺とその間の角がそれぞれ等しいので、',
    '  △ABC ≡ △DEF   (証明終)',
  ];

  let y = 194;
  for (const line of lines) {
    ctx.fillText(line, 110, y);
    y += 44;
  }

  return canvas.toDataURL('image/png');
}

function generateInductionFlawedSample(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  drawRuledPaper(ctx, canvas.width, canvas.height);

  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 25px "Noto Sans JP", sans-serif';
  ctx.fillText('【問】 すべての自然数 n について、次の等式が成り立つことを証明せよ。', 105, 62);
  ctx.font = 'bold 26px "IBM Plex Mono", monospace';
  ctx.fillText('1 + 2 + 3 + ... + n = n(n + 1) / 2', 110, 108);

  // Intentionally omit n=1 base case and jump in n=k+1 to showcase constructive feedback
  ctx.fillStyle = '#1E3A8A';
  ctx.font = '24px "Noto Sans JP", sans-serif';
  const lines = [
    '[解答]',
    'n = k のとき成り立つと仮定すると、',
    '  1 + 2 + ... + k = k(k + 1) / 2  … ①',
    '',
    'n = k + 1 のときを考えると、',
    '  1 + 2 + ... + k + (k + 1) = (k + 1)(k + 2) / 2',
    '',
    'よって n = k + 1 のときも成り立つ。',
    'したがって、すべての自然数 n について成り立つ。',
  ];

  let y = 194;
  for (const line of lines) {
    ctx.fillText(line, 110, y);
    y += 44;
  }

  return canvas.toDataURL('image/png');
}

export const SAMPLE_PROOFS: SampleProofAsset[] = [
  {
    id: 'congruence',
    label: '図形の合同証明（模範解答例）',
    fileName: 'sample_triangle_congruence.png',
    problemHint: 'AB = DE, BC = EF, ∠B = ∠E のとき △ABC ≡ △DEF を証明せよ。',
    generateDataUrl: generateTriangleCongruenceSample,
  },
  {
    id: 'induction',
    label: '数学的帰納法（添削ポイントあり）',
    fileName: 'sample_mathematical_induction.png',
    problemHint: 'すべての自然数 n について 1 + 2 + ... + n = n(n+1)/2 を数学的帰納法で証明せよ。',
    generateDataUrl: generateInductionFlawedSample,
  },
];

export async function createThumbnailDataUrl(dataUrl: string, maxWidth = 320): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxWidth / img.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
