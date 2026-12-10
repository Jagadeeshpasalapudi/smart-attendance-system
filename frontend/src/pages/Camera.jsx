
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Camera as CameraIcon,
  RefreshCw,
  Users,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  SwitchCamera,
  RotateCcw,
  History,
} from "lucide-react";
import api from "../services/api";

export default function Camera() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [facingMode, setFacingMode] = useState("environment");
  const [loading, setLoading] = useState(false);
  const [count, setCount] = useState(null);
  const [error, setError] = useState("");
  const [sessionName, setSessionName] = useState("Classroom Session");
  const [capturedImage, setCapturedImage] = useState(null);
  const [saved, setSaved] = useState(false);

  const navigate = useNavigate();

  async function startCamera(mode = facingMode) {
    try {
      setError("");
      setCameraReady(false);

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera requires HTTPS or localhost.");
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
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

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);
      }
    } catch (err) {
      console.error(err);
      setCameraReady(false);
      setError(
        err.name === "NotAllowedError"
          ? "Camera permission denied. Allow camera access in browser settings."
          : err.message || "Unable to start camera."
      );
    }
  }

  useEffect(() => {
    startCamera("environment");

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  async function switchCamera() {
    const nextMode =
      facingMode === "environment" ? "user" : "environment";

    setFacingMode(nextMode);
    await startCamera(nextMode);
  }

  async function captureAndDetect() {
    if (!videoRef.current || !cameraReady) return;

    setLoading(true);
    setError("");
    setCount(null);
    setSaved(false);

    try {
      const video = videoRef.current;
      const canvas = document.createElement("canvas");

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const context = canvas.getContext("2d");
      if (!context) throw new Error("Image processing failed.");

      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = canvas.toDataURL("image/jpeg", 0.9);
      setCapturedImage(imageData);

      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.9)
      );

      if (!blob) throw new Error("Could not capture image.");

      const formData = new FormData();
      formData.append("file", blob, "classroom.jpg");
      formData.append("session_name", sessionName.trim());

      const response = await api.post("/detection/count", formData);

      setCount(response.data.detected_count);
      setSaved(true);
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.detail ||
        err.message ||
        "People detection failed."
      );
    } finally {
      setLoading(false);
    }
  }

  function retakePhoto() {
    setCount(null);
    setCapturedImage(null);
    setSaved(false);
    setError("");
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="flex items-center justify-between border-b border-slate-800 px-4 py-4 md:px-8">
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-2 text-slate-300 hover:text-white"
        >
          <ArrowLeft size={20} />
          Dashboard
        </button>

        <h1 className="text-lg font-bold md:text-2xl">
          Smart Attendance Camera
        </h1>

        <button
          onClick={() => navigate("/history")}
          className="flex items-center gap-2 text-slate-300 hover:text-white"
        >
          <History size={19} />
          <span className="hidden sm:inline">History</span>
        </button>
      </header>

      <main className="mx-auto max-w-6xl p-4 md:p-8">
        <div className="mb-5">
          <h2 className="text-2xl font-bold md:text-3xl">
            Take Attendance
          </h2>
          <p className="mt-2 text-slate-400">
            Capture a classroom image and count people using AI.
          </p>
        </div>

        <input
          value={sessionName}
          onChange={(e) => setSessionName(e.target.value)}
          disabled={loading || count !== null}
          placeholder="Enter session name"
          className="mb-5 w-full rounded-xl border border-slate-700 bg-slate-900 p-4 outline-none focus:border-red-500"
        />

        {count === null ? (
          <section className="overflow-hidden rounded-2xl border border-slate-800 bg-black">
            <div className="flex items-center justify-between bg-slate-900 px-4 py-3">
              <span className="font-semibold">
                {facingMode === "environment" ? "Back Camera" : "Front Camera"}
              </span>

              <button
                onClick={switchCamera}
                disabled={loading}
                className="flex items-center gap-2 rounded-lg bg-slate-700 px-4 py-2 text-sm hover:bg-slate-600 disabled:opacity-50"
              >
                <SwitchCamera size={18} />
                Switch Camera
              </button>
            </div>

            <div className="relative min-h-[300px] bg-black md:min-h-[560px]">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full min-h-[300px] w-full object-contain md:min-h-[560px]"
              />

              {!cameraReady && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950">
                  <CameraIcon size={48} className="mb-4 text-slate-500" />
                  <p className="text-slate-300">Starting camera...</p>
                </div>
              )}

              {cameraReady && (
                <div className="absolute left-4 top-4 rounded-full bg-red-600/90 px-4 py-2 text-sm font-semibold">
                  ● LIVE
                </div>
              )}
            </div>

            <div className="p-4 md:p-6">
              <button
                onClick={captureAndDetect}
                disabled={!cameraReady || loading || !sessionName.trim()}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-red-600 p-4 text-lg font-bold hover:bg-red-700 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="animate-spin" />
                    AI Counting People...
                  </>
                ) : (
                  <>
                    <CameraIcon />
                    Capture & Count People
                  </>
                )}
              </button>
            </div>
          </section>
        ) : (
          <section className="overflow-hidden rounded-2xl border border-green-700 bg-slate-900">
            <div className="bg-green-700 p-5 text-center">
              <CheckCircle size={48} className="mx-auto mb-3" />
              <h2 className="text-2xl font-bold md:text-3xl">
                Attendance Count Complete!
              </h2>
              <p className="mt-2 text-green-100">
                AI detection finished successfully.
              </p>
            </div>

            {capturedImage && (
              <img
                src={capturedImage}
                alt="Captured classroom"
                className="max-h-[500px] w-full bg-black object-contain"
              />
            )}

            <div className="p-6 text-center md:p-10">
              <p className="text-slate-400">People Detected</p>

              <div className="my-5 flex items-center justify-center gap-4">
                <Users size={45} className="text-green-400" />
                <span className="text-7xl font-bold text-green-400">
                  {count}
                </span>
              </div>

              <div className="rounded-xl bg-slate-800 p-4">
                <p className="text-sm text-slate-400">Session Name</p>
                <p className="mt-1 text-xl font-semibold">{sessionName}</p>
              </div>

              {saved && (
                <p className="mt-5 flex items-center justify-center gap-2 text-green-400">
                  <CheckCircle size={20} />
                  Attendance saved to database successfully.
                </p>
              )}

              <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  onClick={retakePhoto}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-600 p-4 hover:bg-slate-800"
                >
                  <RotateCcw size={19} />
                  Retake Photo
                </button>

                <button
                  onClick={() => navigate("/history")}
                  className="flex items-center justify-center gap-2 rounded-xl bg-green-600 p-4 font-bold hover:bg-green-700"
                >
                  <History size={19} />
                  View Attendance
                </button>
              </div>
            </div>
          </section>
        )}

        {error && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-800 bg-red-950/50 p-4 text-red-300">
            <AlertCircle className="shrink-0" />
            <p>{error}</p>
          </div>
        )}
      </main>
    </div>
  );
}
