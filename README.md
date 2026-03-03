# YouTube AI Chat Assistant (HW5)

A chat app that acts as a YouTube channel data assistant: download channel metadata, load JSON in chat, and use AI tools to plot metrics, play videos, compute stats, and generate images.

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Environment**
   - Create `.env` in the project root with:
     - `OPENAI_API_KEY=your_openai_key` (required for chat and image generation)
   - Optional: `PORT=3001`, `SESSION_SECRET=any-secret`

3. **Run**
   - Dev (server + Vite client): `npm run dev`
   - Or run server only: `npm run server` (port 3001)
   - And client only: `npm run client` (port 5173)

4. **Pre-download Veritasium channel data (optional)**
   - Use the **YouTube Channel Download** tab in the app: enter `https://www.youtube.com/@veritasium`, set max videos to 10, click **Download Channel Data**, then download the JSON.
   - Or run: `node scripts/download-veritasium.js` (writes `public/veritasium_channel_10.json`).

## Features

- **Chat personalization**: First name and last name on Create Account, stored in DB and used in chat context; AI greets by name.
- **YouTube Channel Download tab**: Enter channel URL, set max videos (1–100), progress bar, download JSON with title, description, transcript (if available), duration, release date, views, likes, comments, video URL.
- **JSON in chat**: Drag a channel JSON file into the chat area to load it into context for the AI and tools.
- **Tools** (described in `public/prompt_chat.txt`):
  - **generateImage**: Generate image from text prompt (optional anchor image); image shown in chat with download and lightbox.
  - **plot_metric_vs_time**: Plot a numeric field (views, likes, comments, duration) vs time; React chart in chat with enlarge and download.
  - **play_video**: Show video card (title + thumbnail); click opens YouTube in new tab. Specify by title, ordinal (first/second), or "most viewed".
  - **compute_stats_json**: Mean, median, std, min, max for a numeric field in the channel JSON.

## Submission

Push to your GitHub repository and submit the repository URL on Canvas.
