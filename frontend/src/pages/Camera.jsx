
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Camera as CameraIcon,
  RefreshCw,
  Users,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import api from "../services/api";

export default function Camera() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [count, setCount] = useState(null);
  const [error, setError] = useState("");
  const [sessionName, setSessionName] = useState("Classroom Session");

  const navigate = useNavigate();

  // Start camera with automatic fallback
  useEffect(() => {
    let active = true;

    async function startCamera() {
      try {
        setError("");
        setCameraReady(false);

        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(
            "Camera is unavailable. Open this website using localhost or HTTPS."
          );
        }

        // First try the rear camera, then any available camera
        let stream;

        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: "environment" },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch (firstError) {
          console.warn("Preferred camera unavailable:", firstError);

          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        const video = videoRef.current;

        if (video) {
          video.srcObject = stream;
          await video.play();

          if (active) {
            setCameraReady(true);
            setError("");
          }
        }
      } catch (err) {
        console.error("Camera initialization error:", err);

        if (!active) return;

        setCameraReady(false);

        if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
          setError(
            "Camera permission denied. Allow camera access in Chrome site settings and refresh."
          );
        } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
          setError(
            "No camera detected. Connect or enable a camera on your device."
          );
        } else if (err.name === "NotReadableError" || err.name === "TrackStartError") {
          setError(
            "Camera is being used by another application. Close other camera apps and try again."
          );
        } else if (err.name === "OverconstrainedError") {
          setError("Camera settings are unsupported. Try another camera.");
        } else {
          setError(err.message || "Unable to access camera.");
        }
      }
    }

    startCamera();

    return () => {
      active = false;

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  }, []);

  // Capture image and send it to AI backend
  async function captureAndDetect() {
    if (!videoRef.current || !cameraReady) return;

    setLoading(true);
    setError("");
    setCount(null);

    try {
      const video = videoRef.current;

      if (!video.videoWidth || !video.videoHeight) {
        throw new Error("Camera image is not ready. Please try again.");
      }

      const canvas = document.createElement("canvas");

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("Unable to process camera image.");
      }

      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise((resolve) => {
        canvas.toBlob(resolve, "image/jpeg", 0.9);
      });

      if (!blob) {
        throw new Error("Could not capture the camera image.");
      }

      const formData = new FormData();

      formData.append("file", blob, "classroom.jpg");
      formData.append("session_name", sessionName.trim());

      const response = await api.post("/detection/count", formData);

      setCount(response.data.detected_count);
    } catch (err) {
      console.error("Attendance detection error:", err);

      setError(
        err.response?.data?.detail ||
        err.message ||
        "Detection failed. Check whether the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white">
      <button
        onClick={() => navigate("/")}
        className="mb-6 flex items-center gap-2 text-slate-300 hover:text-white"
      >
        <ArrowLeft size={18} />
        Dashboard
      </button>

      <div className="mx-auto max-w-4xl">
        <h1 className="mb-2 text-3xl font-bold">
          Take Attendance
        </h1>

        <p className="mb-6 text-slate-400">
          Capture a classroom image to count the people present.
        </p>

        <input
          value={sessionName}
          onChange={(e) => setSessionName(e.target.value)}
          placeholder="Enter session name"
          className="mb-4 w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-white outline-none"
        />

        <div className="relative overflow-hidden rounded-2xl border border-slate-700 bg-black">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="aspect-video w-full object-contain"
          />

          {!cameraReady && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90">
              <div className="text-center">
                <CameraIcon className="mx-auto mb-3 text-slate-500" size={42} />
                <p className="text-slate-300">
                  Waiting for camera...
                </p>
              </div>
            </div>
          )}
        </div>

        {cameraReady && (
          <p className="mt-3 flex items-center gap-2 text-sm text-green-400">
            <CheckCircle size={16} />
            Camera connected successfully
          </p>
        )}

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-950 p-4 text-red-300">
            <AlertCircle size={20} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          onClick={captureAndDetect}
          disabled={!cameraReady || loading || !sessionName.trim()}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 p-4 font-bold hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <RefreshCw className="animate-spin" size={20} />
              Detecting People...
            </>
          ) : (
            <>
              <CameraIcon size={20} />
              Capture & Count People
            </>
          )}
        </button>

        {count !== null && (
          <div className="mt-6 rounded-2xl border border-green-800 bg-green-950/40 p-6 text-center">
            <CheckCircle className="mx-auto mb-3 text-green-400" size={32} />

            <p className="text-slate-300">
              People detected
            </p>

            <div className="my-2 flex items-center justify-center gap-3">
              <Users size={30} className="text-green-400" />

              <span className="text-5xl font-bold text-green-400">
                {count}
              </span>
            </div>

            <p className="text-sm text-slate-400">
              Attendance count saved successfully.
            </p>
          </div>
        )}

        <button
          onClick={() => navigate("/history")}
          className="mt-4 w-full rounded-xl border border-slate-700 p-3 text-slate-300 hover:bg-slate-900"
        >
          View Attendance History
        </button>
      </div>
    </div>
  );
}
