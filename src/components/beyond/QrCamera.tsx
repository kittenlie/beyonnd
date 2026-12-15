import jsQR from "jsqr";
import { CameraOff, Flashlight, FlashlightOff, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useI18n } from "@/lib/i18n/I18nProvider";
import { cn } from "@/lib/utils";

type CameraState = "starting" | "live" | "blocked" | "unavailable";
type TorchState = "none" | "off" | "on";

const SCAN_EVERY_MS = 160;
const MAX_FRAME_PX = 640;
const corner = "absolute size-10 border-gold";

/** Rear camera with a QR frame. Works in mobile Safari and Chrome; the torch shows only where the phone offers it. */
export function QrCamera({ active, onRead }: { active: boolean; onRead: (text: string) => void }) {
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const onReadRef = useRef(onRead);
  onReadRef.current = onRead;
  const activeRef = useRef(active);
  activeRef.current = active;
  const [state, setState] = useState<CameraState>("starting");
  const [torch, setTorch] = useState<TorchState>("none");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | null = null;
    let timer = 0;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });

    function readFrame() {
      const video = videoRef.current;
      if (!video || !context || !activeRef.current || video.readyState < 2 || video.videoWidth === 0) return;
      const scale = Math.min(1, MAX_FRAME_PX / Math.max(video.videoWidth, video.videoHeight));
      const width = Math.round(video.videoWidth * scale);
      const height = Math.round(video.videoHeight * scale);
      canvas.width = width;
      canvas.height = height;
      context.drawImage(video, 0, 0, width, height);
      const found = jsQR(context.getImageData(0, 0, width, height).data, width, height, {
        inversionAttempts: "dontInvert",
      });
      if (found?.data) onReadRef.current(found.data);
    }

    async function start() {
      setState("starting");
      setTorch("none");
      if (!navigator.mediaDevices?.getUserMedia) {
        setState("unavailable");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        });
      } catch (error) {
        if (cancelled) return;
        const name = error instanceof DOMException ? error.name : "";
        setState(name === "NotAllowedError" || name === "SecurityError" ? "blocked" : "unavailable");
        return;
      }
      const video = videoRef.current;
      if (cancelled || !video) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      video.srcObject = stream;
      try {
        await video.play();
      } catch {
        // Autoplay refused: the frame reader simply waits until the video has data.
      }
      const track = stream.getVideoTracks()[0] ?? null;
      trackRef.current = track;
      const capabilities = track?.getCapabilities?.() as { torch?: boolean } | undefined;
      setTorch(capabilities?.torch ? "off" : "none");
      setState("live");
      timer = window.setInterval(readFrame, SCAN_EVERY_MS);
    }

    void start();
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      if (stream) for (const track of stream.getTracks()) track.stop();
      trackRef.current = null;
    };
  }, [attempt]);

  async function toggleTorch() {
    const track = trackRef.current;
    if (!track || torch === "none") return;
    const next = torch === "off";
    try {
      await track.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] });
      setTorch(next ? "on" : "off");
    } catch {
      setTorch("none");
    }
  }

  const failed = state === "blocked" || state === "unavailable";

  return (
    <div
      className="relative aspect-square w-full overflow-hidden rounded-3xl bg-secondary text-secondary-foreground shadow-lift"
      data-testid="qr-camera"
      data-state={state}
    >
      <video
        ref={videoRef}
        muted
        playsInline
        autoPlay
        aria-label={t("cameraLabel")}
        className={cn("size-full object-cover", state !== "live" && "invisible")}
      />
      {state === "live" && (
        <>
          <div className="pointer-events-none absolute inset-[14%]" aria-hidden="true">
            <span className={cn(corner, "start-0 top-0 rounded-ss-2xl border-s-4 border-t-4")} />
            <span className={cn(corner, "end-0 top-0 rounded-se-2xl border-e-4 border-t-4")} />
            <span className={cn(corner, "start-0 bottom-0 rounded-es-2xl border-s-4 border-b-4")} />
            <span className={cn(corner, "end-0 bottom-0 rounded-ee-2xl border-e-4 border-b-4")} />
          </div>
          {torch !== "none" && (
            <button
              type="button"
              onClick={() => void toggleTorch()}
              aria-pressed={torch === "on"}
              aria-label={t(torch === "on" ? "torchOff" : "torchOn")}
              className={cn(
                "tap-bounce absolute end-3 bottom-3 inline-flex size-14 items-center justify-center rounded-full border-2 border-gold shadow-soft",
                torch === "on" ? "bg-gold text-gold-foreground" : "bg-secondary text-secondary-foreground",
              )}
            >
              {torch === "on" ? (
                <Flashlight className="size-6" aria-hidden="true" />
              ) : (
                <FlashlightOff className="size-6" aria-hidden="true" />
              )}
            </button>
          )}
        </>
      )}
      {state === "starting" && (
        <p role="status" className="absolute inset-0 flex items-center justify-center px-6 text-center">
          {t("cameraStarting")}
        </p>
      )}
      {failed && (
        <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center">
          <CameraOff className="size-10" aria-hidden="true" />
          <p>{t(state === "blocked" ? "cameraBlocked" : "cameraUnavailable")}</p>
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
            className="tap-bounce inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-current px-5 font-bold"
          >
            <RefreshCw className="size-5" aria-hidden="true" />
            {t("tryAgain")}
          </button>
        </div>
      )}
    </div>
  );
}
