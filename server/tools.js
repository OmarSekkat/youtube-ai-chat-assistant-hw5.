import express from 'express';
import OpenAI from 'openai';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function getOpenAI() {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('OPENAI_API_KEY is not set');
  return new OpenAI({ apiKey: key });
}

export const toolsRoutes = (() => {
  const router = express.Router();

  router.post('/generateImage', async (req, res) => {
    try {
      const { prompt, imageBase64 } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: 'Text prompt required' });
      }
      const openai = getOpenAI();
      const response = await openai.images.generate({
        model: 'dall-e-3',
        prompt,
        n: 1,
        size: '1024x1024',
        ...(imageUrl && {
          // DALL-E 3 doesn't support image input; use as reference in prompt if needed
        }),
      });
      const url = response?.data?.[0]?.url;
      const b64 = response?.data?.[0]?.b64_json;
      if (b64) {
        return res.json({ success: true, imageBase64: b64, format: 'png' });
      }
      if (url) {
        return res.json({ success: true, imageUrl: url });
      }
      res.status(500).json({ error: 'No image in response' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message || 'Image generation failed' });
    }
  });

  return router;
})();

export function computeStatsJson(data, field) {
  const videos = Array.isArray(data?.videos) ? data.videos : (Array.isArray(data) ? data : []);
  const values = videos.map((v) => v[field]).filter((x) => typeof x === 'number');
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const sum = values.reduce((a, b) => a + b, 0);
  const mean = sum / values.length;
  const median = sorted.length % 2
    ? sorted[Math.floor(sorted.length / 2)]
    : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
  const variance = values.reduce((a, v) => a + (v - mean) ** 2, 0) / values.length;
  const std = Math.sqrt(variance);
  return {
    field,
    mean: Math.round(mean * 100) / 100,
    median: Math.round(median * 100) / 100,
    std: Math.round(std * 100) / 100,
    min: Math.min(...values),
    max: Math.max(...values),
    count: values.length,
  };
}

export function plotMetricVsTimeData(data, field) {
  const videos = Array.isArray(data?.videos) ? data.videos : (Array.isArray(data) ? data : []);
  return videos
    .map((v) => ({
      date: v.release_date || v.published || '',
      value: typeof v[field] === 'number' ? v[field] : 0,
      title: v.title || '',
    }))
    .filter((d) => d.date)
    .sort((a, b) => new Date(a.date) - new Date(b.date));
}

export function findVideoToPlay(data, spec) {
  const videos = Array.isArray(data?.videos) ? data.videos : (Array.isArray(data) ? data : []);
  if (!videos.length) return null;
  const s = (spec || '').toLowerCase().trim();
  if (s === 'most viewed' || s === 'most viewed video') {
    const sorted = [...videos].sort((a, b) => (b.view_count || 0) - (a.view_count || 0));
    return sorted[0];
  }
  const ordMatch = s.match(/first|1st|second|2nd|third|3rd|(\d+)(?:st|nd|rd|th)?/);
  if (ordMatch) {
    let idx = 0;
    if (ordMatch[1] !== undefined) idx = parseInt(ordMatch[1], 10) - 1;
    else if (/first|1st/.test(s)) idx = 0;
    else if (/second|2nd/.test(s)) idx = 1;
    else if (/third|3rd/.test(s)) idx = 2;
    if (idx >= 0 && idx < videos.length) return videos[idx];
  }
  const byTitle = videos.find((v) => (v.title || '').toLowerCase().includes(s));
  if (byTitle) return byTitle;
  return videos[0];
}
