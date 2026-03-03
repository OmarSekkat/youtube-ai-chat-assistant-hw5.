import express from 'express';
import { Innertube } from 'youtubei.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, '../public');

export const youtubeRoutes = (() => {
  const router = express.Router();
  let innertube;

  async function getInnertube() {
    if (!innertube) innertube = await Innertube.create();
    return innertube;
  }

  function parseDuration(dur) {
    if (!dur || typeof dur === 'number') return dur;
    if (typeof dur === 'string') {
      const parts = dur.replace(/[PT]/g, '').split(/[HMS]/).filter(Boolean).map(Number);
      let sec = 0;
      if (parts.length === 3) sec = parts[0] * 3600 + parts[1] * 60 + parts[2];
      else if (parts.length === 2) sec = parts[0] * 60 + parts[1];
      else if (parts.length === 1) sec = parts[0];
      return sec;
    }
    return 0;
  }

  function sendLine(res, obj) {
    res.write(JSON.stringify(obj) + '\n');
    if (typeof res.flush === 'function') res.flush();
  }

  router.post('/download', async (req, res) => {
    const { channelUrl, maxVideos = 10 } = req.body;
    if (!channelUrl) {
      return res.status(400).json({ error: 'Channel URL required' });
    }
    const max = Math.min(Math.max(1, parseInt(maxVideos, 10) || 10), 100);
    res.setHeader('Content-Type', 'application/x-ndjson');
    res.setHeader('Transfer-Encoding', 'chunked');
    res.flushHeaders && res.flushHeaders();
    try {
      const yt = await getInnertube();
      let channel = null;
      const channelIdMatch = channelUrl.match(/youtube\.com\/channel\/(UC[\w-]+)/i);
      if (channelIdMatch) {
        channel = await yt.getChannel(channelIdMatch[1]);
      }
      if (!channel) {
        try {
          const resolved = await yt.resolveURL(channelUrl);
          if (resolved?.endpoint) {
            const channelPage = await yt.call(resolved.endpoint, { parse: true });
            channel = channelPage?.page;
          }
        } catch (_) {}
      }
      if (!channel) {
        sendLine(res, { error: 'Could not resolve or load channel URL. Try using the channel ID URL (e.g. youtube.com/channel/UC...)' });
        return res.end();
      }
      if (channel.getChannel) channel = await channel.getChannel();
      if (!channel?.videos?.length) {
        const more = await channel?.getVideos?.();
        if (more) channel = more;
      }
      const videoList = (channel?.videos || [])
        .filter((v) => v?.id)
        .slice(0, max)
        .map((v) => ({ id: v.id, title: v.title?.text || v.title || 'Unknown' }));

      const results = [];
      const total = videoList.length;
      for (let i = 0; i < videoList.length; i++) {
        const { id, title } = videoList[i];
        try {
          const info = await yt.getBasicInfo(id);
          const primary = info?.basic_info;
          const desc = (info?.description || primary?.short_description || '').slice(0, 5000);
          let transcript = '';
          // getTranscript() throws for basic info; use getInfo() for full transcript if needed
          const viewCount = primary?.view_count ?? info?.view_count ?? 0;
          const likeCount = primary?.like_count ?? info?.like_count ?? 0;
          const durationSec = parseDuration(primary?.duration ?? info?.duration) || 0;
          const published = primary?.published ?? info?.published ?? null;
          const thumb = primary?.thumbnail?.[0]?.url || info?.thumbnail?.[0]?.url || `https://i.ytimg.com/vi/${id}/default.jpg`;
          const commentCount = primary?.comment_count ?? info?.comment_count ?? null;
          results.push({
            video_id: id,
            title: title || primary?.title || 'Unknown',
            description: desc,
            transcript: transcript || null,
            duration: durationSec,
            release_date: published,
            view_count: viewCount,
            like_count: likeCount,
            comment_count: commentCount,
            thumbnail: thumb,
            video_url: `https://www.youtube.com/watch?v=${id}`,
          });
        } catch (e) {
          results.push({
            video_id: id,
            title,
            description: '',
            transcript: null,
            duration: 0,
            release_date: null,
            view_count: 0,
            like_count: 0,
            comment_count: null,
            thumbnail: `https://i.ytimg.com/vi/${id}/default.jpg`,
            video_url: `https://www.youtube.com/watch?v=${id}`,
            error: String(e.message),
          });
        }
        sendLine(res, { type: 'progress', current: i + 1, total });
      }

      const channelName = channel?.header?.title?.text || channel?.metadata?.title || 'Channel';
      const output = { channel: channelName, channel_url: channelUrl, videos: results };
      const filename = `channel_${Date.now()}.json`;
      const filepath = path.join(publicDir, filename);
      if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });
      fs.writeFileSync(filepath, JSON.stringify(output, null, 2), 'utf8');
      sendLine(res, { type: 'done', success: true, filename, data: output });
    } catch (err) {
      console.error(err);
      sendLine(res, { type: 'error', error: err.message || 'Download failed' });
    }
    res.end();
  });

  return router;
})();
