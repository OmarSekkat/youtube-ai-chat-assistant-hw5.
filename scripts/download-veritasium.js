import { Innertube } from 'youtubei.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, '../public');
const outPath = path.join(publicDir, 'veritasium_channel_10.json');

function parseDuration(dur) {
  if (!dur || typeof dur === 'number') return dur;
  if (typeof dur === 'string') {
    const parts = dur.replace(/[PT]/g, '').split(/[HMS]/).filter(Boolean).map(Number);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 1) return parts[0];
  }
  return 0;
}

async function main() {
  const channelUrl = 'https://www.youtube.com/@veritasium';
  const veritasiumChannelId = 'UCHnyfMqiRRG1u-2MsSQLbXA'; // fallback when resolveURL fails
  const maxVideos = 10;
  console.log('Initializing YouTube client...');
  const yt = await Innertube.create();
  let channel;
  try {
    console.log('Resolving channel URL...');
    const resolved = await yt.resolveURL(channelUrl);
    if (resolved?.endpoint) {
      const channelPage = await yt.call(resolved.endpoint, { parse: true });
      channel = channelPage?.page;
    }
  } catch (_) {}
  if (!channel) {
    console.log('Loading channel by ID...');
    channel = await yt.getChannel(veritasiumChannelId);
  }
  if (!channel) {
    console.error('Could not load channel');
    process.exit(1);
  }
  let ch = channel;
  if (typeof ch.getChannel === 'function') ch = await ch.getChannel();
  if (!ch?.videos?.length && typeof ch?.getVideos === 'function') {
    ch = await ch.getVideos();
  }
  const videoList = (ch?.videos || [])
    .filter((v) => v?.id)
    .slice(0, maxVideos)
    .map((v) => ({ id: v.id, title: v.title?.text || v.title || 'Unknown' }));

  console.log(`Found ${videoList.length} videos. Fetching metadata...`);
  const results = [];
  for (let i = 0; i < videoList.length; i++) {
    const { id, title } = videoList[i];
    process.stdout.write(`  [${i + 1}/${videoList.length}] ${title?.slice(0, 40)}...`);
    try {
      const info = await yt.getBasicInfo(id);
      const primary = info?.basic_info;
      const desc = (info?.description || primary?.short_description || '').slice(0, 5000);
      let transcript = '';
      // getTranscript() throws for basic info; would need getInfo() for transcript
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
      console.log(' ok');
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
      console.log(' error:', e.message);
    }
  }

  const channelName = ch?.header?.title?.text || ch?.metadata?.title || 'Veritasium';
  const output = { channel: channelName, channel_url: channelUrl, videos: results };
  if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(output, null, 2), 'utf8');
  console.log(`\nWrote ${results.length} videos to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
