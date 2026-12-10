import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  Download,
  AlertCircle,
  ImagePlus,
  Sliders,
  Play,
  Pause,
  Upload,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ArrowUpToLine,
  Minus,
  ArrowDownToLine,
} from 'lucide-react';
import { GlassButton } from './components/GlassButton';
import { GlassModal } from './components/GlassModal';
import { GlassProgress } from './components/GlassProgress';
import {
  CAPTION_TEMPLATES,
  TEMPLATE_CATEGORIES,
  type CaptionTemplateConfig,
  type TemplateCategory,
} from './data/captionTemplates';

const API_BASE =
  import.meta.env.VITE_API_URL ||
  (window.location.hostname === 'localhost'
    ? 'http://localhost:3000'
    : 'https://energetic-smile-production-a1100d47.up.railway.app');

const GOOGLE_FONTS = [
  'Roboto',
  'Montserrat',
  'Poppins',
  'Oswald',
  'Bebas Neue',
  'Playfair Display',
  'Charm',
  'Inter',
  'Plus Jakarta Sans',
];

interface CaptionSegment {
  id?: string;
  start: string;
  end: string;
  text: string;
}

function parseTimeToSeconds(ts: string): number {
  const parts = String(ts || '0:00').trim().split(':').map(Number);
  if (parts.length === 2) return (parts[0] || 0) * 60 + (parts[1] || 0);
  if (parts.length === 3) return (parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0);
  return 0;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function App() {
  // Left panel tabs
  const [leftTab, setLeftTab] = useState<'captions' | 'transcript'>('captions');
  const [activeCategory, setActiveCategory] = useState<'All' | TemplateCategory>('All');
  const [customTemplates, setCustomTemplates] = useState<CaptionTemplateConfig[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<CaptionTemplateConfig>(
    CAPTION_TEMPLATES.find((t) => t.category === 'Karaoke') || CAPTION_TEMPLATES[0]
  );

  // Right panel Edit Caption state (defaults X=50, Y=70)
  const [posX, setPosX] = useState<number>(50);
  const [posY, setPosY] = useState<number>(70);
  const [hAlign, setHAlign] = useState<'left' | 'center' | 'right'>('center');
  const [vAlign, setVAlign] = useState<'top' | 'middle' | 'bottom'>('bottom');
  const [textSize, setTextSize] = useState<number>(90);
  const [fontFamily1, setFontFamily1] = useState<string>('Roboto');
  const [fontFamily2, setFontFamily2] = useState<string>('Charm');
  const [color1, setColor1] = useState<string>('#FFFFFF');
  const [color2, setColor2] = useState<string>('#FFD166');
  const [strokeWidth, setStrokeWidth] = useState<number>(4);
  const [shadowDepth, setShadowDepth] = useState<number>(2);
  const [backgroundBox, setBackgroundBox] = useState<boolean>(false);
  const [animation, setAnimation] = useState<'pop' | 'fade' | 'glow' | 'slide' | 'none'>('pop');
  const [maxWordsPerLine, setMaxWordsPerLine] = useState<number>(3);
  const [uppercase, setUppercase] = useState<boolean>(false);
  const [advancedOpen, setAdvancedOpen] = useState<boolean>(false);

  // Video & transcription state
  const [localVideoUrl, setLocalVideoUrl] = useState<string | null>(null);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [captions, setCaptions] = useState<CaptionSegment[]>([]);
  const [renderedUrl, setRenderedUrl] = useState<string | null>(null);
  const [resolution, setResolution] = useState<'720p' | '1080p'>('1080p');
  const [stage, setStage] = useState<'Idle' | 'Uploading' | 'Transcribing' | 'Rendering' | 'Done' | 'Error'>('Idle');
  const [progress, setProgress] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Player & timeline state
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const styleImageInputRef = useRef<HTMLInputElement>(null);

  const applyTemplateToEditor = (tpl: CaptionTemplateConfig) => {
    setRenderedUrl(null);
    setSelectedTemplate(tpl);
    setFontFamily1(tpl.fontFamily1);
    setFontFamily2(tpl.fontFamily2);
    setColor1(tpl.color1);
    setColor2(tpl.color2);
    setTextSize(tpl.textSize);
    setStrokeWidth(tpl.strokeWidth);
    setShadowDepth(tpl.shadowDepth);
    setBackgroundBox(tpl.backgroundBox);
    setAnimation(tpl.animation);
    setMaxWordsPerLine(tpl.maxWordsPerLine);
    setUppercase(tpl.uppercase);
  };

  const categoryTemplates = useMemo(() => {
    if (activeCategory === 'All') {
      return [...customTemplates, ...CAPTION_TEMPLATES];
    }
    const builtIn = CAPTION_TEMPLATES.filter((t) => t.category === activeCategory);
    if (activeCategory === 'My Captions') {
      return [...customTemplates, ...builtIn];
    }
    return builtIn;
  }, [activeCategory, customTemplates]);

  // Active caption segment for live preview
  const activeCaption = useMemo(() => {
    if (captions.length === 0) return null;
    return (
      captions.find((c) => {
        const s = parseTimeToSeconds(c.start);
        const e = parseTimeToSeconds(c.end);
        return currentTime >= s && currentTime <= e;
      }) || null
    );
  }, [captions, currentTime]);

  const activeWords = useMemo(() => {
    if (!activeCaption) return [];
    const text = uppercase ? activeCaption.text.toUpperCase() : activeCaption.text;
    const words = text.split(/\s+/).filter(Boolean);
    return words.slice(0, maxWordsPerLine * 2);
  }, [activeCaption, uppercase, maxWordsPerLine]);

  // Highlighted word index based on elapsed fraction of active caption
  const activeWordIndex = useMemo(() => {
    if (!activeCaption || activeWords.length === 0) return -1;
    const s = parseTimeToSeconds(activeCaption.start);
    const e = Math.max(s + 0.3, parseTimeToSeconds(activeCaption.end));
    const frac = Math.min(0.999, Math.max(0, (currentTime - s) / (e - s)));
    return Math.floor(frac * activeWords.length);
  }, [activeCaption, activeWords, currentTime]);

  useEffect(() => {
    return () => {
      if (localVideoUrl) URL.revokeObjectURL(localVideoUrl);
    };
  }, [localVideoUrl]);

  const handleVideoUpload = async (file?: File) => {
    if (!file) return;
    setErrorMsg(null);
    setRenderedUrl(null);
    setVideoId(null);
    setLocalVideoUrl(URL.createObjectURL(file));
    setStage('Uploading');
    setProgress(30);

    try {
      const formData = new FormData();
      formData.append('video', file);

      setStage('Transcribing');
      setProgress(60);

      const res = await fetch(`${API_BASE}/api/upload/video`, {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Upload or transcription failed.');
      }

      setVideoId(data.video_id);
      setCaptions(Array.isArray(data.captions) ? data.captions : []);
      setStage('Done');
      setProgress(100);
    } catch (err: unknown) {
      setStage('Error');
      setProgress(0);
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleStyleImageUpload = async (file?: File) => {
    if (!file) return;
    setErrorMsg(null);
    setStage('Rendering');

    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await fetch(`${API_BASE}/api/templates/from-image`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to copy style from image.');

      if (data.template) {
        const newTpl: CaptionTemplateConfig = {
          id: data.template.id,
          name: data.template.name || 'Custom Image Style',
          category: 'My Captions',
          fontFamily1: data.template.font || 'Roboto',
          fontFamily2: 'Charm',
          color1: data.template.color || '#FFFFFF',
          color2: '#FFD166',
          textSize: 95,
          uppercase: false,
          highlightMode: 'color',
          animation: data.template.animation === 'fade' ? 'fade' : 'pop',
          maxWordsPerLine: 3,
          position: data.template.position || 'bottom',
          strokeWidth: 4,
          shadowDepth: 2,
          backgroundBox: false,
        };
        setCustomTemplates((prev) => [newTpl, ...prev]);
        setActiveCategory('My Captions');
        applyTemplateToEditor(newTpl);
      }
      setStage('Done');
    } catch (err: unknown) {
      setStage('Error');
      setErrorMsg(err instanceof Error ? err.message : 'Image style extraction failed.');
    }
  };

  const handleExport = async () => {
    if (!videoId) {
      setErrorMsg('Please upload a video first.');
      return;
    }
    setErrorMsg(null);
    setStage('Rendering');
    setProgress(45);

    try {
      const res = await fetch(`${API_BASE}/api/captions/apply-style`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          video_id: videoId,
          template_id: '1',
          resolution,
          custom_style: {
            posX,
            posY,
            hAlign,
            vAlign,
            textSize,
            fontFamily1,
            fontFamily2,
            color1,
            color2,
            strokeWidth,
            shadowDepth,
            backgroundBox,
            animation,
            maxWordsPerLine,
            uppercase,
          },
          edited_captions: captions.map((c, idx) => ({
            id: c.id || String(idx),
            text: c.text,
            start_time: c.start,
            end_time: c.end,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to render video.');

      setRenderedUrl(data.rendered_video?.rendered_url || null);
      setStage('Done');
      setProgress(100);
    } catch (err: unknown) {
      setStage('Error');
      setErrorMsg(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play();
      setIsPlaying(true);
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#07070d] text-white selection:bg-pink-500/40">
      {/* Liquid Glass Background Orbs */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="liquid-orb-1 absolute -top-32 -left-24 h-[420px] w-[420px] rounded-full bg-purple-600/30 blur-[120px]" />
        <div className="liquid-orb-2 absolute top-1/4 -right-28 h-[460px] w-[460px] rounded-full bg-pink-500/25 blur-[130px]" />
        <div className="liquid-orb-3 absolute -bottom-32 left-1/4 h-[400px] w-[400px] rounded-full bg-blue-600/25 blur-[120px]" />
        <div className="noise-overlay absolute inset-0" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1600px] px-4 py-4">
        {/* Top Studio Bar */}
        <header className="glass glass-pill mb-4 flex flex-wrap items-center justify-between gap-3 px-5 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="glass-subtle glass-pill flex h-8 w-8 items-center justify-center text-pink-300">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-['Plus_Jakarta_Sans'] text-base font-bold tracking-tight text-glass">
              OneCaption
            </span>
            <span className="glass-subtle glass-pill px-2.5 py-0.5 text-[11px] text-white/80">
              {stage}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="video/mp4,video/quicktime,video/x-msvideo,.mp4,.mov,.avi"
              className="hidden"
              onChange={(e) => handleVideoUpload(e.target.files?.[0])}
            />
            <GlassButton size="sm" onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" />
              Upload Video
            </GlassButton>

            <select
              value={resolution}
              onChange={(e) => setResolution(e.target.value as '720p' | '1080p')}
              aria-label="Export resolution"
              className="rounded-full bg-white/[0.08] border border-white/[0.18] px-3 py-1.5 text-xs text-white focus:outline-none"
            >
              <option value="1080p" className="bg-[#12121c]">1080p HD</option>
              <option value="720p" className="bg-[#12121c]">720p Fast</option>
            </select>

            <GlassButton
              variant="primary"
              size="sm"
              disabled={!videoId || stage === 'Uploading' || stage === 'Transcribing' || stage === 'Rendering'}
              onClick={handleExport}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Export
            </GlassButton>

            {renderedUrl && videoId && (
              <a href={`${API_BASE}/api/download/${videoId}`} download>
                <GlassButton variant="default" size="sm">
                  <Download className="h-3.5 w-3.5" />
                  Download MP4
                </GlassButton>
              </a>
            )}
          </div>
        </header>

        {(stage === 'Uploading' || stage === 'Transcribing' || stage === 'Rendering') && (
          <div className="mb-4">
            <GlassProgress value={progress} label={`${stage}...`} />
          </div>
        )}

        {errorMsg && (
          <div className="glass-subtle mb-4 flex items-center gap-2 border-red-400/40 bg-red-500/15 px-4 py-2.5 text-xs text-red-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 3-Column Studio */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* LEFT PANEL: Captions / Transcript */}
          <aside className="glass order-2 lg:order-1 lg:col-span-4 p-4 flex flex-col max-h-[48vh] lg:max-h-[80vh]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setLeftTab('captions')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition ${
                    leftTab === 'captions' ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white'
                  }`}
                >
                  Captions
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab('transcript')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition ${
                    leftTab === 'transcript' ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white'
                  }`}
                >
                  Transcript ({captions.length})
                </button>
              </div>

              <input
                ref={styleImageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleStyleImageUpload(e.target.files?.[0])}
              />
              <GlassButton size="sm" onClick={() => styleImageInputRef.current?.click()}>
                <ImagePlus className="h-3.5 w-3.5" />
                Copy Image
              </GlassButton>
            </div>

            {leftTab === 'captions' ? (
              <>
                {/* Category Tabs */}
                <div className="flex flex-wrap gap-1.5 pb-3 mb-3 border-b border-white/10">
                  {(['All', ...TEMPLATE_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer transition ${
                        activeCategory === cat
                          ? 'bg-pink-500/35 text-white border border-pink-400/50'
                          : 'bg-white/[0.05] text-white/70 hover:bg-white/[0.12]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Template Cards Grid */}
                <div className="grid grid-cols-2 gap-2.5 overflow-y-auto pr-1">
                  {categoryTemplates.map((tpl) => {
                    const isSelected = selectedTemplate.id === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applyTemplateToEditor(tpl)}
                        className={`rounded-2xl bg-[#11121b] p-3 text-center transition cursor-pointer border ${
                          isSelected
                            ? 'border-pink-400 shadow-[0_0_18px_rgba(236,72,153,0.35)]'
                            : 'border-white/10 hover:border-white/30'
                        }`}
                      >
                        <div
                          className="min-h-[58px] flex flex-col items-center justify-center leading-tight"
                          style={{
                            fontFamily: tpl.fontFamily1,
                            color: tpl.color1,
                            fontSize: tpl.maxWordsPerLine <= 2 ? '14px' : '11.5px',
                            fontWeight: tpl.uppercase ? 900 : 700,
                            letterSpacing: tpl.uppercase ? '0.04em' : 'normal',
                            textTransform: tpl.uppercase ? 'uppercase' : 'none',
                            textShadow:
                              tpl.animation === 'glow'
                                ? `0 0 12px ${tpl.color2}, 0 0 4px ${tpl.color2}`
                                : '0 2px 4px rgba(0,0,0,0.8)',
                            WebkitTextStroke:
                              tpl.strokeWidth >= 4 ? '0.6px #000' : 'none',
                            backgroundColor: tpl.backgroundBox ? 'rgba(255,255,255,0.12)' : 'transparent',
                            padding: tpl.backgroundBox ? '6px 10px' : '0',
                            borderRadius: tpl.backgroundBox ? '8px' : '0',
                          }}
                        >
                          {tpl.category === 'Multiline' || tpl.maxWordsPerLine >= 4 ? (
                            <>
                              <span>The quick brown</span>
                              <span
                                style={{
                                  fontFamily: tpl.fontFamily2,
                                  color: tpl.color2,
                                  fontStyle: tpl.fontFamily2 === 'Charm' || tpl.fontFamily2 === 'Playfair Display' ? 'italic' : 'normal',
                                }}
                              >
                                fox jumps over
                              </span>
                            </>
                          ) : tpl.category === 'Word' || tpl.maxWordsPerLine === 1 ? (
                            <span
                              className="text-base font-black tracking-wider"
                              style={{
                                color: tpl.highlightMode === 'box' ? '#FFFFFF' : tpl.color2,
                                backgroundColor: tpl.highlightMode === 'box' ? tpl.color2 : 'transparent',
                                padding: tpl.highlightMode === 'box' ? '2px 10px' : '0',
                                borderRadius: '6px',
                              }}
                            >
                              QUICK
                            </span>
                          ) : (
                            <span>
                              The{' '}
                              <span
                                style={{
                                  fontFamily: tpl.fontFamily2,
                                  fontStyle: tpl.fontFamily2 === 'Charm' || tpl.fontFamily2 === 'Playfair Display' ? 'italic' : 'normal',
                                  color: tpl.highlightMode === 'box' ? '#FFFFFF' : tpl.color2,
                                  backgroundColor: tpl.highlightMode === 'box' ? tpl.color2 : 'transparent',
                                  padding: tpl.highlightMode === 'box' ? '2px 6px' : '0',
                                  borderRadius: '5px',
                                  textDecoration: tpl.highlightMode === 'underline' ? 'underline' : 'none',
                                }}
                              >
                                quick
                              </span>{' '}
                              brown fox
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-[10px] text-white/50 truncate">{tpl.name}</p>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              /* Transcript Tab */
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {captions.length === 0 ? (
                  <p className="text-xs text-white/50 text-center py-8">
                    Upload a video to generate and edit the transcript.
                  </p>
                ) : (
                  captions.map((cap, idx) => (
                    <div key={idx} className="glass-subtle p-2.5 space-y-1.5">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={cap.start}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCaptions((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, start: val } : c))
                            );
                          }}
                          className="w-20 rounded-lg bg-white/[0.06] border border-white/10 px-2 py-1 text-[11px] text-white/80"
                        />
                        <input
                          type="text"
                          value={cap.end}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCaptions((prev) =>
                              prev.map((c, i) => (i === idx ? { ...c, end: val } : c))
                            );
                          }}
                          className="w-20 rounded-lg bg-white/[0.06] border border-white/10 px-2 py-1 text-[11px] text-white/80"
                        />
                      </div>
                      <input
                        type="text"
                        value={cap.text}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCaptions((prev) =>
                            prev.map((c, i) => (i === idx ? { ...c, text: val } : c))
                          );
                        }}
                        className="w-full rounded-lg bg-white/[0.06] border border-white/15 px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                  ))
                )}
              </div>
            )}
          </aside>

          {/* CENTER PANEL: Video Preview + Live Caption Overlay + Timeline */}
          <main className="glass order-1 lg:order-2 lg:col-span-5 p-4 flex flex-col justify-between">
            <div className="relative flex-1 flex items-center justify-center rounded-2xl bg-black/60 overflow-hidden min-h-[380px]">
              {renderedUrl || localVideoUrl ? (
                <>
                  <video
                    ref={videoRef}
                    src={renderedUrl || localVideoUrl || undefined}
                    onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                    onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                    onEnded={() => setIsPlaying(false)}
                    className="max-h-[460px] w-full object-contain"
                  />

                  {/* Live HTML/CSS Caption Overlay (hidden once burned-in renderedUrl is playing) */}
                  {!renderedUrl && activeWords.length > 0 && (
                    <div
                      className="pointer-events-none absolute px-4"
                      style={{
                        left: `${posX}%`,
                        top: `${posY}%`,
                        transform: 'translate(-50%, -50%)',
                        textAlign: hAlign,
                        width: '85%',
                      }}
                    >
                      <div
                        className="inline-flex flex-wrap justify-center gap-x-1.5 gap-y-1"
                        style={{
                          fontFamily: fontFamily1,
                          fontSize: `${Math.round(
                            (selectedTemplate.category === 'Word' ? 30 : 22) * (textSize / 100)
                          )}px`,
                          fontWeight: 800,
                          color: color1,
                          backgroundColor: backgroundBox ? 'rgba(0,0,0,0.65)' : 'transparent',
                          padding: backgroundBox ? '4px 10px' : '0',
                          borderRadius: '8px',
                          textShadow:
                            animation === 'glow'
                              ? `0 0 18px ${color2}, 0 0 8px ${color2}, ${shadowDepth}px ${shadowDepth}px 4px rgba(0,0,0,0.9)`
                              : `${shadowDepth}px ${shadowDepth}px 4px rgba(0,0,0,0.85)`,
                          WebkitTextStroke: strokeWidth > 0 ? `${Math.min(2, strokeWidth / 2)}px #000` : 'none',
                        }}
                      >
                        {(selectedTemplate.category === 'Word' && activeWordIndex >= 0
                          ? [activeWords[activeWordIndex]]
                          : activeWords
                        ).map((word, wIdx) => {
                          const isActive =
                            selectedTemplate.category === 'Word' || wIdx === activeWordIndex;
                          const isBox = selectedTemplate.highlightMode === 'box' && isActive;
                          const isUnderline =
                            selectedTemplate.highlightMode === 'underline' && isActive;
                          return (
                            <span
                              key={wIdx}
                              style={{
                                fontFamily: isActive ? fontFamily2 : fontFamily1,
                                color: isBox ? '#FFFFFF' : isActive ? color2 : color1,
                                backgroundColor: isBox ? color2 : 'transparent',
                                padding: isBox ? '1px 6px' : '0',
                                borderRadius: isBox ? '5px' : '0',
                                textDecoration: isUnderline ? 'underline' : 'none',
                                transform: isActive && animation === 'pop' ? 'scale(1.12)' : 'scale(1)',
                                transition: 'transform 120ms ease, color 120ms ease',
                                display: 'inline-block',
                              }}
                            >
                              {word}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center p-8">
                  <p className="text-sm font-medium text-white/80">No video loaded</p>
                  <p className="text-xs text-white/50 mt-1 mb-4">
                    Upload an MP4, MOV, or AVI to start captioning
                  </p>
                  <GlassButton variant="primary" size="sm" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="h-3.5 w-3.5" />
                    Choose Video
                  </GlassButton>
                </div>
              )}
            </div>

            {/* Timeline Bar */}
            <div className="mt-3 glass-subtle px-4 py-2.5 flex items-center gap-3">
              <button
                type="button"
                onClick={togglePlay}
                disabled={!localVideoUrl && !renderedUrl}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 cursor-pointer disabled:opacity-40"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>

              <input
                type="range"
                min={0}
                max={duration || 1}
                step={0.05}
                value={currentTime}
                onChange={(e) => {
                  const t = Number(e.target.value);
                  setCurrentTime(t);
                  if (videoRef.current) videoRef.current.currentTime = t;
                }}
                className="flex-1 accent-pink-400"
              />

              <span className="text-xs tabular-nums text-white/75">
                {formatSeconds(currentTime)} / {formatSeconds(duration)}
              </span>
            </div>
          </main>

          {/* RIGHT PANEL: Edit Caption */}
          <aside className="glass order-3 lg:col-span-3 p-4 space-y-4">
            <h2 className="text-sm font-semibold text-glass">Edit Caption</h2>

            {/* Position X / Y */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <label className="flex flex-col gap-1 text-white/75">
                <span>Position X (%)</span>
                <input
                  type="number"
                  min={5}
                  max={95}
                  value={posX}
                  onChange={(e) => setPosX(Number(e.target.value))}
                  className="rounded-xl bg-white/[0.06] border border-white/15 px-2.5 py-1.5 text-white"
                />
              </label>
              <label className="flex flex-col gap-1 text-white/75">
                <span>Position Y (%)</span>
                <input
                  type="number"
                  min={10}
                  max={92}
                  value={posY}
                  onChange={(e) => setPosY(Number(e.target.value))}
                  className="rounded-xl bg-white/[0.06] border border-white/15 px-2.5 py-1.5 text-white"
                />
              </label>
            </div>

            {/* Alignment */}
            <div className="space-y-2 text-xs">
              <span className="text-white/75 block">Alignment</span>
              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-1">
                  {(['left', 'center', 'right'] as const).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setHAlign(a)}
                      className={`p-2 rounded-lg border cursor-pointer ${
                        hAlign === a ? 'bg-white/20 border-pink-400' : 'bg-white/[0.05] border-white/10'
                      }`}
                    >
                      {a === 'left' ? <AlignLeft className="h-3.5 w-3.5" /> : a === 'center' ? <AlignCenter className="h-3.5 w-3.5" /> : <AlignRight className="h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1">
                  {(['top', 'middle', 'bottom'] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setVAlign(v)}
                      className={`p-2 rounded-lg border cursor-pointer ${
                        vAlign === v ? 'bg-white/20 border-pink-400' : 'bg-white/[0.05] border-white/10'
                      }`}
                    >
                      {v === 'top' ? <ArrowUpToLine className="h-3.5 w-3.5" /> : v === 'middle' ? <Minus className="h-3.5 w-3.5" /> : <ArrowDownToLine className="h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Text Size */}
            <label className="flex flex-col gap-1 text-xs text-white/75">
              <span>Text Size: {textSize}%</span>
              <input
                type="range"
                min={50}
                max={160}
                value={textSize}
                onChange={(e) => setTextSize(Number(e.target.value))}
                className="accent-pink-400"
              />
            </label>

            {/* Font Family 1 & 2 */}
            <div className="space-y-2.5 text-xs">
              <label className="flex flex-col gap-1 text-white/75">
                <span>Font Family 1</span>
                <select
                  value={fontFamily1}
                  onChange={(e) => setFontFamily1(e.target.value)}
                  className="rounded-xl bg-white/[0.06] border border-white/15 px-2.5 py-1.5 text-white"
                >
                  {GOOGLE_FONTS.map((f) => (
                    <option key={f} value={f} className="bg-[#12121c]">{f}</option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-white/75">
                <span>Font Family 2 (Active Word)</span>
                <select
                  value={fontFamily2}
                  onChange={(e) => setFontFamily2(e.target.value)}
                  className="rounded-xl bg-white/[0.06] border border-white/15 px-2.5 py-1.5 text-white"
                >
                  {GOOGLE_FONTS.map((f) => (
                    <option key={f} value={f} className="bg-[#12121c]">{f}</option>
                  ))}
                </select>
              </label>
            </div>

            {/* Color 1 & Color 2 */}
            <div className="space-y-2.5 text-xs">
              <label className="flex items-center justify-between gap-2 text-white/75">
                <span>Color 1</span>
                <div className="flex items-center gap-2">
                  <input type="color" value={color1} onChange={(e) => setColor1(e.target.value)} className="h-7 w-7 rounded cursor-pointer bg-transparent" />
                  <input type="text" value={color1} onChange={(e) => setColor1(e.target.value)} className="w-20 rounded-lg bg-white/[0.06] border border-white/15 px-2 py-1 text-white" />
                </div>
              </label>

              <label className="flex items-center justify-between gap-2 text-white/75">
                <span>Color 2</span>
                <div className="flex items-center gap-2">
                  <input type="color" value={color2} onChange={(e) => setColor2(e.target.value)} className="h-7 w-7 rounded cursor-pointer bg-transparent" />
                  <input type="text" value={color2} onChange={(e) => setColor2(e.target.value)} className="w-20 rounded-lg bg-white/[0.06] border border-white/15 px-2 py-1 text-white" />
                </div>
              </label>
            </div>

            <GlassButton className="w-full" size="sm" onClick={() => setAdvancedOpen(true)}>
              <Sliders className="h-3.5 w-3.5" />
              Advanced Settings
            </GlassButton>
          </aside>
        </div>
      </div>

      {/* Advanced Settings Modal */}
      <GlassModal open={advancedOpen} onClose={() => setAdvancedOpen(false)} title="Advanced Caption Settings">
        <div className="space-y-4 text-xs">
          <label className="flex flex-col gap-1">
            <span>Stroke Width: {strokeWidth}px</span>
            <input type="range" min={0} max={10} value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))} className="accent-pink-400" />
          </label>
          <label className="flex flex-col gap-1">
            <span>Shadow Depth: {shadowDepth}px</span>
            <input type="range" min={0} max={8} value={shadowDepth} onChange={(e) => setShadowDepth(Number(e.target.value))} className="accent-pink-400" />
          </label>
          <label className="flex flex-col gap-1">
            <span>Words Per Line: {maxWordsPerLine}</span>
            <input type="range" min={1} max={6} value={maxWordsPerLine} onChange={(e) => setMaxWordsPerLine(Number(e.target.value))} className="accent-pink-400" />
          </label>
          <label className="flex items-center justify-between">
            <span>Background Box</span>
            <input type="checkbox" checked={backgroundBox} onChange={(e) => setBackgroundBox(e.target.checked)} className="accent-pink-400" />
          </label>
          <label className="flex items-center justify-between">
            <span>Uppercase</span>
            <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} className="accent-pink-400" />
          </label>
          <label className="flex flex-col gap-1">
            <span>Animation</span>
            <select value={animation} onChange={(e) => setAnimation(e.target.value as 'pop' | 'fade' | 'glow' | 'slide' | 'none')} className="rounded-xl bg-white/[0.08] border border-white/15 px-3 py-1.5 text-white">
              <option value="pop" className="bg-[#12121c]">Pop</option>
              <option value="fade" className="bg-[#12121c]">Fade</option>
              <option value="glow" className="bg-[#12121c]">Glow</option>
              <option value="slide" className="bg-[#12121c]">Slide</option>
              <option value="none" className="bg-[#12121c]">None</option>
            </select>
          </label>
        </div>
        <div className="mt-6 flex justify-end">
          <GlassButton variant="primary" size="sm" onClick={() => setAdvancedOpen(false)}>Done</GlassButton>
        </div>
      </GlassModal>
    </div>
  );
}

export default App;
