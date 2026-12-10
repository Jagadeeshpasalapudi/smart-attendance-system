import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Camera, CheckCircle2, CircleDot, History, RefreshCw,
  RotateCcw, ScanFace, ShieldCheck, SwitchCamera, Users, Zap
} from "lucide-react";
import api from "../services/api";

export default function CameraPage() {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [facingMode, setFacingMode] = useState("environment");
  const [cameraReady, setCameraReady] = useState(false);
  const [starting, setStarting] = useState(true);
  const [loading, setLoading] = useState(false);
  const [count, setCount] = useState(null);
  const [capturedImage, setCapturedImage] = useState("");
  const [sessionName, setSessionName] = useState("Classroom Session");
  const [error, setError] = useState("");

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(async (mode) => {
    setStarting(true);
    setError("");
    setCameraReady(false);
    stopCamera();

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera needs HTTPS or localhost. Open the secure website and allow camera access.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (!videoRef.current) return;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setCameraReady(true);
    } catch (err) {
      console.error("Camera error:", err);
      setError(
        err.name === "NotAllowedError"
          ? "Camera permission was denied. Allow camera access in your browser settings."
          : err.name === "NotFoundError"
          ? "No camera was found on this device."
          : err.message || "Unable to start the camera."
      );
    } finally {
      setStarting(false);
    }
  }, [stopCamera]);

  useEffect(() => {
    startCamera(facingMode);
    return () => stopCamera();
    // Camera is initialized once; switching is handled by the button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function switchCamera() {
    const next = facingMode === "environment" ? "user" : "environment";
    setFacingMode(next);
    await startCamera(next);
  }

  async function captureAndDetect() {
    const video = videoRef.current;
    if (!video || !cameraReady || !sessionName.trim()) return;

    setLoading(true);
    setError("");

    try {
      if (!video.videoWidth || !video.videoHeight) {
        throw new Error("Camera is still preparing the image. Please try again.");
      }

      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not process the camera image.");

      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const preview = canvas.toDataURL("image/jpeg", 0.9);
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.9)
      );
      if (!blob) throw new Error("Could not capture the image.");

      setCapturedImage(preview);

      const formData = new FormData();
      formData.append("file", blob, "classroom.jpg");
      formData.append("session_name", sessionName.trim());

      const response = await api.post("/detection/count", formData);
      const detected = response.data?.detected_count;
      if (detected === undefined || detected === null) {
        throw new Error("The server did not return a people count.");
      }
      setCount(Number(detected));
      stopCamera();
    } catch (err) {
      console.error("Detection error:", err);
      setError(
        err.response?.data?.detail ||
        err.message ||
        "People detection failed. Please check the backend connection."
      );
    } finally {
      setLoading(false);
    }
  }

  async function retake() {
    setCount(null);
    setCapturedImage("");
    setError("");
    await startCamera(facingMode);
  }

  return (
    <div className="sas-camera relative isolate min-h-screen overflow-hidden bg-[#050812] text-white">
      <style>{`
        .sas-camera { --line: rgba(148,163,184,.15); }
        .sas-camera * { box-sizing: border-box; }
        .sas-orb { position:absolute; border-radius:9999px; filter:blur(70px); opacity:.24; pointer-events:none; animation: sas-drift 16s ease-in-out infinite alternate; }
        .sas-orb.one { width:340px;height:340px;top:5%;left:-130px;background:#2563eb; }
        .sas-orb.two { width:390px;height:390px;right:-150px;top:35%;background:#7c3aed;animation-delay:-5s; }
        .sas-orb.three { width:280px;height:280px;bottom:-130px;left:35%;background:#0e7490;animation-delay:-9s; }
        .sas-grid { position:absolute;inset:0;z-index:-1;opacity:.2;pointer-events:none;background-image:linear-gradient(rgba(148,163,184,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(148,163,184,.08) 1px,transparent 1px);background-size:46px 46px;mask-image:linear-gradient(to bottom,black,transparent 90%); }
        .sas-particle { position:absolute;width:3px;height:3px;border-radius:50%;background:#93c5fd;box-shadow:0 0 12px 2px rgba(96,165,250,.6);animation:sas-float linear infinite;pointer-events:none; }
        @keyframes sas-drift { from { transform:translate3d(0,0,0) scale(1); } to { transform:translate3d(45px,-35px,0) scale(1.15); } }
        @keyframes sas-float { from { transform:translate3d(0,30px,0);opacity:0; } 15%{opacity:.8;} 85%{opacity:.55;} to { transform:translate3d(35px,-170px,0);opacity:0; } }
        @keyframes sas-enter { from {opacity:0;transform:translateY(14px) scale(.99)} to {opacity:1;transform:translateY(0) scale(1)} }
        @keyframes sas-pulse { 0%,100%{box-shadow:0 0 0 0 rgba(96,165,250,.35)} 50%{box-shadow:0 0 0 8px rgba(96,165,250,0)} }
        .sas-glass { background:linear-gradient(145deg,rgba(15,23,42,.82),rgba(15,23,42,.54));border:1px solid rgba(148,163,184,.17);box-shadow:0 24px 80px rgba(0,0,0,.3);backdrop-filter:blur(22px); }
        .sas-enter { animation:sas-enter .55s cubic-bezier(.2,.75,.25,1) both; }
        .sas-button { transition:transform .2s ease,background .2s ease,border-color .2s ease,box-shadow .2s ease; }
        .sas-button:hover:not(:disabled) { transform:translateY(-2px); }
        .sas-button:active:not(:disabled) { transform:scale(.98); }
        .sas-live { animation:sas-pulse 2s infinite; }
        @media (prefers-reduced-motion: reduce) { .sas-camera *, .sas-camera *::before, .sas-camera *::after { animation-duration:.01ms !important;transition-duration:.01ms !important; } }
      `}</style>

      <div className="sas-grid" />
      <div className="sas-orb one" />
      <div className="sas-orb two" />
      <div className="sas-orb three" />
      {Array.from({ length: 22 }, (_, i) => (
        <span key={i} className="sas-particle" style={{
          left: `${(i * 37 + 8) % 100}%`,
          top: `${(i * 19 + 12) % 100}%`,
          animationDelay: `${(i % 8) * -1.7}s`,
          animationDuration: `${12 + (i % 7) * 2}s`,
          opacity: 0.25 + (i % 5) * 0.1,
        }} />
      ))}

      <header className="relative z-10 border-b border-white/10 bg-slate-950/35 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <button onClick={() => navigate("/")} className="sas-button inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 hover:bg-white/10 hover:text-white">
            <ArrowLeft size={17} /> <span className="hidden xs:inline">Dashboard</span>
          </button>
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cyan-300/20 bg-cyan-400/10 text-cyan-300">
              <ScanFace size={21} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-wide sm:text-base">NEXUS <span className="text-cyan-300">ATTEND</span></p>
              <p className="hidden text-[10px] tracking-[.22em] text-slate-500 sm:block">AI CLASSROOM INTELLIGENCE</p>
            </div>
          </div>
          <button onClick={() => navigate("/history")} className="sas-button inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 hover:bg-white/10 hover:text-white">
            <History size={17} /><span className="hidden sm:inline">History</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-7xl px-3 py-6 sm:px-6 sm:py-9 lg:px-8">
        <div className="sas-enter mb-6 flex flex-col justify-between gap-4 sm:mb-8 sm:flex-row sm:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-[10px] font-semibold tracking-[.18em] text-cyan-200">
              <Zap size={13} /> INTELLIGENT HEADCOUNT
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">Attendance <span className="bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent">Capture</span></h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">Capture your classroom in one frame. AI will estimate the number of people and save the session record.</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck size={16} className="text-emerald-400" /> Secure camera session
          </div>
        </div>

        <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,.75fr)] lg:gap-6">
          <section className="sas-glass sas-enter min-w-0 overflow-hidden rounded-3xl" style={{ animationDelay: ".08s" }}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-5">
              <div>
                <p className="text-sm font-semibold">Camera workspace</p>
                <p className="mt-1 text-xs text-slate-500">Live classroom preview</p>
              </div>
              <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${cameraReady ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300" : "border-amber-400/20 bg-amber-400/10 text-amber-200"}`}>
                <CircleDot size={12} className={cameraReady ? "sas-live" : ""} />
                {cameraReady ? "Camera live" : starting ? "Connecting" : "Camera offline"}
              </div>
            </div>

            {count === null ? (
              <div className="relative bg-black/50">
                <div className="relative aspect-[4/3] max-h-[68vh] min-h-[260px] w-full overflow-hidden sm:aspect-video">
                  <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-contain" />
                  {!cameraReady && (
                    <div className="absolute inset-0 grid place-items-center bg-slate-950/90 p-6 text-center">
                      <div>
                        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200">
                          <Camera size={28} />
                        </div>
                        <p className="font-medium text-slate-200">{starting ? "Initializing camera..." : "Camera unavailable"}</p>
                        <p className="mt-2 text-xs text-slate-500">Allow camera permission in your browser to continue.</p>
                      </div>
                    </div>
                  )}
                  {cameraReady && (
                    <>
                      <div className="pointer-events-none absolute inset-4 rounded-2xl border border-white/15 sm:inset-6">
                        <span className="absolute -left-px -top-px h-7 w-7 rounded-tl-xl border-l-2 border-t-2 border-cyan-300" />
                        <span className="absolute -right-px -top-px h-7 w-7 rounded-tr-xl border-r-2 border-t-2 border-cyan-300" />
                        <span className="absolute -bottom-px -left-px h-7 w-7 rounded-bl-xl border-b-2 border-l-2 border-cyan-300" />
                        <span className="absolute -bottom-px -right-px h-7 w-7 rounded-br-xl border-b-2 border-r-2 border-cyan-300" />
                      </div>
                      <div className="absolute bottom-4 left-4 rounded-lg border border-white/10 bg-black/55 px-3 py-2 text-[10px] tracking-wider text-slate-300 backdrop-blur-md">
                        {facingMode === "environment" ? "REAR CAMERA" : "FRONT CAMERA"} · LIVE FEED
                      </div>
                    </>
                  )}
                </div>
                <div className="flex flex-col gap-3 border-t border-white/10 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                  <button onClick={switchCamera} disabled={!cameraReady || loading} className="sas-button inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 text-sm font-medium text-slate-200 hover:border-cyan-300/30 hover:bg-cyan-300/10 disabled:cursor-not-allowed disabled:opacity-40">
                    <SwitchCamera size={18} /> Switch to {facingMode === "environment" ? "Front" : "Back"}
                  </button>
                  <button onClick={captureAndDetect} disabled={!cameraReady || loading || !sessionName.trim()} className="sas-button inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 text-sm font-bold text-white shadow-lg shadow-blue-950/40 hover:from-cyan-400 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-40">
                    {loading ? <><RefreshCw size={18} className="animate-spin" /> Analyzing image...</> : <><Camera size={18} /> Capture & Count</>}
                  </button>
                </div>
              </div>
            ) : (
              <div className="sas-enter">
                <div className="relative">
                  <img src={capturedImage} alt="Captured classroom" className="max-h-[55vh] w-full bg-black/60 object-contain" />
                  <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-950/80 px-3 py-2 text-xs font-semibold text-emerald-200 backdrop-blur">
                    <CheckCircle2 size={15} /> Analysis complete
                  </div>
                </div>
                <div className="p-5 sm:p-7">
                  <div className="text-center">
                    <p className="text-xs font-semibold tracking-[.2em] text-slate-500">PEOPLE DETECTED</p>
                    <div className="my-3 flex items-center justify-center gap-3">
                      <Users size={34} className="text-cyan-300" />
                      <span className="text-6xl font-bold tracking-tight text-white sm:text-7xl">{count}</span>
                    </div>
                    <p className="text-sm text-emerald-300">Attendance record saved successfully</p>
                    <p className="mt-2 text-xs text-slate-500">{sessionName}</p>
                  </div>
                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    <button onClick={retake} className="sas-button inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 text-sm font-semibold text-slate-200 hover:bg-white/10">
                      <RotateCcw size={17} /> Retake photo
                    </button>
                    <button onClick={() => navigate("/history")} className="sas-button inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-slate-950 hover:bg-emerald-400">
                      <History size={17} /> View attendance history
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          <aside className="sas-enter flex min-w-0 flex-col gap-5" style={{ animationDelay: ".16s" }}>
            <div className="sas-glass rounded-3xl p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl border border-blue-300/20 bg-blue-300/10 text-blue-200"><ScanFace size={20} /></div>
                <div><h2 className="text-sm font-semibold">Session details</h2><p className="text-xs text-slate-500">Name this attendance record</p></div>
              </div>
              <label htmlFor="sessionName" className="mb-2 block text-xs font-medium text-slate-400">SESSION NAME</label>
              <input id="sessionName" value={sessionName} onChange={(e) => setSessionName(e.target.value)} disabled={count !== null || loading} placeholder="e.g. CSE - Morning Session" className="w-full rounded-xl border border-white/10 bg-slate-950/65 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400/50 focus:ring-2 focus:ring-cyan-400/10 disabled:opacity-60" />
              <p className="mt-3 text-[11px] leading-5 text-slate-500">The session name is stored with the detected group headcount.</p>
            </div>

            <div className="sas-glass rounded-3xl p-5 sm:p-6">
              <h2 className="mb-4 text-sm font-semibold">Capture workflow</h2>
              <ol className="space-y-4">
                {[
                  ["01", "Connect camera", "Allow browser camera permission."],
                  ["02", "Frame the classroom", "Keep as many people visible as possible."],
                  ["03", "Capture & analyze", "AI estimates the people count."],
                  ["04", "Review the result", "The count is saved to attendance history."],
                ].map(([number, title, detail], index) => (
                  <li key={number} className="flex gap-3">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border text-[11px] font-bold ${index === 0 && cameraReady ? "border-emerald-300/30 bg-emerald-300/10 text-emerald-300" : "border-white/10 bg-white/5 text-cyan-200"}`}>{number}</span>
                    <div className="min-w-0"><p className="text-xs font-semibold text-slate-200">{title}</p><p className="mt-1 text-[11px] leading-5 text-slate-500">{detail}</p></div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-2xl border border-amber-300/15 bg-amber-300/[.06] p-4">
              <p className="text-xs font-semibold text-amber-200">Headcount notice</p>
              <p className="mt-1 text-[11px] leading-5 text-slate-400">This feature counts visible people in a group image. It does not identify individuals or verify unique student attendance.</p>
            </div>
          </aside>
        </div>

        {error && (
          <div role="alert" className="sas-enter mt-5 flex items-start gap-3 rounded-2xl border border-rose-400/20 bg-rose-950/40 p-4 text-sm text-rose-200 backdrop-blur">
            <span className="mt-0.5"><AlertCircleIcon /></span><p className="min-w-0">{error}</p>
          </div>
        )}

        <footer className="py-8 text-center text-[10px] tracking-[.15em] text-slate-600">NEXUS ATTEND · AI-POWERED CLASSROOM HEADCOUNT</footer>
      </main>
    </div>
  );
}

function AlertCircleIcon() {
  return <span className="inline-block h-4 w-4 rounded-full border-2 border-rose-300 text-center text-[10px] leading-[12px]">!</span>;
}
