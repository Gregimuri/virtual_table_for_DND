'use strict';

const VTTGridFit = (() => {
  function sampleStep(image, maxEdge) {
    const srcW = image.naturalWidth || image.width;
    const srcH = image.naturalHeight || image.height;
    if (!srcW || !srcH) return null;
    const scale = Math.min(1, (maxEdge || 900) / Math.max(srcW, srcH));
    const w = Math.max(64, Math.round(srcW * scale));
    const h = Math.max(64, Math.round(srcH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(image, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    const scores = new Float64Array(Math.floor(w / 3));
    for (let x = 2; x < w - 2; x += 1) {
      let edge = 0;
      for (let y = 1; y < h - 1; y += 2) {
        const i = (y * w + x) * 4;
        const left = data[i - 4] + data[i - 3] + data[i - 2];
        const right = data[i + 4] + data[i + 5] + data[i + 6];
        edge += Math.abs(right - left);
      }
      scores[x] = edge;
    }
    const mean = scores.reduce((sum, value) => sum + value, 0) / Math.max(1, scores.length);
    const peaks = [];
    for (let x = 4; x < scores.length - 4; x += 1) {
      if (scores[x] > mean * 1.35 && scores[x] >= scores[x - 1] && scores[x] >= scores[x + 1]) peaks.push(x);
    }
    if (peaks.length < 4) return null;
    const gaps = [];
    for (let i = 1; i < peaks.length; i += 1) {
      const gap = peaks[i] - peaks[i - 1];
      if (gap >= 6 && gap <= w / 4) gaps.push(gap);
    }
    if (gaps.length < 3) return null;
    gaps.sort((a, b) => a - b);
    const step = gaps[Math.floor(gaps.length / 2)];
    if (!(step > 0)) return null;
    const first = peaks[0];
    const cols = Math.max(2, Math.min(60, Math.round(w / step)));
    const offsetX = ((first / step) % 1 + 1) % 1;
    return {
      cols,
      offsetX: Math.round(offsetX * 100) / 100,
      offsetY: 0,
      type: 'square',
      confidence: Math.min(1, gaps.length / 12),
    };
  }

  async function suggestFromUrl(url) {
    if (!url) return null;
    try {
      const image = await VTTPaint.loadImage(url);
      return sampleStep(image, 960);
    } catch (error) {
      console.error(error);
      return null;
    }
  }

  return { sampleStep, suggestFromUrl };
})();
