"use client";

import { Mic, Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "~/components/ui/button";
import { recordingToWav } from "~/lib/audio";

const MAX_SECONDS = 5; // ESC-50 clips are 5 s long, so match what the model was trained on

interface MicRecorderProps {
  onRecorded: (wav: ArrayBuffer) => void;
  disabled: boolean;
}

export default function MicRecorder({ onRecorded, disabled }: MicRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const cleanup = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const stop = useCallback(() => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }, []);

  const start = async () => {
    setMicError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError("Recording isn't supported in this browser (it needs HTTPS).");
      return;
    }
    try {
      // Browser noise suppression / gain control would distort the sounds the
      // model is meant to recognise, so turn them off.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      streamRef.current = stream;

      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
        cleanup();
        setIsRecording(false);
        recordingToWav(new Blob(chunks, { type: recorder.mimeType }))
          .then(onRecorded)
          .catch(() => setMicError("Couldn't process the recording."));
      };
      recorderRef.current = recorder;
      recorder.start();

      const startedAt = Date.now();
      setElapsed(0);
      setIsRecording(true);
      timerRef.current = setInterval(() => {
        const seconds = (Date.now() - startedAt) / 1000;
        setElapsed(Math.min(seconds, MAX_SECONDS));
        if (seconds >= MAX_SECONDS) stop();
      }, 100);
    } catch {
      cleanup();
      setMicError("Microphone access was blocked. Allow it in your browser to record.");
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="lg"
        disabled={disabled && !isRecording}
        onClick={isRecording ? stop : start}
        className="relative min-w-52 cursor-pointer overflow-hidden border-stone-300"
      >
        {isRecording && (
          <span
            className="absolute inset-y-0 left-0 bg-red-100 transition-[width] duration-100"
            style={{ width: `${(elapsed / MAX_SECONDS) * 100}%` }}
          />
        )}
        <span className="relative flex items-center gap-2">
          {isRecording ? (
            <>
              <Square className="size-4 fill-red-500 text-red-500" />
              Stop ({Math.ceil(MAX_SECONDS - elapsed)}s)
            </>
          ) : (
            <>
              <Mic className="size-4" />
              Record 5 seconds
            </>
          )}
        </span>
      </Button>
      {micError && <p className="text-sm text-red-600">{micError}</p>}
    </div>
  );
}
