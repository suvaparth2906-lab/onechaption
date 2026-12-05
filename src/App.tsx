import { useEffect, useState } from 'react';
import { Sparkles, Check, Zap, Code2, Layers, Download, Wand2, AlertCircle } from 'lucide-react';
import { GlassButton } from './components/GlassButton';
import { GlassToggle } from './components/GlassToggle';
import { GlassModal } from './components/GlassModal';
import { GlassProgress } from './components/GlassProgress';
import { GlassUploadBox } from './components/GlassUploadBox';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface Template {
  id: string;
  name: string;
  font: string;
  color: string;
  size: number;
  position: string;
  animation: string;
  preview_image?: string;
}

export function App() {
  const [isUSD, setIsUSD] = useState(true);
  const [isYearly, setIsYearly] = useState(true);
  const [isDevPlan, setIsDevPlan] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  // Caption Studio state
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('1');
  const [videoId, setVideoId] = useState<string | null>(null);
  const [renderedUrl, setRenderedUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('Ready — drop a video to begin');
  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_BASE}/api/templates`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.templates) && data.templates.length > 0) {
          setTemplates(data.templates);
          setSelectedTemplateId(data.templates[0].id);
        }
      })
      .catch(() => {
        // Fallback if backend is unreachable
        setTemplates([
          { id: '1', name: 'Bold Gaming', font: 'Impact', color: '#FF0000', size: 48, position: 'bottom', animation: 'pop' },
          { id: '2', name: 'Clean Minimal', font: 'Arial', color: '#FFFFFF', size: 36, position: 'bottom', animation: 'fade' },
          { id: '3', name: 'Neon Cyber', font: 'Verdana', color: '#00F5D4', size: 42, position: 'center', animation: 'glow' },
          { id: '4', name: 'Creator Gold', font: 'Trebuchet MS', color: '#FFD166', size: 44, position: 'bottom', animation: 'slide' },
        ]);
      });
  }, []);

  const handleVideoUpload = async (file: File) => {
    setErrorMsg(null);
    setRenderedUrl(null);
    setVideoId(null);
    setIsBusy(true);
    setProgress(25);
    setStatusText('Uploading video & extracting audio...');

    try {
      const formData = new FormData();
      formData.append('video', file);

      setProgress(55);
      setStatusText('Transcribing speech with Gemini...');

      const res = await fetch(`${API_BASE}/api/upload/video`, {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Upload failed.');
      }

      setVideoId(data.video_id);
      setProgress(100);
      setStatusText('Audio transcribed! Select a style below and click Apply Style.');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong.';
      setErrorMsg(message);
      setProgress(0);
      setStatusText('Upload failed');
    } finally {
      setIsBusy(false);
    }
  };

  const handleApplyStyle = async () => {
    if (!videoId) return;
    setErrorMsg(null);
    setIsBusy(true);
    setProgress(40);
    setStatusText('Rendering styled captions with FFmpeg (under 1GB)...');

    try {
      const res = await fetch(`${API_BASE}/api/captions/apply-style`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          video_id: videoId,
          template_id: selectedTemplateId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to render styled video.');
      }

      setRenderedUrl(data.rendered_video?.rendered_url || null);
      setProgress(100);
      setStatusText('Styled video ready! Preview or download below.');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Render failed.';
      setErrorMsg(message);
      setStatusText('Render failed');
    } finally {
      setIsBusy(false);
    }
  };

  const formatPrice = (usdMonthly: number) => {
    const base = isYearly ? Math.round(usdMonthly * 0.8) : usdMonthly;
    if (isUSD) return `$${base}`;
    return `₹${Math.round(base * 84)}`;
  };

  const plans = isDevPlan
    ? [
        {
          name: 'API Starter',
          price: formatPrice(19),
          desc: 'For indie builders & prototypes',
          features: ['1,000 API minutes / mo', 'Webhook callbacks', 'SRT / VTT / JSON export'],
          highlight: false,
        },
        {
          name: 'API Pro',
          price: formatPrice(49),
          desc: 'Production-grade caption pipeline',
          features: ['10,000 API minutes / mo', 'Priority GPU queue', 'Custom diarization'],
          highlight: true,
        },
        {
          name: 'Enterprise SDK',
          price: formatPrice(149),
          desc: 'Dedicated throughput & SLA',
          features: ['Unlimited concurrency', '99.99% uptime SLA', 'Dedicated VPC deploy'],
          highlight: false,
        },
      ]
    : [
        {
          name: 'Creator',
          price: formatPrice(12),
          desc: 'Everything for solo creators',
          features: ['120 mins / month', '1080p clean export', '30+ caption styles'],
          highlight: false,
        },
        {
          name: 'Studio',
          price: formatPrice(29),
          desc: 'Built for teams & agencies',
          features: ['600 mins / month', '4K HDR export', 'Brand kits & team seats'],
          highlight: true,
        },
        {
          name: 'Scale',
          price: formatPrice(79),
          desc: 'High-volume media workflows',
          features: ['2,500 mins / month', 'Batch folder sync', 'Priority support'],
          highlight: false,
        },
      ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#07070d] text-white selection:bg-pink-500/40">
      {/* Animated Liquid Background Orbs */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="liquid-orb-1 absolute -top-32 -left-24 h-[420px] w-[420px] rounded-full bg-purple-600/35 blur-[120px]" />
        <div className="liquid-orb-2 absolute top-1/4 -right-28 h-[460px] w-[460px] rounded-full bg-pink-500/30 blur-[130px]" />
        <div className="liquid-orb-3 absolute -bottom-32 left-1/4 h-[400px] w-[400px] rounded-full bg-blue-600/30 blur-[120px]" />
        <div className="liquid-orb-4 absolute bottom-1/3 right-1/3 h-[340px] w-[340px] rounded-full bg-cyan-400/20 blur-[110px]" />
        <div className="noise-overlay absolute inset-0" />
      </div>

      {/* Main Content */}
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pb-24 pt-6">
        {/* Floating Glass Navbar */}
        <header className="glass glass-pill sticky top-4 z-30 mb-14 flex items-center justify-between px-4 sm:px-6 py-3">
          <div className="flex items-center gap-2.5">
            <div className="glass-subtle glass-pill flex h-9 w-9 items-center justify-center text-pink-300">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-['Plus_Jakarta_Sans'] text-base sm:text-lg font-bold tracking-tight text-glass">
              OneChaption
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="glass-subtle glass-pill hidden sm:inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-white/90">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              Backend Connected
            </span>

            <GlassButton variant="ghost" size="sm" onClick={() => setModalOpen(true)}>
              Docs
            </GlassButton>
            <GlassButton variant="primary" size="sm" onClick={() => setModalOpen(true)}>
              Launch App
            </GlassButton>
          </div>
        </header>

        {/* Hero Section */}
        <section className="mx-auto max-w-3xl text-center mb-16">
          <div className="glass-subtle glass-pill mb-6 inline-flex items-center gap-2 px-4 py-1.5 text-xs font-medium text-pink-200">
            <Zap className="h-3.5 w-3.5" />
            Liquid Glass UI • Apple-inspired translucency
          </div>

          <h1 className="font-['Plus_Jakarta_Sans'] text-4xl sm:text-6xl font-extrabold tracking-tight text-glass leading-[1.1]">
            Captions that float like{' '}
            <span className="bg-gradient-to-r from-purple-300 via-pink-300 to-cyan-200 bg-clip-text text-transparent">
              liquid glass
            </span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-glass-muted max-w-2xl mx-auto">
            Upload any video and generate studio-grade, styled captions in seconds.
            Powered by Gemini speech-to-text, FFmpeg rendering, and Supabase storage.
          </p>
        </section>

        {/* Upload & Caption Studio Card */}
        <section className="glass p-6 sm:p-8 mb-16">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-semibold text-glass flex items-center gap-2">
                <Layers className="h-5 w-5 text-cyan-300" />
                Caption Studio
              </h2>
              <p className="text-sm text-glass-muted mt-0.5">
                Upload a video (MP4, MOV, AVI up to 2GB), pick a template, and download under 1GB.
              </p>
            </div>
            <span className="glass-subtle glass-pill self-start px-3 py-1 text-xs font-medium text-cyan-200">
              Max Output 1GB
            </span>
          </div>

          <GlassUploadBox
            accept="video/mp4,video/quicktime,video/x-msvideo,.mp4,.mov,.avi"
            onFileSelect={handleVideoUpload}
            className="mb-6"
          />

          <GlassProgress value={progress} label={statusText} className="mb-6" />

          {errorMsg && (
            <div className="glass-subtle mb-6 flex items-center gap-2.5 border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-300" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Template Picker */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-glass-muted mb-3">Select Caption Style</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {templates.map((tpl) => {
                const active = tpl.id === selectedTemplateId;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTemplateId(tpl.id)}
                    className={[
                      'glass-subtle p-3.5 text-left transition-all cursor-pointer',
                      active
                        ? 'border-pink-400/70 bg-white/[0.14] shadow-[0_0_20px_rgba(236,72,153,0.3)]'
                        : 'hover:bg-white/[0.09]',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-glass">{tpl.name}</span>
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-white/40"
                        style={{ backgroundColor: tpl.color }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-glass-muted">
                      {tpl.font} • {tpl.position} • {tpl.animation}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <GlassButton
              variant="primary"
              disabled={!videoId || isBusy}
              onClick={handleApplyStyle}
            >
              <Wand2 className="h-4 w-4" />
              Apply Style & Render
            </GlassButton>

            {renderedUrl && videoId && (
              <a href={`${API_BASE}/api/download/${videoId}`} download>
                <GlassButton variant="default">
                  <Download className="h-4 w-4" />
                  Download Final Video
                </GlassButton>
              </a>
            )}
          </div>

          {/* Styled Video Preview */}
          {renderedUrl && (
            <div className="mt-6 glass-subtle p-4">
              <p className="text-xs font-medium text-glass-muted mb-2">Final Styled Preview</p>
              <video
                src={renderedUrl}
                controls
                className="w-full max-h-[420px] rounded-2xl bg-black/50"
              />
            </div>
          )}
        </section>

        {/* Pricing Section with Glass Toggles */}
        <section>
          <div className="text-center mb-10">
            <h2 className="font-['Plus_Jakarta_Sans'] text-3xl sm:text-4xl font-bold text-glass">
              Transparent Pricing
            </h2>
            <p className="mt-2 text-sm sm:text-base text-glass-muted">
              Switch currency, billing cycle, or developer API plans with spring-loaded glass toggles.
            </p>

            <div className="glass-subtle mt-6 inline-flex flex-wrap items-center justify-center gap-6 px-6 py-3.5 rounded-3xl">
              <GlassToggle
                checked={isUSD}
                onChange={setIsUSD}
                leftLabel="INR (₹)"
                rightLabel="USD ($)"
                label="Currency toggle"
              />
              <div className="hidden sm:block h-5 w-px bg-white/15" />
              <GlassToggle
                checked={isYearly}
                onChange={setIsYearly}
                leftLabel="Monthly"
                rightLabel="Yearly (-20%)"
                label="Billing cycle toggle"
              />
              <div className="hidden sm:block h-5 w-px bg-white/15" />
              <GlassToggle
                checked={isDevPlan}
                onChange={setIsDevPlan}
                leftLabel="Creator"
                rightLabel="Dev API"
                label="Developer plan switcher"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={[
                  'glass p-6 sm:p-7 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1',
                  plan.highlight ? 'ring-1 ring-pink-400/50 shadow-[0_12px_40px_rgba(236,72,153,0.22)]' : '',
                ].join(' ')}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold text-glass">{plan.name}</h3>
                    {plan.highlight && (
                      <span className="glass-subtle glass-pill px-2.5 py-0.5 text-[11px] font-semibold text-pink-200">
                        Popular
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-glass-muted">{plan.desc}</p>

                  <div className="mt-5 flex items-baseline gap-1">
                    <span className="font-['Plus_Jakarta_Sans'] text-4xl font-bold text-glass tabular-nums">
                      {plan.price}
                    </span>
                    <span className="text-sm text-glass-muted">/mo</span>
                  </div>

                  <ul className="mt-6 space-y-2.5">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2.5 text-sm text-white/85">
                        <Check className="h-4 w-4 shrink-0 text-pink-300" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8">
                  <GlassButton
                    variant={plan.highlight ? 'primary' : 'default'}
                    className="w-full"
                    onClick={() => setModalOpen(true)}
                  >
                    {isDevPlan && <Code2 className="h-4 w-4" />}
                    Choose {plan.name}
                  </GlassButton>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Strong Glass Modal */}
      <GlassModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="OneChaption Liquid Glass"
      >
        <p className="text-sm leading-relaxed">
          Your frontend is connected to the OneChaption backend at{' '}
          <code className="text-pink-300">{API_BASE}</code>. Drop a video in the Caption Studio
          to transcribe audio with Gemini, apply a template, and download your compressed MP4!
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <GlassButton variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
            Close
          </GlassButton>
        </div>
      </GlassModal>
    </div>
  );
}

export default App;
