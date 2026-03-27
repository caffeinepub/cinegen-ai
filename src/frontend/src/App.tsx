import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Toaster } from "@/components/ui/sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Check,
  Clock,
  Crown,
  Download,
  Film,
  Loader2,
  LogIn,
  LogOut,
  Mic,
  MicOff,
  Play,
  RefreshCw,
  Share2,
  Sparkles,
  Star,
  Video,
  X,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useInternetIdentity } from "./hooks/useInternetIdentity";
import { useCreateGeneration, useGetAllGenerations } from "./hooks/useQueries";

// ---- Constants ----
const SAMPLE_VIDEOS = [
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
];

// ---- Translations ----
const LANG = {
  en: {
    generate: "Generate Video",
    prompt_placeholder:
      "Describe your video in detail — scene, mood, style, camera movement...",
    history: "History",
    templates: "Templates",
    pricing: "Pricing",
    credits: "Credits",
    create: "Create",
    generating: "Generating...",
    ready: "Ready to view",
    retry: "Retry",
    download: "Download",
    share: "Share",
    voice_hint: "Speak your prompt",
    notif_title: "CineGen AI",
    notif_body: "Your video is ready!",
    login: "Sign In",
    logout: "Sign Out",
  },
  hi: {
    generate: "वीडियो बनाएं",
    prompt_placeholder: "अपना वीडियो बताएं — दृश्य, मूड, स्टाइल...",
    history: "इतिहास",
    templates: "टेम्पलेट",
    pricing: "मूल्य",
    credits: "क्रेडिट",
    create: "बनाएं",
    generating: "बना रहे हैं...",
    ready: "देखने के लिए तैयार",
    retry: "दोबारा कोशिश",
    download: "डाउनलोड",
    share: "शेयर",
    voice_hint: "बोलकर बताएं",
    notif_title: "CineGen AI",
    notif_body: "आपका वीडियो तैयार है!",
    login: "साइन इन",
    logout: "साइन आउट",
  },
};

// ---- Credits helpers ----
function getCredits(): number {
  const key = `cinegen_credits_${new Date().toDateString()}`;
  const v = localStorage.getItem(key);
  if (!v) {
    localStorage.setItem(key, "10");
    return 10;
  }
  return Number.parseInt(v);
}
function spendCredit(): boolean {
  const key = `cinegen_credits_${new Date().toDateString()}`;
  const c = getCredits();
  if (c <= 0) return false;
  localStorage.setItem(key, String(c - 1));
  return true;
}

// ---- Types ----
type GenStatus = "generating" | "active" | "complete" | "failed";
interface LocalGeneration {
  id: string;
  prompt: string;
  title: string;
  status: GenStatus;
  progress: number;
  videoUrl?: string;
  videoIndex: number;
  createdAt: number;
  aspectRatio: string;
  duration: string;
  quality: string;
  style: string;
}

// ---- Templates ----
const TEMPLATES = [
  {
    name: "Jungle Adventure",
    prompt:
      "Dense jungle with ancient ruins, rays of golden sunlight, exotic birds flying, slow cinematic push-in",
    icon: "🌿",
    color: "#22c55e",
  },
  {
    name: "Horror Night",
    prompt:
      "Abandoned haunted mansion at midnight, flickering lights, fog rolling in, eerie silence",
    icon: "👻",
    color: "#ef4444",
  },
  {
    name: "Action Hero",
    prompt:
      "Superhero flying over a futuristic city at sunset, explosions in background, cinematic wide shot",
    icon: "⚡",
    color: "#eab308",
  },
  {
    name: "Sci-Fi Space",
    prompt:
      "Spaceship traveling through a colorful nebula, distant planets glowing, lens flares, epic orchestral",
    icon: "🚀",
    color: "#3b82f6",
  },
  {
    name: "Anime World",
    prompt:
      "Anime girl walking through cherry blossom park, petals falling, soft lighting, watercolor style",
    icon: "🌸",
    color: "#ec4899",
  },
  {
    name: "Fantasy Kingdom",
    prompt:
      "Epic fantasy castle on floating island, dragons circling, magical aurora sky, sweeping drone shot",
    icon: "🏰",
    color: "#a855f7",
  },
];

// ---- Initial seed generations (with fixed random videoIndex) ----
const INITIAL_GENERATIONS: LocalGeneration[] = [
  {
    id: "g1",
    prompt:
      "Futuristic city with flying cars at dusk, neon lights reflecting on wet streets",
    title: "Flying City",
    status: "complete",
    progress: 100,
    videoIndex: 0,
    videoUrl: SAMPLE_VIDEOS[0],
    createdAt: Date.now() - 3600000,
    aspectRatio: "16:9",
    duration: "10s",
    quality: "HD",
    style: "Cinematic",
  },
  {
    id: "g2",
    prompt:
      "Dragon flying over medieval castle surrounded by thunderstorms and lightning bolts",
    title: "Dragon Castle",
    status: "complete",
    progress: 100,
    videoIndex: 1,
    videoUrl: SAMPLE_VIDEOS[1],
    createdAt: Date.now() - 7200000,
    aspectRatio: "16:9",
    duration: "15s",
    quality: "4K",
    style: "Cinematic",
  },
  {
    id: "g3",
    prompt:
      "Northern lights dancing over snowy mountains with a lone cabin glowing below",
    title: "Aurora Mountains",
    status: "complete",
    progress: 100,
    videoIndex: 2,
    videoUrl: SAMPLE_VIDEOS[2],
    createdAt: Date.now() - 86400000,
    aspectRatio: "16:9",
    duration: "10s",
    quality: "HD",
    style: "Realistic",
  },
];

// ---- Time-ago helper ----
function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

// ---- SplashScreen ----
function SplashScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2500);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center"
      style={{ background: "oklch(0.06 0.025 253)" }}
    >
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: "backOut" }}
        className="flex flex-col items-center gap-5"
      >
        <div className="relative">
          <motion.div
            animate={{
              boxShadow: [
                "0 0 40px oklch(0.62 0.19 253 / 40%)",
                "0 0 80px oklch(0.62 0.19 253 / 70%)",
                "0 0 40px oklch(0.62 0.19 253 / 40%)",
              ],
            }}
            transition={{ repeat: Number.POSITIVE_INFINITY, duration: 2 }}
            className="w-24 h-24 rounded-3xl flex items-center justify-center"
            style={{
              background: "oklch(0.62 0.19 253 / 15%)",
              border: "1px solid oklch(0.62 0.19 253 / 40%)",
            }}
          >
            <img
              src="/assets/generated/cinegen-logo-transparent.dim_200x200.png"
              alt="CineGen AI"
              className="w-14 h-14 object-contain"
            />
          </motion.div>
        </div>
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-gradient">CineGen AI</h1>
          <p className="text-muted-foreground text-sm mt-1">
            AI Video Generator
          </p>
        </div>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: 180 }}
          transition={{ duration: 2.2, ease: "easeInOut" }}
          className="h-0.5 rounded-full"
          style={{ background: "oklch(0.62 0.19 253)" }}
        />
      </motion.div>
    </motion.div>
  );
}

// ---- VideoModal ----
function VideoModal({
  open,
  onClose,
  videoUrl,
  title,
  lang,
}: {
  open: boolean;
  onClose: () => void;
  videoUrl: string;
  title?: string;
  lang: "en" | "hi";
}) {
  const T = LANG[lang];
  const copyLink = () => {
    navigator.clipboard.writeText(videoUrl);
    toast.success("Link copied!");
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        data-ocid="video.modal"
        className="max-w-3xl w-full p-0 overflow-hidden border-border"
        style={{ background: "oklch(0.08 0.022 253)" }}
      >
        <DialogHeader className="px-5 pt-5 pb-3">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-foreground text-base font-semibold">
              {title || "Video Preview"}
            </DialogTitle>
            <button
              type="button"
              data-ocid="video.close_button"
              onClick={onClose}
              className="w-7 h-7 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </DialogHeader>
        <div className="px-5 pb-5 space-y-4">
          {/* Video player */}
          <div className="relative rounded-xl overflow-hidden bg-black">
            <video
              key={videoUrl}
              src={videoUrl}
              controls
              autoPlay
              className="w-full rounded-xl"
              style={{ maxHeight: "60vh" }}
            >
              <track kind="captions" />
            </video>
            {/* Watermark */}
            <div
              className="absolute bottom-10 right-3 flex items-center gap-1.5 px-2 py-1 rounded-lg pointer-events-none"
              style={{ background: "oklch(0.06 0.022 253 / 70%)" }}
            >
              <span className="text-[10px] text-white/70 font-medium">
                CineGen AI
              </span>
            </div>
          </div>
          {/* Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            <a
              href={videoUrl}
              download="cinegen-video.mp4"
              target="_blank"
              rel="noreferrer"
              data-ocid="video.download_button"
            >
              <Button
                size="sm"
                className="rounded-full gap-1.5 text-white"
                style={{ background: "oklch(0.62 0.19 253)" }}
              >
                <Download className="w-3.5 h-3.5" /> {T.download}
              </Button>
            </a>
            <span className="text-xs text-muted-foreground font-medium ml-1">
              {T.share}:
            </span>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Check out this AI video I made on CineGen AI! ${videoUrl}`)}`}
              target="_blank"
              rel="noreferrer"
              data-ocid="video.share.button"
            >
              <Button
                size="sm"
                variant="outline"
                className="rounded-full text-xs border-border gap-1.5"
              >
                💬 WhatsApp
              </Button>
            </a>
            <Button
              size="sm"
              variant="outline"
              className="rounded-full text-xs border-border gap-1.5"
              onClick={copyLink}
              data-ocid="video.share.button"
            >
              <Share2 className="w-3 h-3" /> Copy Link
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ---- ControlPill ----
function ControlPill({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-widest">
        {label}
      </span>
      <div className="flex flex-wrap gap-1">
        {options.map((opt) => (
          <button
            type="button"
            key={opt}
            onClick={() => onChange(opt)}
            className="px-2.5 py-1 rounded-full text-xs font-medium transition-all"
            style={{
              background:
                value === opt ? "oklch(0.62 0.19 253)" : "oklch(0.15 0.03 253)",
              color: value === opt ? "white" : "oklch(0.65 0.02 230)",
              border: `1px solid ${
                value === opt ? "oklch(0.62 0.19 253)" : "oklch(0.22 0.038 253)"
              }`,
            }}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---- LoginOverlay ----
function LoginOverlay({
  onLogin,
  lang,
}: { onLogin: () => void; lang: "en" | "hi" }) {
  const T = LANG[lang];
  return (
    <div
      data-ocid="auth.modal"
      className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl"
      style={{
        background: "oklch(0.06 0.022 253 / 80%)",
        backdropFilter: "blur(12px)",
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col items-center gap-5 px-8 py-10 rounded-2xl text-center max-w-sm mx-auto"
        style={{
          background: "oklch(0.10 0.022 253)",
          border: "1px solid oklch(0.62 0.19 253 / 30%)",
          boxShadow: "0 0 60px oklch(0.62 0.19 253 / 15%)",
        }}
      >
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center"
          style={{
            background: "oklch(0.62 0.19 253 / 15%)",
            border: "1px solid oklch(0.62 0.19 253 / 30%)",
          }}
        >
          <Sparkles
            className="w-7 h-7"
            style={{ color: "oklch(0.72 0.16 215)" }}
          />
        </div>
        <div>
          <h3 className="font-extrabold text-xl text-foreground mb-1">
            Sign in to CineGen AI
          </h3>
          <p className="text-muted-foreground text-sm">
            Sign in to start generating stunning AI videos from your prompts.
          </p>
        </div>
        <Button
          data-ocid="auth.submit_button"
          onClick={onLogin}
          className="w-full rounded-full font-semibold text-white gap-2"
          style={{ background: "oklch(0.62 0.19 253)" }}
        >
          <LogIn className="w-4 h-4" /> {T.login}
        </Button>
        <p className="text-[11px] text-muted-foreground">
          Powered by Internet Identity — secure &amp; passwordless
        </p>
      </motion.div>
    </div>
  );
}

// ---- Main App ----
export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const handleSplashDone = useCallback(() => setShowSplash(false), []);
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [credits, setCredits] = useState<number>(getCredits);
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generations, setGenerations] =
    useState<LocalGeneration[]>(INITIAL_GENERATIONS);
  const [scrolled, setScrolled] = useState(false);
  const [modalVideo, setModalVideo] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const [isListening, setIsListening] = useState(false);

  // Video controls
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [duration, setDuration] = useState("10s");
  const [quality, setQuality] = useState("HD");
  const [style, setStyle] = useState("Cinematic");

  const promptRef = useRef<HTMLTextAreaElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);

  const T = LANG[lang];

  // Auth
  const { identity, login, clear, isLoggingIn, isInitializing } =
    useInternetIdentity();
  const isAuthenticated = !!identity && !identity.getPrincipal().isAnonymous();
  const principalStr = identity?.getPrincipal().toString() ?? "";
  const avatarInitials = isAuthenticated
    ? principalStr.slice(0, 2).toUpperCase()
    : "?";
  const shortPrincipal = isAuthenticated
    ? `${principalStr.slice(0, 5)}...`
    : "";

  useGetAllGenerations();
  const createGeneration = useCreateGeneration();

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handler);
    return () => window.removeEventListener("scroll", handler);
  }, []);

  // Progress timer — no random failures in demo
  useEffect(() => {
    const timer = setInterval(() => {
      setGenerations((prev) =>
        prev.map((g) => {
          if (g.status === "active" || g.status === "generating") {
            const next = Math.min(g.progress + Math.random() * 6 + 2, 100);
            const nowComplete = next >= 100;
            if (nowComplete) {
              const videoUrl = SAMPLE_VIDEOS[g.videoIndex];
              if (Notification.permission === "granted") {
                new Notification(T.notif_title, { body: T.notif_body });
              } else if (Notification.permission !== "denied") {
                Notification.requestPermission().then((p) => {
                  if (p === "granted")
                    new Notification(T.notif_title, { body: T.notif_body });
                });
              }
              toast.success(`"${g.title}" is ready! 🎬`);
              return { ...g, progress: 100, status: "complete", videoUrl };
            }
            return {
              ...g,
              progress: next,
              status: g.status === "generating" ? "active" : g.status,
            };
          }
          return g;
        }),
      );
    }, 800);
    return () => clearInterval(timer);
  }, [T.notif_title, T.notif_body]);

  const openVideo = (url: string, title: string) =>
    setModalVideo({ url, title });
  const closeVideo = () => setModalVideo(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Please enter a prompt");
      return;
    }
    if (!isAuthenticated) {
      toast.error("Please sign in to generate videos");
      return;
    }
    const ok = spendCredit();
    if (!ok) {
      toast.error("No credits left! Upgrade to Pro.");
      return;
    }
    setCredits(getCredits());
    setIsGenerating(true);
    const title = prompt
      .trim()
      .split(" ")
      .slice(0, 3)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

    // Assign random video index at creation — ensures uniqueness
    const videoIndex = Math.floor(Math.random() * SAMPLE_VIDEOS.length);

    const newGen: LocalGeneration = {
      id: `g${Date.now()}`,
      prompt: prompt.trim(),
      title,
      status: "generating",
      progress: 0,
      videoIndex,
      createdAt: Date.now(),
      aspectRatio,
      duration,
      quality,
      style,
    };
    setGenerations((prev) => [newGen, ...prev]);
    setPrompt("");
    try {
      await createGeneration.mutateAsync({ prompt: newGen.prompt, title });
    } catch {
      // swallow - UI demo
    }
    toast.success("Video generation started! 🚀");
    setIsGenerating(false);
  };

  const handleRetry = (id: string) => {
    const newVideoIndex = Math.floor(Math.random() * SAMPLE_VIDEOS.length);
    setGenerations((prev) =>
      prev.map((g) =>
        g.id === id
          ? {
              ...g,
              status: "generating",
              progress: 0,
              videoIndex: newVideoIndex,
            }
          : g,
      ),
    );
    toast.success("Retrying video generation...");
  };

  const handleReEdit = (gen: LocalGeneration) => {
    setPrompt(gen.prompt);
    heroRef.current?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => promptRef.current?.focus(), 600);
  };

  const handleVoiceInput = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("Voice input not supported in this browser");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = lang === "hi" ? "hi-IN" : "en-US";
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => {
      setIsListening(false);
      toast.error("Voice recognition failed");
    };
    recognition.onresult = (e: any) => {
      setPrompt(e.results[0][0].transcript);
    };
    recognition.start();
  };

  const completedGenerations = generations.filter(
    (g) => g.status === "complete",
  );

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <Toaster />

      {/* Splash */}
      <AnimatePresence>
        {showSplash && <SplashScreen onDone={handleSplashDone} />}
      </AnimatePresence>

      {/* Video Modal */}
      {modalVideo && (
        <VideoModal
          open={!!modalVideo}
          onClose={closeVideo}
          videoUrl={modalVideo.url}
          title={modalVideo.title}
          lang={lang}
        />
      )}

      {/* Navbar */}
      <header
        data-ocid="nav.panel"
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 nav-blur ${
          scrolled ? "border-b border-border" : ""
        }`}
        style={{ background: "oklch(0.085 0.022 253 / 90%)" }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <img
              src="/assets/generated/cinegen-logo-transparent.dim_200x200.png"
              alt="CineGen AI"
              className="w-8 h-8 rounded-xl object-cover"
            />
            <span className="font-extrabold text-lg text-gradient hidden sm:block">
              CineGen AI
            </span>
          </div>

          {/* Right side controls */}
          <div className="flex items-center gap-2 ml-auto">
            {/* Credits badge — always visible */}
            <div
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold"
              style={{
                background:
                  credits > 3
                    ? "oklch(0.62 0.19 253 / 15%)"
                    : "oklch(0.577 0.245 27 / 20%)",
                color:
                  credits > 3 ? "oklch(0.72 0.16 215)" : "oklch(0.75 0.18 27)",
                border: `1px solid ${
                  credits > 3
                    ? "oklch(0.62 0.19 253 / 30%)"
                    : "oklch(0.577 0.245 27 / 40%)"
                }`,
              }}
            >
              <Zap className="w-3 h-3" />
              <span className="hidden xs:inline">{credits}</span>
              <span className="hidden sm:inline">{T.credits}</span>
            </div>

            {/* Lang toggle */}
            <button
              type="button"
              data-ocid="nav.toggle"
              onClick={() => setLang((l) => (l === "en" ? "hi" : "en"))}
              className="px-2.5 py-1.5 rounded-full text-xs font-bold transition-colors border"
              style={{
                background: "oklch(0.15 0.03 253)",
                border: "1px solid oklch(0.22 0.038 253)",
                color: "oklch(0.72 0.16 215)",
              }}
            >
              {lang === "en" ? "हिं" : "EN"}
            </button>

            {/* Auth button — always visible */}
            {isInitializing ? (
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ background: "oklch(0.15 0.03 253)" }}
              >
                <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
              </div>
            ) : isAuthenticated ? (
              <div className="flex items-center gap-2">
                <div
                  className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono"
                  style={{
                    background: "oklch(0.62 0.19 253 / 10%)",
                    color: "oklch(0.72 0.16 215)",
                    border: "1px solid oklch(0.62 0.19 253 / 25%)",
                  }}
                >
                  {shortPrincipal}
                </div>
                <button
                  type="button"
                  data-ocid="auth.secondary_button"
                  onClick={clear}
                  title={T.logout}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold transition-colors border"
                  style={{
                    background: "oklch(0.15 0.03 253)",
                    border: "1px solid oklch(0.22 0.038 253)",
                    color: "oklch(0.72 0.16 215)",
                  }}
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{T.logout}</span>
                </button>
                <Avatar className="w-8 h-8 cursor-pointer shrink-0">
                  <AvatarFallback
                    style={{
                      background: "oklch(0.62 0.19 253 / 20%)",
                      color: "oklch(0.72 0.16 215)",
                    }}
                    className="text-xs font-bold"
                  >
                    {avatarInitials}
                  </AvatarFallback>
                </Avatar>
              </div>
            ) : (
              <Button
                data-ocid="auth.submit_button"
                onClick={login}
                disabled={isLoggingIn}
                size="sm"
                className="rounded-full gap-1.5 font-semibold text-white"
                style={{ background: "oklch(0.62 0.19 253)" }}
              >
                {isLoggingIn ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LogIn className="w-3.5 h-3.5" />
                )}
                <span>{T.login}</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main content with tabs */}
      <main className="pt-20">
        <Tabs defaultValue="create" className="w-full">
          {/* Tab Nav */}
          <div
            className="sticky top-16 z-40 nav-blur border-b border-border"
            style={{ background: "oklch(0.085 0.022 253 / 90%)" }}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6">
              <TabsList className="h-12 bg-transparent gap-1 border-0 rounded-none w-full justify-start overflow-x-auto">
                {(["create", "templates", "history", "pricing"] as const).map(
                  (tab) => {
                    const labels: Record<string, string> = {
                      create: T.create,
                      templates: T.templates,
                      history: T.history,
                      pricing: T.pricing,
                    };
                    const icons: Record<string, React.ReactNode> = {
                      create: <Sparkles className="w-3.5 h-3.5" />,
                      templates: <Film className="w-3.5 h-3.5" />,
                      history: <Clock className="w-3.5 h-3.5" />,
                      pricing: <Crown className="w-3.5 h-3.5" />,
                    };
                    return (
                      <TabsTrigger
                        key={tab}
                        value={tab}
                        data-ocid={`nav.${tab}.tab`}
                        className="rounded-full px-4 text-xs font-medium data-[state=active]:bg-primary/20 data-[state=active]:text-primary flex items-center gap-1.5 whitespace-nowrap"
                      >
                        {icons[tab]}
                        {labels[tab]}
                      </TabsTrigger>
                    );
                  },
                )}
              </TabsList>
            </div>
          </div>

          {/* === CREATE TAB === */}
          <TabsContent value="create" className="mt-0 outline-none">
            <section
              ref={heroRef}
              className="py-10 px-4 sm:px-6 max-w-7xl mx-auto"
            >
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
                {/* Left: prompt panel */}
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6 }}
                  className="lg:col-span-3"
                >
                  <Badge
                    className="mb-4 rounded-full px-3 py-1 text-xs font-medium"
                    style={{
                      background: "oklch(0.62 0.19 253 / 15%)",
                      color: "oklch(0.72 0.16 215)",
                      border: "1px solid oklch(0.62 0.19 253 / 30%)",
                    }}
                  >
                    <Zap className="w-3 h-3 mr-1" /> Powered by Advanced AI
                  </Badge>
                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight mb-4">
                    <span className="text-foreground">Create Stunning</span>
                    <br />
                    <span className="text-gradient">AI Videos Instantly</span>
                  </h1>
                  <p className="text-muted-foreground text-sm sm:text-base mb-6 leading-relaxed max-w-xl">
                    Transform your ideas into cinematic videos with a single
                    prompt.
                  </p>

                  {/* Prompt panel — relative so login overlay can cover it */}
                  <div className="relative">
                    <div
                      className="card-surface rounded-2xl p-5"
                      data-ocid="hero.panel"
                      style={{
                        boxShadow: isAuthenticated
                          ? "0 0 0 1px oklch(0.62 0.19 253 / 20%), 0 8px 40px oklch(0.62 0.19 253 / 8%)"
                          : undefined,
                      }}
                    >
                      <div className="relative">
                        <Textarea
                          ref={promptRef}
                          data-ocid="todo.input"
                          value={prompt}
                          onChange={(e) => setPrompt(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && (e.ctrlKey || e.metaKey))
                              handleGenerate();
                          }}
                          placeholder={T.prompt_placeholder}
                          className="resize-none border-0 bg-transparent text-foreground placeholder:text-muted-foreground focus-visible:ring-0 text-sm leading-relaxed min-h-[100px] pr-12"
                          style={{
                            outline: "none",
                          }}
                          maxLength={500}
                        />
                        {/* Mic button */}
                        <button
                          type="button"
                          data-ocid="hero.toggle"
                          onClick={handleVoiceInput}
                          title={T.voice_hint}
                          className="absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center transition-all"
                          style={{
                            background: isListening
                              ? "oklch(0.577 0.245 27 / 30%)"
                              : "oklch(0.18 0.035 253)",
                            border: `1px solid ${
                              isListening
                                ? "oklch(0.577 0.245 27 / 50%)"
                                : "oklch(0.22 0.038 253)"
                            }`,
                          }}
                        >
                          {isListening ? (
                            <motion.div
                              animate={{ scale: [1, 1.2, 1] }}
                              transition={{
                                repeat: Number.POSITIVE_INFINITY,
                                duration: 0.8,
                              }}
                            >
                              <MicOff className="w-3.5 h-3.5 text-red-400" />
                            </motion.div>
                          ) : (
                            <Mic className="w-3.5 h-3.5 text-muted-foreground" />
                          )}
                        </button>
                      </div>

                      {/* Controls grid — 2 cols on mobile, 4 on sm+ */}
                      <div className="mt-4 pt-4 border-t border-border grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <ControlPill
                          label="Aspect"
                          options={["9:16", "16:9", "1:1"]}
                          value={aspectRatio}
                          onChange={setAspectRatio}
                        />
                        <ControlPill
                          label="Duration"
                          options={["5s", "10s", "15s"]}
                          value={duration}
                          onChange={setDuration}
                        />
                        <ControlPill
                          label="Quality"
                          options={["SD", "HD", "4K"]}
                          value={quality}
                          onChange={setQuality}
                        />
                        <ControlPill
                          label="Style"
                          options={[
                            "Cinematic",
                            "Realistic",
                            "Anime",
                            "Horror",
                          ]}
                          value={style}
                          onChange={setStyle}
                        />
                      </div>

                      <div className="flex items-center justify-between mt-4 pt-3 border-t border-border">
                        <span className="text-xs text-muted-foreground">
                          {prompt.length}/500
                        </span>
                        <Button
                          data-ocid="todo.add_button"
                          onClick={handleGenerate}
                          disabled={
                            isGenerating ||
                            !prompt.trim() ||
                            credits <= 0 ||
                            !isAuthenticated
                          }
                          className="rounded-full px-6 font-semibold text-white"
                          style={{ background: "oklch(0.62 0.19 253)" }}
                        >
                          {isGenerating ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />{" "}
                              {T.generating}
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-4 h-4 mr-2" /> {T.generate}
                            </>
                          )}
                        </Button>
                      </div>

                      {credits <= 0 && (
                        <div
                          data-ocid="hero.error_state"
                          className="mt-3 p-3 rounded-xl text-xs text-center"
                          style={{
                            background: "oklch(0.577 0.245 27 / 15%)",
                            color: "oklch(0.75 0.18 27)",
                          }}
                        >
                          No credits left today. <strong>Upgrade to Pro</strong>{" "}
                          for more.
                        </div>
                      )}
                    </div>

                    {/* Login overlay — shown when not authenticated */}
                    {!isAuthenticated && !isInitializing && (
                      <LoginOverlay onLogin={login} lang={lang} />
                    )}
                  </div>
                </motion.div>

                {/* Right: Recent generations sidebar */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                  className="lg:col-span-2"
                >
                  <div className="card-surface rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-foreground">
                        Recent Generations
                      </h3>
                      <Badge
                        className="text-xs"
                        style={{
                          background: "oklch(0.62 0.19 253 / 15%)",
                          color: "oklch(0.72 0.16 215)",
                        }}
                      >
                        {generations.length}
                      </Badge>
                    </div>
                    <div className="space-y-3" data-ocid="generations.list">
                      <AnimatePresence mode="popLayout">
                        {generations.slice(0, 5).map((gen, i) => (
                          <motion.div
                            key={gen.id}
                            data-ocid={`generations.item.${i + 1}`}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            transition={{ duration: 0.3 }}
                            className="rounded-xl border border-border overflow-hidden"
                            style={{ background: "oklch(0.10 0.022 253)" }}
                          >
                            {/* Inline video preview for completed */}
                            {gen.status === "complete" && gen.videoUrl && (
                              <button
                                type="button"
                                className="relative w-full cursor-pointer group block p-0 border-0 bg-transparent"
                                style={{ aspectRatio: "16/7" }}
                                onClick={() =>
                                  openVideo(gen.videoUrl!, gen.title)
                                }
                              >
                                <video
                                  src={gen.videoUrl}
                                  muted
                                  preload="metadata"
                                  className="w-full h-full object-cover"
                                  style={{ pointerEvents: "none" }}
                                >
                                  <track kind="captions" />
                                </video>
                                {/* Play overlay */}
                                <div
                                  className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                  style={{
                                    background: "oklch(0.06 0.022 253 / 50%)",
                                  }}
                                >
                                  <div
                                    className="w-10 h-10 rounded-full flex items-center justify-center"
                                    style={{
                                      background: "oklch(0.62 0.19 253)",
                                    }}
                                  >
                                    <Play className="w-4 h-4 text-white fill-white ml-0.5" />
                                  </div>
                                </div>
                              </button>
                            )}

                            <div className="p-3">
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-semibold text-foreground truncate">
                                    {gen.title}
                                  </p>
                                  <p className="text-[10px] text-muted-foreground truncate mt-0.5">
                                    {gen.prompt}
                                  </p>
                                </div>
                                <div className="flex flex-col items-end gap-1 shrink-0">
                                  <Badge
                                    className="rounded-full text-[9px] px-1.5 py-0.5"
                                    style={{
                                      background:
                                        gen.status === "complete"
                                          ? "oklch(0.45 0.12 150 / 20%)"
                                          : gen.status === "failed"
                                            ? "oklch(0.577 0.245 27 / 20%)"
                                            : "oklch(0.62 0.19 253 / 20%)",
                                      color:
                                        gen.status === "complete"
                                          ? "oklch(0.72 0.12 150)"
                                          : gen.status === "failed"
                                            ? "oklch(0.75 0.18 27)"
                                            : "oklch(0.72 0.16 215)",
                                    }}
                                  >
                                    {gen.status === "complete"
                                      ? "Done"
                                      : gen.status === "failed"
                                        ? "Failed"
                                        : "Active"}
                                  </Badge>
                                  {/* Duration badge */}
                                  <span
                                    className="text-[9px] px-1.5 py-0.5 rounded-full font-medium"
                                    style={{
                                      background: "oklch(0.15 0.03 253)",
                                      color: "oklch(0.65 0.02 230)",
                                      border: "1px solid oklch(0.22 0.038 253)",
                                    }}
                                  >
                                    {gen.duration}
                                  </span>
                                </div>
                              </div>

                              {(gen.status === "active" ||
                                gen.status === "generating") && (
                                <div className="mt-1">
                                  <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
                                    <span>Generating...</span>
                                    <span>{Math.round(gen.progress)}%</span>
                                  </div>
                                  <Progress
                                    value={gen.progress}
                                    className="h-1.5 rounded-full"
                                    style={{
                                      background: "oklch(0.18 0.035 253)",
                                    }}
                                  />
                                </div>
                              )}

                              {gen.status === "failed" && (
                                <div
                                  className="mt-2 p-2 rounded-lg flex items-center justify-between"
                                  style={{
                                    background: "oklch(0.577 0.245 27 / 10%)",
                                    border:
                                      "1px solid oklch(0.577 0.245 27 / 25%)",
                                  }}
                                >
                                  <span
                                    className="text-[10px]"
                                    style={{ color: "oklch(0.75 0.18 27)" }}
                                  >
                                    Generation failed
                                  </span>
                                  <button
                                    type="button"
                                    data-ocid={`generations.item.${i + 1}.button`}
                                    onClick={() => handleRetry(gen.id)}
                                    className="flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full"
                                    style={{
                                      background: "oklch(0.577 0.245 27 / 20%)",
                                      color: "oklch(0.75 0.18 27)",
                                    }}
                                  >
                                    <RefreshCw className="w-2.5 h-2.5" />{" "}
                                    {T.retry}
                                  </button>
                                </div>
                              )}

                              {gen.status === "complete" && gen.videoUrl && (
                                <button
                                  type="button"
                                  data-ocid={`generations.item.${i + 1}.primary_button`}
                                  onClick={() =>
                                    openVideo(gen.videoUrl!, gen.title)
                                  }
                                  className="flex items-center gap-1 text-[10px] font-medium mt-2 px-2.5 py-1 rounded-full w-full justify-center transition-all hover:scale-[1.02]"
                                  style={{
                                    background: "oklch(0.62 0.19 253 / 15%)",
                                    color: "oklch(0.72 0.16 215)",
                                    border:
                                      "1px solid oklch(0.62 0.19 253 / 35%)",
                                  }}
                                >
                                  <Play className="w-3 h-3 fill-current" />{" "}
                                  Watch Full Video
                                </button>
                              )}
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  </div>
                </motion.div>
              </div>
            </section>
          </TabsContent>

          {/* === TEMPLATES TAB === */}
          <TabsContent value="templates" className="mt-0 outline-none">
            <section className="py-10 px-4 sm:px-6 max-w-7xl mx-auto">
              <div className="mb-8">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
                  Video Templates
                </h2>
                <p className="text-muted-foreground mt-2">
                  One-click prompts to get started instantly
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {TEMPLATES.map((t, i) => (
                  <motion.div
                    key={t.name}
                    data-ocid={`templates.item.${i + 1}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: i * 0.07 }}
                    className="card-surface rounded-2xl p-6 card-hover group cursor-pointer"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0"
                        style={{
                          background: `${t.color}20`,
                          border: `1px solid ${t.color}40`,
                        }}
                      >
                        {t.icon}
                      </div>
                      <h3 className="font-bold text-foreground text-lg">
                        {t.name}
                      </h3>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-5 line-clamp-2">
                      {t.prompt}
                    </p>
                    <Button
                      data-ocid={`templates.item.${i + 1}.primary_button`}
                      size="sm"
                      className="w-full rounded-full text-white font-semibold"
                      style={{ background: "oklch(0.62 0.19 253)" }}
                      onClick={() => {
                        setPrompt(t.prompt);
                        heroRef.current?.scrollIntoView({ behavior: "smooth" });
                        setTimeout(() => promptRef.current?.focus(), 600);
                        toast.success(`Template "${t.name}" loaded!`);
                      }}
                    >
                      Use Template
                    </Button>
                  </motion.div>
                ))}
              </div>
            </section>
          </TabsContent>

          {/* === HISTORY TAB === */}
          <TabsContent value="history" className="mt-0 outline-none">
            <section className="py-10 px-4 sm:px-6 max-w-7xl mx-auto">
              <div className="mb-8">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
                  {T.history}
                </h2>
                <p className="text-muted-foreground mt-2">
                  {completedGenerations.length} completed videos
                </p>
              </div>
              {completedGenerations.length === 0 ? (
                <div
                  data-ocid="history.empty_state"
                  className="card-surface rounded-2xl p-16 text-center"
                >
                  <Video className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    No videos yet. Create your first video!
                  </p>
                </div>
              ) : (
                <div className="space-y-4" data-ocid="history.list">
                  {completedGenerations.map((gen, i) => (
                    <motion.div
                      key={gen.id}
                      data-ocid={`history.item.${i + 1}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: i * 0.05 }}
                      className="card-surface rounded-2xl overflow-hidden"
                    >
                      {/* Inline video preview */}
                      {gen.videoUrl && (
                        <button
                          type="button"
                          className="relative w-full cursor-pointer group block p-0 border-0 bg-transparent"
                          style={{ maxHeight: 200, overflow: "hidden" }}
                          onClick={() => openVideo(gen.videoUrl!, gen.title)}
                        >
                          <video
                            src={gen.videoUrl}
                            muted
                            preload="metadata"
                            className="w-full object-cover"
                            style={{ height: 160, pointerEvents: "none" }}
                          >
                            <track kind="captions" />
                          </video>
                          <div
                            className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            style={{
                              background: "oklch(0.06 0.022 253 / 50%)",
                            }}
                          >
                            <div
                              className="w-12 h-12 rounded-full flex items-center justify-center"
                              style={{ background: "oklch(0.62 0.19 253)" }}
                            >
                              <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                            </div>
                          </div>
                        </button>
                      )}
                      <div className="p-4 sm:p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <h4 className="font-bold text-foreground">
                                {gen.title}
                              </h4>
                              <Badge
                                className="text-[10px] rounded-full px-2"
                                style={{
                                  background: "oklch(0.45 0.12 150 / 20%)",
                                  color: "oklch(0.72 0.12 150)",
                                }}
                              >
                                <Check className="w-2.5 h-2.5 mr-0.5" /> Done
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                              {gen.prompt}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {[
                                gen.aspectRatio,
                                gen.duration,
                                gen.quality,
                                gen.style,
                              ].map((tag) => (
                                <span
                                  key={tag}
                                  className="text-[10px] px-2 py-0.5 rounded-full"
                                  style={{
                                    background: "oklch(0.15 0.03 253)",
                                    color: "oklch(0.65 0.02 230)",
                                    border: "1px solid oklch(0.22 0.038 253)",
                                  }}
                                >
                                  {tag}
                                </span>
                              ))}
                              <span className="text-[10px] text-muted-foreground">
                                {timeAgo(gen.createdAt)}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {gen.videoUrl && (
                              <>
                                <button
                                  type="button"
                                  data-ocid={`history.item.${i + 1}.primary_button`}
                                  onClick={() =>
                                    openVideo(gen.videoUrl!, gen.title)
                                  }
                                  className="w-9 h-9 rounded-full flex items-center justify-center transition-all hover:scale-110"
                                  style={{ background: "oklch(0.62 0.19 253)" }}
                                >
                                  <Play className="w-3.5 h-3.5 text-white fill-white" />
                                </button>
                                <a
                                  href={gen.videoUrl}
                                  download="cinegen-video.mp4"
                                  target="_blank"
                                  rel="noreferrer"
                                  data-ocid={`history.item.${i + 1}.secondary_button`}
                                >
                                  <button
                                    type="button"
                                    className="w-9 h-9 rounded-full flex items-center justify-center border border-border hover:border-primary/50 transition-all"
                                  >
                                    <Download className="w-3.5 h-3.5 text-muted-foreground" />
                                  </button>
                                </a>
                              </>
                            )}
                            <button
                              type="button"
                              data-ocid={`history.item.${i + 1}.edit_button`}
                              onClick={() => handleReEdit(gen)}
                              className="w-9 h-9 rounded-full flex items-center justify-center border border-border hover:border-primary/50 transition-all"
                            >
                              <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </section>
          </TabsContent>

          {/* === PRICING TAB === */}
          <TabsContent value="pricing" className="mt-0 outline-none">
            <section className="py-10 px-4 sm:px-6 max-w-5xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="text-3xl sm:text-4xl font-extrabold text-gradient mb-3">
                  Simple Pricing
                </h2>
                <p className="text-muted-foreground text-base sm:text-lg">
                  Start free, upgrade when you need more
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  {
                    name: "Free",
                    price: "$0",
                    period: "/mo",
                    highlight: false,
                    features: [
                      "10 credits/day",
                      "SD quality",
                      "Watermark included",
                      "Basic styles",
                      "Community support",
                    ],
                    cta: "Get Started",
                    icon: "✨",
                  },
                  {
                    name: "Pro",
                    price: "$9",
                    period: "/mo",
                    highlight: true,
                    features: [
                      "100 credits/day",
                      "HD quality",
                      "No watermark",
                      "All styles",
                      "Priority queue",
                      "Priority support",
                    ],
                    cta: "Upgrade to Pro",
                    icon: "⚡",
                  },
                  {
                    name: "Studio",
                    price: "$29",
                    period: "/mo",
                    highlight: false,
                    features: [
                      "Unlimited credits",
                      "4K quality",
                      "No watermark",
                      "All features",
                      "API access",
                      "Dedicated support",
                    ],
                    cta: "Go Studio",
                    icon: "🎬",
                  },
                ].map((plan, i) => (
                  <motion.div
                    key={plan.name}
                    data-ocid={`pricing.item.${i + 1}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: i * 0.1 }}
                    className="relative card-surface rounded-2xl p-7 card-hover"
                    style={
                      plan.highlight
                        ? {
                            border: "1px solid oklch(0.62 0.19 253 / 70%)",
                            boxShadow: "0 0 40px oklch(0.62 0.19 253 / 20%)",
                          }
                        : {}
                    }
                  >
                    {plan.highlight && (
                      <div
                        className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-xs font-bold text-white"
                        style={{ background: "oklch(0.62 0.19 253)" }}
                      >
                        Most Popular
                      </div>
                    )}
                    <div className="text-3xl mb-3">{plan.icon}</div>
                    <h3 className="font-extrabold text-xl text-foreground mb-1">
                      {plan.name}
                    </h3>
                    <div className="flex items-end gap-1 mb-5">
                      <span className="text-4xl font-extrabold text-gradient">
                        {plan.price}
                      </span>
                      <span className="text-muted-foreground text-sm mb-1">
                        {plan.period}
                      </span>
                    </div>
                    <ul className="space-y-2.5 mb-7">
                      {plan.features.map((f) => (
                        <li
                          key={f}
                          className="flex items-center gap-2 text-sm text-muted-foreground"
                        >
                          <Star
                            className="w-3.5 h-3.5 shrink-0"
                            style={{ color: "oklch(0.72 0.16 215)" }}
                          />
                          {f}
                        </li>
                      ))}
                    </ul>
                    <Button
                      data-ocid={`pricing.item.${i + 1}.primary_button`}
                      className="w-full rounded-full font-semibold text-white"
                      style={{
                        background: plan.highlight
                          ? "oklch(0.62 0.19 253)"
                          : "oklch(0.18 0.035 253)",
                      }}
                      onClick={() =>
                        toast.success(`${plan.name} plan selected! (Demo)`)
                      }
                    >
                      {plan.cta}
                    </Button>
                  </motion.div>
                ))}
              </div>
            </section>
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer
        className="border-t border-border mt-8"
        style={{ background: "oklch(0.08 0.022 253)" }}
      >
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <img
                src="/assets/generated/cinegen-logo-transparent.dim_200x200.png"
                alt="CineGen AI"
                className="w-7 h-7 rounded-lg object-cover"
              />
              <span className="font-bold text-gradient">CineGen AI</span>
            </div>
            <p className="text-xs text-muted-foreground">
              © {new Date().getFullYear()}. Built with ♥ using{" "}
              <a
                href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
                className="hover:text-foreground transition-colors"
                target="_blank"
                rel="noreferrer"
              >
                caffeine.ai
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
