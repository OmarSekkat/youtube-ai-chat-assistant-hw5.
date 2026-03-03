import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import OpenAI from 'openai';
import { computeStatsJson, plotMetricVsTimeData, findVideoToPlay } from './tools.js';
import { getUserById } from './db.js';

async function generateImage(prompt, imageBase64) {
  const openaiImg = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const response = await openaiImg.images.generate({
    model: 'dall-e-3',
    prompt,
    n: 1,
    size: '1024x1024',
  });
  const b64 = response?.data?.[0]?.b64_json;
  const url = response?.data?.[0]?.url;
  if (b64) return { success: true, imageBase64: b64, format: 'png' };
  if (url) return { success: true, imageUrl: url };
  throw new Error('No image in response');
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function getOpenAI() {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('OPENAI_API_KEY is not set');
  return new OpenAI({ apiKey: key });
}

const SYSTEM_PROMPT_PATH = path.join(__dirname, '../public/prompt_chat.txt');

function getSystemPrompt(userFirstName, userLastName) {
  let base = '';
  try {
    base = fs.readFileSync(SYSTEM_PROMPT_PATH, 'utf8');
  } catch (_) {
    base = 'You are a YouTube Analyze Assistant. Address the user by name when you know it.';
  }
  const name = [userFirstName, userLastName].filter(Boolean).join(' ') || 'there';
  return `${base}\n\nThe user you are talking to is: ${name}. In your first message, greet them by name (e.g. "Hi ${userFirstName || name}!").`;
}

const toolDefinitions = [
  {
    type: 'function',
    function: {
      name: 'generateImage',
      description: 'Generate an image from a text prompt. User can optionally provide an anchor image. Use when user asks to generate, create, or draw an image.',
      parameters: {
        type: 'object',
        properties: {
          prompt: { type: 'string', description: 'Text description of the image to generate' },
          anchor_image_base64: { type: 'string', description: 'Optional base64 image for reference' },
        },
        required: ['prompt'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'plot_metric_vs_time',
      description: 'Plot a numeric field (view_count, like_count, comment_count, duration) vs time for channel videos. Use when user asks to plot or graph a metric over time.',
      parameters: {
        type: 'object',
        properties: {
          metric_field: { type: 'string', description: 'Field name: view_count, like_count, comment_count, or duration' },
        },
        required: ['metric_field'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'play_video',
      description: 'Get a video from channel data to play. User can specify by title (e.g. "asbestos"), ordinal ("first", "second"), or "most viewed". Opens in new tab.',
      parameters: {
        type: 'object',
        properties: {
          spec: { type: 'string', description: 'Which video: title fragment, "first"/"second"/"1", or "most viewed"' },
        },
        required: ['spec'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'compute_stats_json',
      description: 'Compute mean, median, std, min, max for a numeric field in channel JSON. Use when user asks for statistics, average, or distribution.',
      parameters: {
        type: 'object',
        properties: {
          field: { type: 'string', description: 'Numeric field: view_count, like_count, comment_count, or duration' },
        },
        required: ['field'],
      },
    },
  },
];

export const chatRoutes = (() => {
  const router = express.Router();

  router.post('/message', async (req, res) => {
    if (!req.session?.userId) {
      return res.status(401).json({ error: 'Not logged in' });
    }
    const user = getUserById(req.session.userId);
    const { messages, channelJson, imageBase64 } = req.body;
    const systemPrompt = getSystemPrompt(user?.first_name || '', user?.last_name || '');

    let contextContent = systemPrompt;
    if (channelJson && typeof channelJson === 'object' && channelJson.videos) {
      contextContent += '\n\nCurrent channel JSON loaded by the user (use for tools):\n' + JSON.stringify(channelJson).slice(0, 80000);
    }

    const openaiMessages = [
      { role: 'system', content: contextContent },
      ...(messages || []).map((m) => ({
        role: m.role,
        content: m.content || '',
      })),
    ];

    const collectedToolResults = [];

    let openai;
    const run = async (msgs, toolResults) => {
      if (!openai) openai = getOpenAI();
      const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: toolResults ? [...msgs, { role: 'assistant', content: null, tool_calls: toolResults.tool_calls }, { role: 'tool', tool_call_id: toolResults.tool_call_id, content: toolResults.content }] : msgs,
        tools: toolDefinitions,
        tool_choice: 'auto',
      });
      const choice = response.choices?.[0];
      if (!choice) throw new Error('No response');
      if (choice.finish_reason === 'tool_calls' && choice.message?.tool_calls?.length) {
        const toolCall = choice.message.tool_calls[0];
        const name = toolCall.function?.name;
        let args = {};
        try {
          args = JSON.parse(toolCall.function?.arguments || '{}');
        } catch (_) {}
        let result;
        const data = channelJson?.videos ? channelJson : null;
        if (name === 'generateImage') {
          result = await generateImage(args.prompt, args.anchor_image_base64 || imageBase64);
        } else if (name === 'plot_metric_vs_time') {
          const plotData = plotMetricVsTimeData(data, args.metric_field || 'view_count');
          result = { type: 'plot_metric_vs_time', metric_field: args.metric_field, data: plotData };
        } else if (name === 'play_video') {
          const video = findVideoToPlay(data, args.spec);
          result = video ? { type: 'play_video', video: { title: video.title, thumbnail: video.thumbnail, video_url: video.video_url, video_id: video.video_id } } : { error: 'No matching video' };
        } else if (name === 'compute_stats_json') {
          const stats = computeStatsJson(data, args.field || 'view_count');
          result = stats || { error: 'No numeric data for that field' };
        } else {
          result = { error: 'Unknown tool' };
        }
        collectedToolResults.push(result);
        return run(
          [...msgs, choice.message],
          { tool_calls: choice.message.tool_calls, tool_call_id: toolCall.id, content: JSON.stringify(result) }
        );
      }
      return { message: choice.message, usage: response.usage };
    };

    try {
      const out = await run(openaiMessages);
      res.json({ message: out.message, usage: out.usage, toolResults: collectedToolResults });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message || 'Chat failed' });
    }
  });

  return router;
})();
