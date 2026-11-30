"use client";

import { Play, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export interface ExampleSound {
  id: string;
  label: string;
  emoji: string;
}

// Clips are from the ESC-50 validation fold (fold 5), which the model never
// trained on, so these are honest demos of its accuracy.
export const EXAMPLE_SOUNDS: ExampleSound[] = [
  { id: "dog", label: "Dog bark", emoji: "🐕" },
  { id: "rooster", label: "Rooster", emoji: "🐓" },
  { id: "crying_baby", label: "Crying baby", emoji: "👶" },
  { id: "door_wood_knock", label: "Door knock", emoji: "🚪" },
  { id: "rain", label: "Rain", emoji: "🌧️" },
  { id: "siren", label: "Siren", emoji: "🚨" },
  { id: "keyboard_typing", label: "Typing", emoji: "⌨️" },
  { id: "thunderstorm", label: "Thunderstorm", emoji: "⛈️" },
];

interface ExampleSoundsProps {
  onSelect: (example: ExampleSound) => void;
  activeId: string | null;
  disabled: boolean;
}

export default function ExampleSounds({
  onSelect,
  activeId,
  disabled,
}: ExampleSoundsProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  useEffect(() => {
    return () => audioRef.current?.pause();
  }, []);

  const togglePreview = (id: string) => {
    audioRef.current?.pause();
    if (playingId === id) {
      setPlayingId(null);
      return;
    }
    const audio = new Audio(`/samples/${id}.wav`);
    audio.onended = () => setPlayingId(null);
    audioRef.current = audio;
    setPlayingId(id);
    audio.play().catch(() => setPlayingId(null));
  };

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {EXAMPLE_SOUNDS.map((example) => {
        const isActive = activeId === example.id;
        return (
          <div
            key={example.id}
            className={`group relative flex items-center gap-1 rounded-xl border bg-white p-1 transition ${
              isActive
                ? "border-stone-900 shadow-md"
                : "border-stone-200 hover:border-stone-400 hover:shadow-sm"
            }`}
          >
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSelect(example)}
              className="flex flex-1 cursor-pointer items-center gap-3 rounded-lg px-3 py-3 text-left disabled:cursor-not-allowed disabled:opacity-60"
              aria-label={`Analyze ${example.label}`}
            >
              <span className="text-2xl">{example.emoji}</span>
              <span className="text-sm font-medium text-stone-800">
                {example.label}
              </span>
            </button>
            <button
              type="button"
              onClick={() => togglePreview(example.id)}
              className="mr-1 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-stone-100 text-stone-700 transition hover:bg-stone-200"
              aria-label={
                playingId === example.id
                  ? `Stop ${example.label}`
                  : `Listen to ${example.label}`
              }
            >
              {playingId === example.id ? (
                <Square className="size-3.5" />
              ) : (
                <Play className="size-3.5" />
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
}
