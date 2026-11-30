/* eslint-disable @typescript-eslint/prefer-nullish-coalescing */
"use client";

import { Upload } from "lucide-react";
import { useState } from "react";
import ColorScale from "~/components/ColorScale";
import ExampleSounds, { type ExampleSound } from "~/components/ExampleSounds";
import FeatureMap from "~/components/FeatureMap";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Progress } from "~/components/ui/progress";
import { arrayBufferToBase64 } from "~/lib/audio";
import MicRecorder from "~/components/MicRecorder";
import Waveform from "~/components/Waveform";

interface Prediction {
  class: string;
  confidence: number;
}

interface LayerData {
  shape: number[];
  values: number[][];
}

// eslint-disable-next-line @typescript-eslint/consistent-indexed-object-style
interface VisualizationData {
  [layerName: string]: LayerData;
}

interface WaveformData {
  values: number[];
  sample_rate: number;
  duration: number;
}

interface ApiResponse {
  predictions: Prediction[];
  visualization: VisualizationData;
  input_spectogram: LayerData;
  waveform: WaveformData;
}

const ESC50_EMOJI_MAP: Record<string, string> = {
  dog: "🐕",
  rain: "🌧️",
  crying_baby: "👶",
  door_wood_knock: "🚪",
  helicopter: "🚁",
  rooster: "🐓",
  sea_waves: "🌊",
  sneezing: "🤧",
  mouse_click: "🖱️",
  chainsaw: "🪚",
  pig: "🐷",
  crackling_fire: "🔥",
  clapping: "👏",
  keyboard_typing: "⌨️",
  siren: "🚨",
  cow: "🐄",
  crickets: "🦗",
  breathing: "💨",
  door_wood_creaks: "🚪",
  car_horn: "📯",
  frog: "🐸",
  chirping_birds: "🐦",
  coughing: "😷",
  can_opening: "🥫",
  engine: "🚗",
  cat: "🐱",
  water_drops: "💧",
  footsteps: "👣",
  washing_machine: "🧺",
  train: "🚂",
  hen: "🐔",
  wind: "💨",
  laughing: "😂",
  vacuum_cleaner: "🧹",
  church_bells: "🔔",
  insects: "🦟",
  pouring_water: "🚰",
  brushing_teeth: "🪥",
  clock_alarm: "⏰",
  airplane: "✈️",
  sheep: "🐑",
  toilet_flush: "🚽",
  snoring: "😴",
  clock_tick: "⏱️",
  fireworks: "🎆",
  crow: "🐦‍⬛",
  thunderstorm: "⛈️",
  drinking_sipping: "🥤",
  glass_breaking: "🔨",
  hand_saw: "🪚",
};

const getEmojiForClass = (className: string) : string => {
  return ESC50_EMOJI_MAP[className] || "🔈";
}

function splitLayers(visualization: VisualizationData) {
  const main: [string, LayerData] [] = [];
  const internals: Record<string, [string, LayerData][]> = {};
  for (const [name, data] of Object.entries(visualization)) {
    if(!name.includes(".")) {
      main.push([name, data]);
    }
    else {
      const [parent] = name.split(".");
      if (parent === undefined) continue;

      if (!internals[parent]) internals[parent] = [];
      internals[parent].push([name, data]);
    }
  }

  return {main, internals};
}


export default function HomePage() {
  const [vizData, setVizData] = useState<ApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [activeExample, setActiveExample] = useState<string | null>(null);

  const analyze = async (label: string, load: () => Promise<ArrayBuffer>) => {
    setFileName(label);
    setIsLoading(true);
    setError(null);
    setVizData(null);

    try {
      const base64String = arrayBufferToBase64(await load());

      const response = await fetch(
        "https://bhleiss--cnn-from-scratch-inference-audioclassifier-inference.modal.run",
        {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({audio_data: base64String}),
        },
      );

      if(!response.ok){
        throw new Error(`API error ${response.statusText}`);
      }

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const data: ApiResponse = await response.json();
      setVizData(data);
    } catch(err) {
      setError(
        err instanceof Error ? err.message : "Unknown Error Occured",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if(!file) return;
    event.target.value = ""; // allow re-selecting the same file later
    setActiveExample(null);
    await analyze(file.name, () => file.arrayBuffer());
  };

  const handleExample = async (example: ExampleSound) => {
    setActiveExample(example.id);
    await analyze(`${example.label} (example)`, async () => {
      const res = await fetch(`/samples/${example.id}.wav`);
      if (!res.ok) throw new Error("Could not load the example clip.");
      return res.arrayBuffer();
    });
  };

  const handleRecording = async (wav: ArrayBuffer) => {
    setActiveExample(null);
    await analyze("Microphone recording", async () => wav);
  };

  const {main, internals} = vizData ? splitLayers(vizData?.visualization) : {main: [], internals: {}};

  return (
    <main className="min-h-screen bg-stone-50 p-8">
      <div className="mx-auto max-w-[100%]">
        <div className="mb-12 text-center">
          <h1 className="mb-4 text-4xl font-light tracking-tight text-stone-900">
            Neural Ear
          </h1>
          <p className="text-md mx-auto mb-8 max-w-xl text-stone-600">
            A CNN built from scratch that classifies environmental sounds and
            shows what it sees, layer by layer. Pick an example, record your own
            sound, or upload a WAV file.
          </p>

          <div className="mx-auto max-w-3xl">
            <p className="mb-3 text-xs font-medium tracking-wide text-stone-500 uppercase">
              Try an example
            </p>
            <ExampleSounds
              onSelect={handleExample}
              activeId={activeExample}
              disabled={isLoading}
            />

            <div className="my-6 flex items-center gap-4 text-xs tracking-wide text-stone-400 uppercase">
              <span className="h-px flex-1 bg-stone-200" />
              or use your own sound
              <span className="h-px flex-1 bg-stone-200" />
            </div>

            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:items-start">
              <MicRecorder onRecorded={handleRecording} disabled={isLoading} />
              <div className="relative inline-block">
                <input
                  type="file"
                  accept=".wav"
                  id="file-upload"
                  onChange={handleFileChange}
                  disabled={isLoading}
                  className="absolute inset-0 w-full cursor-pointer opacity-0"
                />
                <Button
                  disabled={isLoading}
                  className="min-w-52 border-stone-300"
                  variant="outline"
                  size="lg"
                >
                  <Upload className="size-4" />
                  Upload a WAV file
                </Button>
              </div>
            </div>

            {isLoading && (
              <p className="mt-6 animate-pulse text-sm text-stone-600">
                Analysing {fileName}… the first request can take a few seconds
                while the GPU wakes up.
              </p>
            )}
            {fileName && !isLoading && (
              <Badge
                variant="secondary"
                className="mt-6 bg-stone-200 text-stone-700"
              >
                {fileName}
              </Badge>
            )}
          </div>
        </div>
        {error && (
          <Card className="mb-8 border-red-200 bg-red-50">
            <CardContent>
              <p className="text-red-600">Error: {error}</p>
            </CardContent>
          </Card>
        )}


        {vizData && (
          <div className="space-y-8">
            <Card>
              <CardHeader>
                <CardTitle>Top Predictions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {vizData.predictions.slice(0,3).map((pred, i) => (
                    <div key={pred.class} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="text-md font-medium text-stone-700">
                          {getEmojiForClass(pred.class)}{" "}
                          <span>{pred.class.replaceAll("_", " ")}</span>
                        </div>
                        <Badge variant={i === 0 ? "default" : "secondary"}>{(pred.confidence * 100).toFixed(1)}%</Badge>
                      </div>
                      <Progress value={pred.confidence * 100} className="h-2" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Input Spectogram</CardTitle>
                </CardHeader>
                <CardContent>
                  <FeatureMap 
                    data={vizData.input_spectogram.values}
                    title={`${vizData.input_spectogram.shape.join(" x ")}`}
                    spectogram
                  />

                  <div className="mt-5 flex justify-end">
                    <ColorScale width={200} height={16} min={-1} max={1}/>
                  </div>
                </CardContent>
              </Card>


                <Card>
                <CardHeader>
                  <CardTitle>Audio Waveform</CardTitle>
                </CardHeader>
                <CardContent>
                  <Waveform
                    data={vizData.waveform.values}
                    title={`${vizData.waveform.duration.toFixed(2)}s * ${vizData.waveform.sample_rate}Hz`} 
                  />
                </CardContent>
              </Card>
            </div>

            {/* Feature Maps */}
            <Card>
              <CardHeader>
                <CardTitle>Convolutional Layer Outputs</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-5 gap-6">
                  {main.map(([mainName, mainData]) => (
                    <div key={mainName} className="space-y-4">
                      <div>
                        <h4 className="mb-2 font-medium text-stone-700">
                          {mainName}
                        </h4>
                        <FeatureMap
                          data={mainData.values}
                          title={`${mainData.shape.join(" x ")}`}
                        />
                      </div>

                      {internals[mainName] && (
                        <div className="h-80 overflow-y-auto rounded border border-stone-200 bg-stone-50 p-2">
                          <div className="space-y-2">
                            {internals[mainName].sort(([a], [b]) => 
                                a.localeCompare(b),
                            ).map(([layerName, LayerData]) => (
                              <FeatureMap
                                key={layerName}
                                data={LayerData.values}
                                title={layerName.replace(`${mainName}.`,"")}
                                internal={true} 
                              />))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex justify-end">
                  <ColorScale width={200} height={16} min={-1} max={1}/>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
        <footer className="mt-16 text-center text-xs text-stone-400">
          Example clips from the{" "}
          <a
            href="https://github.com/karolpiczak/ESC-50"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-stone-600"
          >
            ESC-50 dataset
          </a>{" "}
          (CC BY-NC 4.0), taken from the validation fold the model never trained on.
        </footer>
      </div>
    </main>
  );
}
