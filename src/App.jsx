import React, { useState, useEffect, useRef } from 'react';

function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('login'); // login | register | app
  const [tab, setTab] = useState('chat'); // chat | youtube-download

  useEffect(() => {
    fetch('/api/me', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (d.user) setUser(d.user);
        else setView('login');
      })
      .catch(() => setView('login'));
  }, []);

  if (view === 'login' || view === 'register') {
    return (
      <div style={{ maxWidth: 360, margin: '80px auto', padding: 24 }}>
        <h1 style={{ textAlign: 'center', marginBottom: 24 }}>YouTube AI Chat</h1>
        {view === 'login' ? (
          <LoginForm onSuccess={() => setView('app')} onSwitch={() => setView('register')} />
        ) : (
          <RegisterForm onSuccess={() => setView('app')} onSwitch={() => setView('login')} />
        )}
      </div>
    );
  }

  const logout = () => {
    fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).then(() => {
      setUser(null);
      setView('login');
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <header style={{ padding: '12px 20px', borderBottom: '1px solid #333', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0, fontSize: '1.25rem' }}>YouTube AI Chat Assistant</h1>
        <div>
          <span style={{ marginRight: 12 }}>{user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : user?.username}</span>
          <button onClick={logout} style={{ padding: '6px 12px', background: '#333', border: 'none', borderRadius: 6, color: '#fff' }}>Logout</button>
        </div>
      </header>
      <nav style={{ display: 'flex', gap: 0, borderBottom: '1px solid #333' }}>
        <TabButton active={tab === 'chat'} onClick={() => setTab('chat')}>Chat</TabButton>
        <TabButton active={tab === 'youtube-download'} onClick={() => setTab('youtube-download')}>YouTube Channel Download</TabButton>
      </nav>
      <main style={{ flex: 1, overflow: 'auto' }}>
        {tab === 'chat' && <ChatPage user={user} />}
        {tab === 'youtube-download' && <YouTubeDownloadPage />}
      </main>
    </div>
  );
}

function TabButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '12px 24px',
        background: active ? '#1a1a1a' : 'transparent',
        border: 'none',
        borderBottom: active ? '2px solid #3b82f6' : '2px solid transparent',
        color: active ? '#fff' : '#888',
        fontWeight: active ? 600 : 400,
      }}
    >
      {children}
    </button>
  );
}

function LoginForm({ onSuccess, onSwitch }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    setError('');
    fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ username, password }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else {
          window.location.reload();
          onSuccess();
        }
      })
      .catch(() => setError('Login failed'));
  };

  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <input type="text" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} required style={{ padding: 12, borderRadius: 8, border: '1px solid #333', background: '#1a1a1a', color: '#fff' }} />
      <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ padding: 12, borderRadius: 8, border: '1px solid #333', background: '#1a1a1a', color: '#fff' }} />
      {error && <span style={{ color: '#ef4444' }}>{error}</span>}
      <button type="submit" style={{ padding: 12, background: '#3b82f6', border: 'none', borderRadius: 8, color: '#fff' }}>Log in</button>
      <button type="button" onClick={onSwitch} style={{ background: 'none', border: 'none', color: '#888' }}>Create account</button>
    </form>
  );
}

function RegisterForm({ onSuccess, onSwitch }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    setError('');
    fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ username, password, firstName, lastName }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else {
          window.location.reload();
          onSuccess();
        }
      })
      .catch(() => setError('Registration failed'));
  };

  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <input type="text" placeholder="First Name" value={firstName} onChange={(e) => setFirstName(e.target.value)} style={{ padding: 12, borderRadius: 8, border: '1px solid #333', background: '#1a1a1a', color: '#fff' }} />
      <input type="text" placeholder="Last Name" value={lastName} onChange={(e) => setLastName(e.target.value)} style={{ padding: 12, borderRadius: 8, border: '1px solid #333', background: '#1a1a1a', color: '#fff' }} />
      <input type="text" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} required style={{ padding: 12, borderRadius: 8, border: '1px solid #333', background: '#1a1a1a', color: '#fff' }} />
      <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ padding: 12, borderRadius: 8, border: '1px solid #333', background: '#1a1a1a', color: '#fff' }} />
      {error && <span style={{ color: '#ef4444' }}>{error}</span>}
      <button type="submit" style={{ padding: 12, background: '#3b82f6', border: 'none', borderRadius: 8, color: '#fff' }}>Create account</button>
      <button type="button" onClick={onSwitch} style={{ background: 'none', border: 'none', color: '#888' }}>Already have an account? Log in</button>
    </form>
  );
}

function ChatPage({ user }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [channelJson, setChannelJson] = useState(null);
  const [anchorImage, setAnchorImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text && !anchorImage) return;
    const userMsg = { role: 'user', content: text };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          messages: [...messages, userMsg],
          channelJson,
          imageBase64: anchorImage || undefined,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      const assistantContent = data.message?.content || null;
      const toolResults = data.toolResults || [];
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: assistantContent,
          toolResults: toolResults.length ? toolResults : undefined,
        },
      ]);
    } catch (err) {
      setMessages((m) => [...m, { role: 'assistant', content: `Error: ${err.message}`, error: true }]);
    } finally {
      setLoading(false);
      setAnchorImage(null);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    if (file.name.endsWith('.json')) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const json = JSON.parse(reader.result);
          if (json.videos) setChannelJson(json);
          else setChannelJson({ videos: Array.isArray(json) ? json : [] });
        } catch (_) {}
      };
      reader.readAsText(file);
    } else if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => setAnchorImage(reader.result.replace(/^data:[^;]+;base64,/, ''));
      reader.readAsDataURL(file);
    }
  };

  const onDragOver = (e) => { e.preventDefault(); setDragOver(true); };
  const onDragLeave = () => setDragOver(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)', maxWidth: 900, margin: '0 auto' }}>
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        style={{
          padding: 12,
          background: dragOver ? '#1e3a5f' : '#1a1a1a',
          border: `2px dashed ${dragOver ? '#3b82f6' : '#333'}`,
          borderRadius: 8,
          margin: 12,
          textAlign: 'center',
          color: '#888',
        }}
      >
        Drop a channel JSON file here to load into context, or an image to use as anchor for image generation.
        {channelJson && <span style={{ display: 'block', color: '#22c55e', marginTop: 4 }}>Loaded {channelJson.videos?.length || 0} videos</span>}
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: 12 }}>
        {messages.length === 0 && (
          <p style={{ color: '#666', textAlign: 'center' }}>Send a message or load channel JSON and ask for stats, plots, or to play a video.</p>
        )}
        {messages.map((msg, i) => (
          <MessageBubble key={i} msg={msg} />
        ))}
        {loading && <div style={{ color: '#888', padding: 8 }}>Thinking…</div>}
      </div>
      <div style={{ padding: 12, borderTop: '1px solid #333', display: 'flex', gap: 8 }}>
        <input
          type="text"
          placeholder="Message..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
          style={{ flex: 1, padding: 12, borderRadius: 8, border: '1px solid #333', background: '#1a1a1a', color: '#fff' }}
        />
        <button onClick={sendMessage} disabled={loading} style={{ padding: '12px 20px', background: '#3b82f6', border: 'none', borderRadius: 8, color: '#fff' }}>Send</button>
      </div>
    </div>
  );
}

function MessageBubble({ msg }) {
  const [lightbox, setLightbox] = useState(null);
  const [lightboxPayload, setLightboxPayload] = useState(null);
  const isUser = msg.role === 'user';
  const toolResults = msg.toolResults || (msg.toolResult ? [msg.toolResult] : []);

  return (
    <div style={{ marginBottom: 16, display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start' }}>
      <div style={{ maxWidth: '85%', padding: 12, borderRadius: 12, background: isUser ? '#1e3a5f' : '#252525' }}>
        {msg.content && <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>}
        {toolResults.map((tool, idx) => (
          <ToolResultDisplay
            key={idx}
            tool={tool}
            onEnlargeImage={() => { setLightboxPayload(tool); setLightbox('image'); }}
            onEnlargePlot={() => { setLightboxPayload(tool); setLightbox('plot'); }}
          />
        ))}
        {msg.error && <span style={{ color: '#ef4444' }}>{msg.content}</span>}
      </div>
      {lightbox === 'image' && lightboxPayload?.imageBase64 && (
        <Lightbox onClose={() => { setLightbox(null); setLightboxPayload(null); }}>
          <img src={`data:image/png;base64,${lightboxPayload.imageBase64}`} alt="Generated" style={{ maxWidth: '90vw', maxHeight: '90vh' }} />
          <a href={`data:image/png;base64,${lightboxPayload.imageBase64}`} download="generated.png" style={{ marginTop: 12, display: 'inline-block', color: '#3b82f6' }}>Download</a>
        </Lightbox>
      )}
      {lightbox === 'image' && lightboxPayload?.imageUrl && (
        <Lightbox onClose={() => { setLightbox(null); setLightboxPayload(null); }}>
          <img src={lightboxPayload.imageUrl} alt="Generated" style={{ maxWidth: '90vw', maxHeight: '90vh' }} />
          <a href={lightboxPayload.imageUrl} download="generated.png" target="_blank" rel="noopener noreferrer" style={{ marginTop: 12, display: 'inline-block', color: '#3b82f6' }}>Download</a>
        </Lightbox>
      )}
      {lightbox === 'plot' && lightboxPayload?.type === 'plot_metric_vs_time' && (
        <Lightbox onClose={() => { setLightbox(null); setLightboxPayload(null); }}>
          <PlotMetricVsTime data={lightboxPayload.data} metricField={lightboxPayload.metric_field} large download />
        </Lightbox>
      )}
    </div>
  );
}

function ToolResultDisplay({ tool, onEnlargeImage, onEnlargePlot }) {
  if (tool?.imageBase64) return <ToolImage b64={tool.imageBase64} onEnlarge={onEnlargeImage} />;
  if (tool?.imageUrl) return <ToolImage url={tool.imageUrl} onEnlarge={onEnlargeImage} />;
  if (tool?.type === 'plot_metric_vs_time' && tool?.data?.length > 0) {
    return <PlotMetricVsTime data={tool.data} metricField={tool.metric_field} onEnlarge={onEnlargePlot} />;
  }
  if (tool?.type === 'play_video' && tool?.video) return <PlayVideoCard video={tool.video} />;
  if (tool?.field !== undefined && tool?.mean !== undefined) {
    return (
      <pre style={{ background: '#111', padding: 12, borderRadius: 8, overflow: 'auto', fontSize: 13 }}>
        {JSON.stringify({ field: tool.field, mean: tool.mean, median: tool.median, std: tool.std, min: tool.min, max: tool.max, count: tool.count }, null, 2)}
      </pre>
    );
  }
  return null;
}

function ToolImage({ b64, url, onEnlarge }) {
  const src = b64 ? `data:image/png;base64,${b64}` : url;
  const downloadUrl = b64 ? `data:image/png;base64,${b64}` : url;
  return (
    <div style={{ marginTop: 8 }}>
      <img src={src} alt="Generated" style={{ maxWidth: 280, borderRadius: 8, cursor: 'pointer' }} onClick={onEnlarge} />
      <div>
        <a href={downloadUrl} download="generated.png" style={{ fontSize: 14, color: '#3b82f6' }}>Download image</a>
      </div>
    </div>
  );
}

function PlotMetricVsTime({ data, metricField, large, download, onEnlarge }) {
  const width = large ? 700 : 320;
  const height = large ? 400 : 220;
  const padding = { top: 20, right: 20, bottom: 40, left: 50 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;
  const values = data.map((d) => d.value);
  const minV = Math.min(...values, 0);
  const maxV = Math.max(...values, 1);
  const range = maxV - minV || 1;
  const dates = data.map((d) => new Date(d.date));
  const minD = Math.min(...dates);
  const maxD = Math.max(...dates);
  const dateRange = maxD - minD || 1;
  const points = data.map((d, i) => {
    const x = padding.left + (new Date(d.date) - minD) / dateRange * innerWidth;
    const y = padding.top + innerHeight - (d.value - minV) / range * innerHeight;
    return `${x},${y}`;
  }).join(' ');
  const svgRef = useRef(null);
  const downloadSvg = () => {
    if (!svgRef.current) return;
    const svg = svgRef.current;
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `plot_${metricField}_vs_time.svg`;
    a.click();
  };
  return (
    <div style={{ marginTop: 8 }}>
      <svg ref={svgRef} width={width} height={height} style={{ cursor: onEnlarge ? 'pointer' : undefined }} onClick={onEnlarge}>
        <text x={padding.left + innerWidth / 2} y={height - 5} textAnchor="middle" fill="#888" fontSize={12}>{metricField} vs time</text>
        <polyline fill="none" stroke="#3b82f6" strokeWidth={2} points={points} />
        {data.map((d, i) => {
          const x = padding.left + (new Date(d.date) - minD) / dateRange * innerWidth;
          const y = padding.top + innerHeight - (d.value - minV) / range * innerHeight;
          return <circle key={i} cx={x} cy={y} r={3} fill="#3b82f6" />;
        })}
      </svg>
      {download && <button onClick={downloadSvg} style={{ marginTop: 8, padding: '6px 12px', background: '#333', border: 'none', borderRadius: 6, color: '#fff' }}>Download plot</button>}
      {onEnlarge && !download && <button onClick={onEnlarge} style={{ marginTop: 4, fontSize: 12, background: 'none', border: 'none', color: '#3b82f6' }}>Enlarge / Download</button>}
    </div>
  );
}

function PlayVideoCard({ video }) {
  return (
    <a href={video.video_url} target="_blank" rel="noopener noreferrer" style={{ display: 'block', marginTop: 8, textDecoration: 'none', color: 'inherit', maxWidth: 320, border: '1px solid #333', borderRadius: 8, overflow: 'hidden' }}>
      <img src={video.thumbnail} alt="" style={{ width: '100%', display: 'block' }} />
      <div style={{ padding: 10, background: '#1a1a1a' }}>{video.title}</div>
    </a>
  );
}

function Lightbox({ children, onClose }) {
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: '#333', border: 'none', color: '#fff', padding: '8px 16px', borderRadius: 8 }}>Close</button>
      <div onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

function YouTubeDownloadPage() {
  const [channelUrl, setChannelUrl] = useState('https://www.youtube.com/channel/UCHnyfMqiRRG1u-2MsSQLbXA');
  const [maxVideos, setMaxVideos] = useState(10);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const download = async () => {
    setError('');
    setResult(null);
    setProgress({ current: 0, total: 0 });
    setLoading(true);
    try {
      const max = Math.min(100, Math.max(1, parseInt(maxVideos, 10) || 10));
      const res = await fetch('/api/youtube/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ channelUrl, maxVideos: max }),
      });
      if (!res.ok) throw new Error('Download failed');
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const obj = JSON.parse(line);
            if (obj.type === 'progress') setProgress({ current: obj.current, total: obj.total });
            else if (obj.type === 'done') setResult(obj);
            else if (obj.type === 'error' || obj.error) setError(obj.error || 'Error');
          } catch (_) {}
        }
      }
      if (buffer.trim()) {
        try {
          const obj = JSON.parse(buffer);
          if (obj.type === 'done') setResult(obj);
          else if (obj.error) setError(obj.error);
        } catch (_) {}
      }
    } catch (err) {
      setError(err.message || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 560, margin: '24px auto', padding: 24 }}>
      <h2 style={{ marginTop: 0 }}>YouTube Channel Download</h2>
      <p style={{ color: '#888', marginBottom: 24 }}>Enter a YouTube channel URL and download metadata for its videos (title, description, transcript if available, duration, release date, views, likes, comments, URL).</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <label>
          Channel URL
          <input
            type="url"
            value={channelUrl}
            onChange={(e) => setChannelUrl(e.target.value)}
            placeholder="https://www.youtube.com/@channel or https://www.youtube.com/channel/UC..."
            style={{ display: 'block', width: '100%', marginTop: 4, padding: 12, borderRadius: 8, border: '1px solid #333', background: '#1a1a1a', color: '#fff' }}
          />
          <span style={{ fontSize: 12, color: '#666', marginTop: 4, display: 'block' }}>If @username URL fails, use the channel ID URL (e.g. youtube.com/channel/UCHnyfMqiRRG1u-2MsSQLbXA for Veritasium).</span>
        </label>
        <label>
          Max videos (1–100)
          <input
            type="number"
            min={1}
            max={100}
            value={maxVideos}
            onChange={(e) => setMaxVideos(e.target.value)}
            style={{ display: 'block', width: '100%', marginTop: 4, padding: 12, borderRadius: 8, border: '1px solid #333', background: '#1a1a1a', color: '#fff' }}
          />
        </label>
        <button onClick={download} disabled={loading} style={{ padding: 12, background: '#3b82f6', border: 'none', borderRadius: 8, color: '#fff' }}>
          {loading ? 'Downloading…' : 'Download Channel Data'}
        </button>
        {loading && progress.total > 0 && (
          <div>
            <div style={{ height: 8, background: '#333', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ width: `${(progress.current / progress.total) * 100}%`, height: '100%', background: '#3b82f6', transition: 'width 0.2s' }} />
            </div>
            <span style={{ fontSize: 14, color: '#888' }}>{progress.current} / {progress.total} videos</span>
          </div>
        )}
        {error && <div style={{ color: '#ef4444' }}>{error}</div>}
        {result?.filename && (
          <div style={{ padding: 12, background: '#1a1a1a', borderRadius: 8 }}>
            <p style={{ margin: '0 0 8px' }}>Downloaded {result.data?.videos?.length || 0} videos.</p>
            <a href={`/${result.filename}`} download style={{ color: '#3b82f6' }}>Download JSON file</a>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
