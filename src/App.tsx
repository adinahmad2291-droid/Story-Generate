/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, ChangeEvent } from "react";
import { 
  Film, 
  Sliders, 
  Tv, 
  Image as ImageIcon, 
  Download, 
  Upload,
  Sparkles, 
  RefreshCw, 
  Play, 
  Pause, 
  FileText, 
  Layout, 
  Info, 
  ChevronLeft, 
  ChevronRight, 
  Printer, 
  CheckCircle2, 
  AlertCircle,
  HelpCircle,
  Plus,
  Minus,
  Eye,
  Camera
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { StoryboardScene, StoryboardResponse } from "./types";

export default function App() {
  // 1. Core State
  const [storyPremise, setStoryPremise] = useState<string>(
    "A lonely companion robot discovers a tiny yellow wildflower blooming in the rusted cracks of a giant concrete post-apocalyptic metropolis."
  );
  const [charProfile, setCharProfile] = useState<string>(
    "ROB-E, a small copper-toned salvage robot with oversized indigo digital eyes and a crooked metal head. Wears a faded red knitted scarf."
  );
  const [sceneCount, setSceneCount] = useState<number>(3);
  const [aspectRatio, setAspectRatio] = useState<string>("16:9");
  const [language, setLanguage] = useState<string>("English");
  
  // Advanced switches
  const [enableAIImage, setEnableAIImage] = useState<boolean>(true);
  
  // Result states
  const [storyboard, setStoryboard] = useState<StoryboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // App views
  const [viewMode, setViewMode] = useState<"grid" | "cinema">("grid");
  const [cinemaActiveIndex, setCinemaActiveIndex] = useState<number>(0);
  const [isAutoplay, setIsAutoplay] = useState<boolean>(false);
  
  // Individual image generating indicators
  const [rebuildingImageIndex, setRebuildingImageIndex] = useState<Record<number, boolean>>({});
  const [sceneImageOverrides, setSceneImageOverrides] = useState<Record<number, string>>({});
  const [imageQuotaReached, setImageQuotaReached] = useState<boolean>(false);
  const [storyboardQuotaReached, setStoryboardQuotaReached] = useState<boolean>(false);

  // Dynamic loading phase text
  const [loadingPhase, setLoadingPhase] = useState<string>("Drafting screenplay...");
  const [loadingStep, setLoadingStep] = useState<number>(0);

  // Load phase simulation
  useEffect(() => {
    if (!isLoading) return;
    const stages = [
      "Drafting descriptive screenplay cells...",
      "Analyzing cinematic composition...",
      "Setting up standard movie script guides...",
      "Curating lighting and atmospheric shadows...",
      "Generating high-fidelity visual coordinates...",
      "Polishing dialogues and camera settings..."
    ];
    const timer = setInterval(() => {
      setLoadingStep((prev) => {
        const next = (prev + 1) % stages.length;
        setLoadingPhase(stages[next]);
        return next;
      });
    }, 1500);
    return () => clearInterval(timer);
  }, [isLoading]);

  // Autoplay for Cinema View
  useEffect(() => {
    if (!isAutoplay || viewMode !== "cinema" || !storyboard) {
      setIsAutoplay(false);
      return;
    }
    const interval = setInterval(() => {
      setCinemaActiveIndex((prev) => {
        if (prev >= storyboard.scenes.length - 1) {
          setIsAutoplay(false); // Stop when list ends
          return prev;
        }
        return prev + 1;
      });
    }, 4500);
    return () => clearInterval(interval);
  }, [isAutoplay, viewMode, storyboard]);

  // Dimension Helper for ratio display aspect boxes
  const getAspectRatioClass = (ratio: string) => {
    switch (ratio) {
      case "1:1": return "aspect-square";
      case "9:16": return "aspect-[9/16]";
      case "4:3": return "aspect-[4/3]";
      case "21:9": return "aspect-[21/9]";
      case "16:9":
      default: return "aspect-video";
    }
  };

  // Target image sizes
  const getTargetDimensions = (ratio: string) => {
    switch (ratio) {
      case "1:1": return { w: 600, h: 600 };
      case "9:16": return { w: 450, h: 800 };
      case "4:3": return { w: 800, h: 600 };
      case "21:9": return { w: 960, h: 410 };
      case "16:9":
      default: return { w: 800, h: 450 };
    }
  };

  // Helper to fetch the actual visual source url
  const getSceneImageUrl = (scene: StoryboardScene) => {
    // If we have an AI generated or custom uploaded overlay image
    if (sceneImageOverrides[scene.sceneNumber]) {
      return sceneImageOverrides[scene.sceneNumber];
    }
    // Else, use a beautifully themed Picsum image seeded with its specific visual parameters
    const dims = getTargetDimensions(aspectRatio);
    // Combine keywords into a solid hash seed
    const seedText = encodeURIComponent(`${scene.seedQuery}-${scene.sceneNumber}`);
    return `https://picsum.photos/seed/${seedText}/${dims.w}/${dims.h}`;
  };

  // 2. Actions & API Triggers
  const handleGenerateStoryboard = async () => {
    if (!storyPremise.trim()) {
      setErrorMessage("Please enter a story premise or premise concept first!");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setStoryboard(null);
    setSceneImageOverrides({});
    setCinemaActiveIndex(0);
    setImageQuotaReached(false);
    setStoryboardQuotaReached(false);

    try {
      const response = await fetch("/api/generate-storyboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          story_premise: storyPremise,
          char_profile: charProfile,
          scenes: sceneCount,
          aspect_ratio: aspectRatio,
          language: language,
        }),
      });

      if (!response.ok) {
        let errMsg = "Internal server error occurred";
        const contentType = response.headers.get("content-type") || "";
        if (contentType.includes("application/json")) {
          const errData = await response.json().catch(() => ({}));
          errMsg = errData.error || errMsg;
        } else {
          const rawText = await response.text().catch(() => "");
          if (rawText && rawText.length < 200) {
            errMsg = rawText;
          }
        }
        throw new Error(errMsg);
      }

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Invalid response format received from the storyboard server. Expected JSON data.");
      }
      const data: StoryboardResponse = await response.json();
      setStoryboard(data);
      setStoryboardQuotaReached(!!data.quotaFallback);
      setViewMode("grid");

      // Programmatically trigger AI drawings if user enabled them
      if (enableAIImage && data.scenes && data.scenes.length > 0) {
        // We will trigger them sequentially in the background so it feels organic
        data.scenes.forEach((scene) => {
          triggerIndividualImageRender(scene, data.aspectRatio);
        });
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "An unexpected error occurred while contacting our storyboard servers.");
    } finally {
      setIsLoading(false);
    }
  };

  // Render a single frame via Gemini Image creator
  const triggerIndividualImageRender = async (scene: StoryboardScene, ratio: string) => {
    const sId = scene.sceneNumber;
    setRebuildingImageIndex((prev) => ({ ...prev, [sId]: true }));
    
    try {
      const response = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `${scene.visualPrompt}. Clear cinematography, high resolution production-still.`,
          aspect_ratio: ratio
        }),
      });

      if (response.status === 429) {
        const data = await response.json().catch(() => ({}));
        if (data.error === "QUOTA_EXCEEDED") {
          setImageQuotaReached(true);
        }
        throw new Error(data.message || "Gemini API image generation quota exceeded.");
      }

      if (!response.ok) {
        throw new Error("Failed to compile image bytes");
      }

      const resJson = await response.json();
      if (resJson.imageUrl) {
        setSceneImageOverrides((prev) => ({
          ...prev,
          [sId]: resJson.imageUrl
        }));
      }
    } catch (error: any) {
      console.warn(`AI drawing failed for scene ${sId}. Falling back to styled placeholder.`, error);
      const errStr = String(error?.message || error || "");
      if (errStr.includes("quota") || errStr.includes("RESOURCE_EXHAUSTED") || errStr.includes("429") || errStr.includes("limit")) {
        setImageQuotaReached(true);
      }
    } finally {
      setRebuildingImageIndex((prev) => ({ ...prev, [sId]: false }));
    }
  };

  // Export Markdown Story Script File
  const handleExportMarkdown = () => {
    if (!storyboard) return;

    let markdown = `# Storyboard Script: ${storyboard.scenes[0]?.title || "Untitled Sequence"}\n\n`;
    markdown += `**Story Premise:** ${storyboard.premise}\n`;
    if (storyboard.characterProfile) {
      markdown += `**Character Guidance:** ${storyboard.characterProfile}\n`;
    }
    markdown += `**Aspect Ratio:** ${storyboard.aspectRatio}\n\n`;
    markdown += `*Generated via StoryStream AI on ${new Date().toLocaleDateString()}*\n`;
    markdown += `---\n\n`;

    storyboard.scenes.forEach((scene) => {
      const imgUrl = getSceneImageUrl(scene);
      markdown += `## Scene ${scene.sceneNumber}: ${scene.title}\n\n`;
      markdown += `![Scene ${scene.sceneNumber}](${imgUrl})\n\n`;
      markdown += `* **Camera Direction:** \`${scene.cameraAngle}\`\n`;
      markdown += `* **Action details:** ${scene.action}\n`;
      if (scene.dialogue) markdown += `* **Dialogue:** *"${scene.dialogue}"*\n`;
      if (scene.narration) markdown += `* **Narration:** _${scene.narration}_\n`;
      markdown += `* **Visual Prompt:** \`${scene.visualPrompt}\`\n\n`;
      markdown += `---\n\n`;
    });

    const blob = new Blob([markdown], { type: "text/markdown" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `storystream_script_${Date.now()}.md`;
    link.click();
  };

  // Download the entire state of the storyboard as a JSON file
  const handleDownloadProject = () => {
    if (!storyboard) {
      alert("Please generate a storyboard before downloading the project.");
      return;
    }

    const projectData = {
      version: "1.0",
      timestamp: new Date().toISOString(),
      settings: {
        storyPremise,
        charProfile,
        sceneCount,
        aspectRatio,
        enableAIImage,
        language,
      },
      storyboard,
      sceneImageOverrides,
    };

    const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    const cleanPremise = storyPremise.slice(0, 20).replace(/[^a-z0-9]/gi, '_').toLowerCase();
    link.download = `storystream_project_${cleanPremise || "deck"}_${Date.now()}.json`;
    link.click();
  };

  // Import a saved JSON project
  const handleImportProject = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const jsonContent = e.target?.result as string;
        const parsed = JSON.parse(jsonContent);

        // Simple validation
        if (!parsed || (!parsed.settings && !parsed.storyboard)) {
          throw new Error("Invalid project structure. Missing core workspace settings or scenes.");
        }

        // Restore setting values safely
        if (parsed.settings) {
          if (typeof parsed.settings.storyPremise === "string") setStoryPremise(parsed.settings.storyPremise);
          if (typeof parsed.settings.charProfile === "string") setCharProfile(parsed.settings.charProfile);
          if (typeof parsed.settings.sceneCount === "number") setSceneCount(parsed.settings.sceneCount);
          if (typeof parsed.settings.aspectRatio === "string") setAspectRatio(parsed.settings.aspectRatio);
          if (typeof parsed.settings.enableAIImage === "boolean") setEnableAIImage(parsed.settings.enableAIImage);
          if (typeof parsed.settings.language === "string") setLanguage(parsed.settings.language);
        }

        if (parsed.storyboard) {
          setStoryboard(parsed.storyboard);
        }

        if (parsed.sceneImageOverrides) {
          setSceneImageOverrides(parsed.sceneImageOverrides);
        }

        setViewMode("grid");
        setErrorMessage(null);
        alert("🎉 Project deck imported successfully! All story settings, visual scenes, and AI coordinates have been loaded.");
      } catch (err: any) {
        alert(`Failed to parse file: ${err.message || "Unknown schema error"}`);
      }
    };
    reader.readAsText(file);
    // Reset file input value so same file can be uploaded again
    event.target.value = "";
  };

  // Quick preset loading
  const loadPreset = (presetType: string) => {
    if (presetType === "space") {
      setStoryPremise("An astronaut lost in deep space stumbles upon an ancient floating galactic library filled with pulsing light crystals.");
      setCharProfile("Commander Liam, wearing an weathered white space-suit with glowing gold visors and retro star logo emblems.");
      setSceneCount(4);
      setAspectRatio("21:9");
    } else if (presetType === "cyberpunk") {
      setStoryPremise("A neon detective runs through a rainy Tokyo back-alley chasing a blue holographic cat that phases through brick walls.");
      setCharProfile("Detective Jax, dark leather trench coat, digital cybernetic eyepiece on left eye glowing electric violet.");
      setSceneCount(5);
      setAspectRatio("16:9");
    } else if (presetType === "fantasy") {
      setStoryPremise("A tiny forest pixie tries to transport a heavy blue glowing runic magic potion uphill on the back of a friendly fat snail.");
      setCharProfile("Elphi, emerald green leaf hat, gossamer wings translucent blue, shiny brass boots. Sparkles trails.");
      setSceneCount(3);
      setAspectRatio("4:3");
    }
  };

  return (
    <div id="storystream_root" className="min-h-screen bg-slate-950 font-sans text-slate-100 selection:bg-cyan-500 selection:text-slate-950">
      
      {/* HEADER BAR */}
      <header id="app_header" className="no-print border-b border-slate-800/85 bg-slate-900/90 backdrop-blur-md sticky top-0 z-50 px-4 py-3.5 transition-all">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo Title */}
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/15">
              <Camera className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold font-display tracking-tight text-white flex items-center gap-2">
                StoryStream AI <span className="text-[10px] bg-cyan-950 text-cyan-400 font-mono border border-cyan-800/50 px-1.5 py-0.5 rounded uppercase font-medium">Director</span>
              </h1>
              <p className="text-xs text-slate-400">Cinematic AI-Powered Storyboard Deck Workspace</p>
            </div>
          </div>

          {/* Quick presets & Header Button */}
          <div className="flex items-center flex-wrap gap-2.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 hidden md:inline">Presets:</span>
            <div className="flex items-center gap-1.5 bg-slate-950/60 p-1 rounded-lg border border-slate-850/70 text-xs text-slate-450">
              <button 
                onClick={() => loadPreset("space")} 
                className="hover:text-cyan-400 hover:bg-slate-900 px-2 py-1 rounded transition-all"
                title="Lost Astronaut preset"
              >
                🚀 Space
              </button>
              <button 
                onClick={() => loadPreset("cyberpunk")} 
                className="hover:text-cyan-400 hover:bg-slate-900 px-2 py-1 rounded transition-all"
                title="Cyber Detective preset"
              >
                ⚡ Neon
              </button>
              <button 
                onClick={() => loadPreset("fantasy")} 
                className="hover:text-cyan-400 hover:bg-slate-900 px-2 py-1 rounded transition-all"
                title="Forest Pixie preset"
              >
                🍄 Magic
              </button>
            </div>

            <button
              id="generate_btn_header"
              onClick={handleGenerateStoryboard}
              disabled={isLoading}
              className="relative overflow-hidden bg-gradient-to-r from-cyan-550 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-medium text-xs px-4 py-2.5 rounded-lg active:scale-95 transition-all disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shadow-md shadow-blue-500/10"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Drafting Screenplay...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  <span className="font-semibold text-white">Generate Storyboard</span>
                </>
              )}
            </button>
          </div>

        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="max-w-7xl mx-auto px-4 py-6 md:py-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* COLUMN 1: LEFT SETTINGS (cols: 12 -> 4) */}
          <div className="no-print lg:col-span-4 space-y-6">
            
            {/* Control Panel Header */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 bg-gradient-to-b from-cyan-500 to-blue-600 h-full" />
              
              <div className="flex items-center gap-2 mb-4">
                <Sliders className="h-4 w-4 text-cyan-450" />
                <h3 className="font-display font-bold text-slate-200">🎛️ Storyboard Settings</h3>
              </div>
              
              {/* Plot Premise */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs uppercase font-mono tracking-wider text-slate-400 flex justify-between items-center">
                    <span>1. Story Premise</span>
                    <span className="text-[10px] text-slate-500 lowercase">{storyPremise.length} chars</span>
                  </label>
                  <textarea
                    id="story_premise_input"
                    rows={4}
                    value={storyPremise}
                    onChange={(e) => setStoryPremise(e.target.value)}
                    placeholder="Describe the overarching narrative plot, setting details, and key actions..."
                    className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 rounded-xl px-3 py-2.5 text-sm font-sans text-slate-100 placeholder:text-slate-650 outline-none transition-all resize-none"
                  />
                </div>

                {/* Character Guidance */}
                <div className="space-y-1.5">
                  <label className="text-xs uppercase font-mono tracking-wider text-slate-400 flex justify-between items-center">
                    <span>2. Character Profiles</span>
                    <button 
                      onClick={() => setCharProfile("")}
                      className="text-[10px] text-slate-500 hover:text-cyan-400 transition-colors"
                    >
                      Clear
                    </button>
                  </label>
                  <textarea
                    id="char_profile_input"
                    rows={3}
                    value={charProfile}
                    onChange={(e) => setCharProfile(e.target.value)}
                    placeholder="Describe vital characters (clothing, face, color tone, weapon, hair, items) to keep visuals constant..."
                    className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 rounded-xl px-3 py-2.5 text-sm font-sans text-slate-100 placeholder:text-slate-650 outline-none transition-all resize-none"
                  />
                </div>

                {/* Numeric and Select Row */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Scenes count */}
                  <div className="space-y-1.5">
                    <label className="text-xs uppercase font-mono tracking-wider text-slate-400">
                      3. Scenes count
                    </label>
                    <div className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-xl p-1">
                      <button
                        onClick={() => setSceneCount(Math.max(1, sceneCount - 1))}
                        className="p-1 px-2 text-slate-405 hover:text-white hover:bg-slate-900 rounded"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="font-mono text-sm font-semibold">{sceneCount}</span>
                      <button
                        onClick={() => setSceneCount(Math.min(10, sceneCount + 1))}
                        className="p-1 px-2 text-slate-405 hover:text-white hover:bg-slate-900 rounded"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Aspect ratio */}
                  <div className="space-y-1.5">
                    <label className="text-xs uppercase font-mono tracking-wider text-slate-400">
                      4. Aspect Ratio
                    </label>
                    <select
                      id="aspect_ratio_select"
                      value={aspectRatio}
                      onChange={(e) => setAspectRatio(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 outline-none rounded-xl px-3 py-2 text-sm transition-all focus:border-cyan-550"
                    >
                      <option value="16:9">🎥 16:9 Cinema</option>
                      <option value="21:9">🎞️ 21:9 Scope</option>
                      <option value="1:1">📱 1:1 Square</option>
                      <option value="9:16">🎬 9:16 vertical</option>
                      <option value="4:3">📺 4:3 Vintage</option>
                    </select>
                  </div>
                </div>

                {/* Storyboard Language Option */}
                <div className="space-y-1.5">
                  <label className="text-xs uppercase font-mono tracking-wider text-slate-400 flex items-center justify-between">
                    <span>5. Screenplay Language</span>
                    <span className="text-[10px] text-cyan-450 font-mono">bilingual render</span>
                  </label>
                  <select
                    id="language_select"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 outline-none rounded-xl px-3 py-2 text-sm transition-all focus:border-cyan-550 cursor-pointer"
                  >
                    <option value="English">🇬🇧 English (Default)</option>
                    <option value="Bahasa Indonesia">🇮🇩 Bahasa Indonesia</option>
                    <option value="Español">🇪🇸 Español</option>
                    <option value="Français">🇫🇷 Français</option>
                    <option value="Deutsch">🇩🇪 Deutsch</option>
                    <option value="日本語">🇯🇵 日本語</option>
                    <option value="简体中文">🇨🇳 简体中文</option>
                  </select>
                </div>

                {/* Toggle AI Draw */}
                <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-850 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ImageIcon className="h-4 w-4 text-cyan-405" />
                      <span className="text-xs font-semibold text-slate-300">Enable AI Illustrations</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={enableAIImage}
                        onChange={(e) => setEnableAIImage(e.target.checked)}
                        className="sr-only peer" 
                      />
                      <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-300 after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-550"></div>
                    </label>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-relaxed">
                    Automatically triggers parallel Gemini rendering to draw matching sketches. Fallback uses curated design seeds.
                  </p>
                </div>

                {/* Primary Button */}
                <button
                  id="generate_btn_bottom"
                  onClick={handleGenerateStoryboard}
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-550 text-slate-950 py-3 rounded-xl font-bold text-sm tracking-wide shadow-lg shadow-cyan-550/10 hover:shadow-cyan-550/20 active:scale-[98%] transition-all cursor-pointer flex items-center justify-center gap-2 mt-4"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin text-slate-950" />
                      <span className="text-slate-950">Drafting Production Scene Deck...</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 text-slate-950 fill-slate-950" />
                      <span className="text-slate-950">Generate Storyboard Deck</span>
                    </>
                  )}
                </button>

              </div>
            </div>



            {/* Tips for Consistency Panel */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-cyan-400">
                <Info className="h-4 w-4 text-cyan-400" />
                <h4 className="font-display font-semibold text-xs uppercase tracking-wider text-slate-300">💡 Secrets to Constant Visuals</h4>
              </div>
              <ul className="text-xs space-y-2.5 text-slate-400 leading-relaxed list-disc list-inside">
                <li>
                  <strong className="text-slate-300">Name specific outfits:</strong> Describe details that should repeat like &quot;scuffed leather jacket&quot; or &quot;crimson goggles&quot;.
                </li>
                <li>
                  <strong className="text-slate-300">Style keywords help:</strong> Explicitly mention a visual theme e.g., <span className="font-mono text-cyan-400/90">&quot;Retro game pixel art&quot;</span> or <span className="font-mono text-cyan-400/90">&quot;Moody Cyberpunk 3D&quot;</span> in your premise.
                </li>
                <li>
                  <strong className="text-slate-300">Light dictates setting:</strong> Standardize golden hour sunsets, high-contrast chiaroscuro shadows, or neon illumination cues.
                </li>
              </ul>
            </div>

          </div>

          {/* COLUMN 2: RIGHT STORYBOARD SCREEN (cols: 12 -> 8) */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* NO STORYBOARD STATE (Empty View) */}
            {!isLoading && !storyboard && !errorMessage && (
              <div className="border border-dashed border-slate-800 rounded-3xl bg-slate-900/20 text-center p-12 md:p-24 space-y-5 shadow-inner">
                <div className="mx-auto h-16 w-16 bg-slate-900 border border-slate-850 rounded-2xl flex items-center justify-center text-slate-500">
                  <Film className="h-7 w-7 text-slate-500 animate-pulse" />
                </div>
                <div className="max-w-md mx-auto space-y-2">
                  <h3 className="font-display font-semibold text-lg text-slate-200">No Storyboard Generated Yet</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    Set up your film synopsis on the left, select your timeline parameters, and click build to generate visually cohesive cinematography sequences.
                  </p>
                </div>
                <div className="pt-2">
                  <button
                    onClick={handleGenerateStoryboard}
                    className="bg-slate-900 hover:bg-slate-850 border border-slate-800 text-cyan-400 hover:text-cyan-300 font-semibold text-xs px-5 py-2.5 rounded-xl transition-all cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Generate With Default Preset</span>
                  </button>
                </div>
              </div>
            )}

            {/* ERROR DISPLAY */}
            {errorMessage && (
              <div className="no-print bg-rose-950/40 border border-rose-800/60 p-5 rounded-2xl flex items-start gap-3.5 shadow-xl">
                <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <h4 className="font-semibold text-rose-450 text-sm">Storyboard Synthesis Failed</h4>
                  <p className="text-rose-200 text-xs leading-relaxed">{errorMessage}</p>
                  <button 
                    onClick={handleGenerateStoryboard}
                    className="text-[11px] underline text-cyan-400 hover:text-cyan-300 font-medium"
                  >
                    Retry Generation
                  </button>
                </div>
              </div>
            )}

            {/* GENERATING / LOADING STATE */}
            {isLoading && (
              <div className="rounded-3xl border border-slate-850 bg-slate-900/50 p-12 md:p-24 text-center relative overflow-hidden flex flex-col items-center justify-center space-y-6 shadow-2xl">
                {/* Visual Camera lens simulation */}
                <div className="relative">
                  <div className="absolute inset-0 h-16 w-16 bg-cyan-550/10 rounded-full blur-xl animate-ping" />
                  <div className="relative h-16 w-16 bg-slate-950 border-2 border-cyan-500/30 rounded-full flex items-center justify-center text-cyan-400 font-mono text-xs shadow-inner">
                    <Film className="h-6 w-6 text-cyan-400 animate-spin" />
                  </div>
                </div>
                
                <div className="space-y-3 max-w-sm">
                  <h3 className="font-display font-medium text-lg text-slate-100 flex items-center justify-center gap-2">
                    StoryStream AI rendering...
                  </h3>
                  {/* Current Active Step text wrapper */}
                  <div className="h-10">
                    <p className="text-cyan-450 font-mono text-xs uppercase tracking-widest animate-pulse">
                      {loadingPhase}
                    </p>
                  </div>
                  <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-850">
                    <motion.div 
                      className="bg-gradient-to-r from-cyan-450 to-blue-550 h-full"
                      initial={{ width: 0 }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 15, ease: "easeInOut" }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STORYBOARD RESULT SCREEN */}
            {storyboard && (
              <div className="space-y-6">
                
                {storyboardQuotaReached && (
                  <div className="no-print bg-cyan-950/40 border border-cyan-800/60 p-4 rounded-2xl flex items-start gap-3 shadow-md">
                    <Sparkles className="h-4.5 w-4.5 text-cyan-400 shrink-0 mt-0.5" />
                    <div className="text-xs space-y-1">
                      <h5 className="font-semibold text-cyan-300">Automatic Storyteller Activated</h5>
                      <p className="text-slate-300 leading-relaxed">
                        Your Gemini API key has currently exceeded free tier limit checks (<code className="text-cyan-400">429: RESOURCE_EXHAUSTED</code>). 
                        To sustain your workspace, StoryStream has seamlessly loaded its local **Procedural Screenplay Fallback Engine** to map beautiful, sequence-curated story beats matching your premise and character settings!
                      </p>
                    </div>
                  </div>
                )}
                
                {imageQuotaReached && (
                  <div className="no-print bg-amber-500/10 border border-amber-500/30 p-4 rounded-2xl flex items-start gap-3 shadow-md animate-pulse">
                    <AlertCircle className="h-4.5 w-4.5 text-amber-550 shrink-0 mt-0.5" />
                    <div className="text-xs space-y-1">
                      <h5 className="font-semibold text-amber-400">Gemini Image Generation Quota Limit Detected</h5>
                      <p className="text-slate-300 leading-relaxed">
                        Your current Gemini API key runs on the free tier, which restricts or disables dedicated image generation models (<code className="text-amber-300">429: limit 0</code>). 
                        To keep your workbench active, the studio has seamlessly loaded <strong className="text-white">cinematic placeholder photography</strong> seeded precisely with your storyboard scenes' environment descriptors. 
                        To skip checking, you can toggle off <strong className="text-white">&quot;Enable AI Illustrations&quot;</strong> in the left drawer.
                      </p>
                    </div>
                  </div>
                )}

                {/* Controller Action Bar */}
                <div className="no-print bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
                  {/* Active view selectors */}
                  <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-850">
                    <button
                      onClick={() => { setViewMode("grid"); setIsAutoplay(false); }}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                        viewMode === "grid" 
                          ? "bg-slate-900 text-white shadow-md border border-slate-800" 
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      <Layout className="h-3.5 w-3.5" />
                      <span>Worksheet Grid</span>
                    </button>
                    <button
                      onClick={() => { setViewMode("cinema"); setCinemaActiveIndex(0); }}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                        viewMode === "cinema" 
                          ? "bg-slate-900 text-white shadow-md border border-slate-800" 
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      <Tv className="h-3.5 w-3.5" />
                      <span>Cinema Slideshow</span>
                    </button>
                  </div>

                  {/* Actions buttons */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => window.print()}
                      className="bg-slate-900 text-slate-300 hover:text-white border border-slate-800 text-xs font-semibold p-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                      title="Prints a high contrast storyboard page"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Print Cards</span>
                    </button>

                    <button
                      onClick={handleExportMarkdown}
                      className="bg-slate-900 text-slate-300 hover:text-white border border-slate-800 text-xs font-semibold p-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <FileText className="h-3.5 w-3.5 text-cyan-400" />
                      <span>Export Script</span>
                    </button>

                    <button
                      id="action_download_project_btn"
                      onClick={handleDownloadProject}
                      className="bg-slate-900 text-slate-300 hover:text-white border border-slate-800 text-xs font-semibold p-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                      title="Download the entire current state of the storyboard as a JSON file for future editing"
                    >
                      <Download className="h-3.5 w-3.5 text-blue-400" />
                      <span>Download Project</span>
                    </button>
                  </div>
                </div>

                {/* ACTIVE VIEWPORTS CONTEXT */}
                <AnimatePresence mode="wait">
                  {viewMode === "grid" ? (
                    
                    /* --- VIEWPORT A: WORKSHEET GRID --- */
                    <motion.div
                      key="grid_viewport"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      className="grid grid-cols-1 md:grid-cols-2 gap-6"
                    >
                      {storyboard.scenes.map((scene, idx) => {
                        const sceneImg = getSceneImageUrl(scene);
                        const isRedrawing = rebuildingImageIndex[scene.sceneNumber];
                        const isAIGenerated = !!sceneImageOverrides[scene.sceneNumber];

                        return (
                          <div
                            key={scene.sceneNumber}
                            className="bg-slate-900 border border-slate-850 hover:border-slate-800 rounded-2xl overflow-hidden shadow-xl flex flex-col print-break"
                          >
                            {/* Visual Cell Image wrapper */}
                            <div className={`relative bg-slate-950 w-full overflow-hidden border-b border-slate-855 ${getAspectRatioClass(aspectRatio)} group`}>
                              <img
                                src={sceneImg}
                                alt={scene.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                              />

                              {/* Overlay cell indicators */}
                              <div className="absolute top-3 left-3 flex items-center gap-1 bg-slate-950/85 backdrop-blur px-2.5 py-1 rounded-md text-[10px] font-bold font-mono text-cyan-400 border border-cyan-800/35">
                                SCENE {scene.sceneNumber}
                              </div>

                              {isAIGenerated && (
                                <div className="absolute top-3 right-3 flex items-center gap-1 bg-cyan-950/90 backdrop-blur px-2 py-0.5 rounded text-[9px] font-mono text-cyan-300 border border-cyan-804/40">
                                  <Sparkles className="h-2.5 w-2.5 text-cyan-400" />
                                  AI Art
                                </div>
                              )}

                              {/* Trigger redrawing action */}
                              <div className="no-print absolute inset-0 bg-slate-950/50 backdrop-blur-xs opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                                <button
                                  onClick={() => triggerIndividualImageRender(scene, storyboard.aspectRatio)}
                                  disabled={isRedrawing}
                                  className="bg-slate-900/90 hover:bg-slate-950 text-white hover:text-cyan-400 border border-slate-750 px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xl active:scale-95 disabled:opacity-40"
                                >
                                  <RefreshCw className={`h-3.5 w-3.5 ${isRedrawing ? "animate-spin text-cyan-400" : ""}`} />
                                  <span>{isRedrawing ? "Drawing Scene..." : "Draw with AI Illustration"}</span>
                                </button>
                              </div>

                              {/* Redrawing loader feedback */}
                              {isRedrawing && (
                                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center gap-2.5 text-center px-4">
                                  <RefreshCw className="h-6 w-6 text-cyan-400 animate-spin" />
                                  <div>
                                    <p className="text-xs font-mono font-medium text-cyan-450 animate-pulse">RENDERING WORKSPACE...</p>
                                    <p className="text-[10px] text-slate-500 mt-1">Generating custom frame scene with AI</p>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Scene text content details */}
                            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                              <div className="space-y-3">
                                <div>
                                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Angle / Composition</span>
                                  <p className="text-xs font-mono font-bold text-cyan-400 flex items-center gap-1">
                                    <Camera className="h-3 w-3 text-cyan-400 shrink-0" />
                                    {scene.cameraAngle}
                                  </p>
                                </div>

                                <div className="space-y-1">
                                  <h4 className="font-display font-bold text-sm text-slate-205">
                                    {scene.title}
                                  </h4>
                                  <p className="text-xs text-slate-400 leading-relaxed">
                                    {scene.action}
                                  </p>
                                </div>

                                {/* Custom Speech bubble */}
                                {scene.dialogue && (
                                  <div className="bg-slate-950 rounded-xl p-3 border-l-2 border-cyan-500 border border-slate-850 relative">
                                    <span className="absolute -top-2 right-3 font-mono text-[8px] uppercase tracking-widest text-slate-500 bg-slate-900 border border-slate-800 px-1 rounded">Dialogue</span>
                                    <p className="text-xs italic text-slate-300 font-sans leading-relaxed">
                                      &ldquo;{scene.dialogue}&rdquo;
                                    </p>
                                  </div>
                                )}

                                {/* Narrator notes */}
                                {scene.narration && (
                                  <div className="text-[11px] text-slate-500 leading-relaxed font-sans border-t border-slate-850/50 pt-2 flex items-start gap-1">
                                    <span className="font-semibold text-[10px] uppercase font-mono tracking-wider text-slate-450">VO:</span>
                                    <span>{scene.narration}</span>
                                  </div>
                                )}
                              </div>

                              {/* Footer Prompt details for copy */}
                              <div className="no-print border-t border-slate-850/60 pt-3 flex items-center justify-between text-[10px]">
                                <div className="flex items-center gap-1 text-slate-500">
                                  <Info className="h-3 w-3 text-slate-600" />
                                  <span className="truncate max-w-[145px]" title={scene.visualPrompt}>
                                    Seeds: {scene.seedQuery}
                                  </span>
                                </div>
                                <button
                                  onClick={() => {
                                    navigator.clipboard.writeText(scene.visualPrompt);
                                    alert("Copied custom visual drawing prompt to clipboard!");
                                  }}
                                  className="text-slate-450 hover:text-cyan-400 font-mono transition-colors"
                                >
                                  [Copy AI Prompt]
                                </button>
                              </div>

                            </div>
                          </div>
                        );
                      })}
                    </motion.div>
                  ) : (
                    
                    /* --- VIEWPORT B: CINEMA THEATRES SLIDESHOW --- */
                    <motion.div
                      key="cinema_viewport"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      className="space-y-4"
                    >
                      {(() => {
                        const activeScene = storyboard.scenes[cinemaActiveIndex];
                        if (!activeScene) return null;
                        const activeImg = getSceneImageUrl(activeScene);
                        const isRedrawing = rebuildingImageIndex[activeScene.sceneNumber];

                        return (
                          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
                            
                            {/* Slide Deck Stage Window */}
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-0 items-stretch">
                              
                              {/* Screen Side (Left or Right based on grid space: 8 cols) */}
                              <div className="md:col-span-8 bg-slate-950 flex flex-col justify-center relative">
                                <div className={`relative w-full ${getAspectRatioClass(aspectRatio)} overflow-hidden`}>
                                  
                                  <img
                                    src={activeImg}
                                    alt={activeScene.title}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover transition-all"
                                  />

                                  {/* Top overlays */}
                                  <div className="absolute top-4 left-4 flex items-center gap-2 bg-slate-950/90 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-800 text-xs font-semibold">
                                    <span className="font-mono text-cyan-400">FRAME {cinemaActiveIndex + 1} OF {storyboard.scenes.length}</span>
                                    <span className="text-slate-600">|</span>
                                    <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">ASPECT: {aspectRatio}</span>
                                  </div>

                                  {/* Background redraw flag indicator */}
                                  {isRedrawing && (
                                    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center gap-3">
                                      <RefreshCw className="h-8 w-8 text-cyan-400 animate-spin" />
                                      <span className="text-xs tracking-wider uppercase font-mono text-cyan-400">Rendering AI Masterpiece...</span>
                                    </div>
                                  )}

                                </div>

                                {/* Slide navigation overlays */}
                                <div className="no-print absolute inset-y-0 left-0 right-0 flex items-center justify-between px-3 pointer-events-none">
                                  <button
                                    onClick={() => setCinemaActiveIndex(Math.max(0, cinemaActiveIndex - 1))}
                                    disabled={cinemaActiveIndex === 0}
                                    className="pointer-events-auto h-11 w-11 rounded-full bg-slate-950/80 border border-slate-800 hover:bg-slate-900 text-white disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all hover:scale-105 shadow-25"
                                  >
                                    <ChevronLeft className="h-5 w-5" />
                                  </button>
                                  <button
                                    onClick={() => setCinemaActiveIndex(Math.min(storyboard.scenes.length - 1, cinemaActiveIndex + 1))}
                                    disabled={cinemaActiveIndex === storyboard.scenes.length - 1}
                                    className="pointer-events-auto h-11 w-11 rounded-full bg-slate-950/80 border border-slate-800 hover:bg-slate-900 text-white disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all hover:scale-105 shadow-25"
                                  >
                                    <ChevronRight className="h-5 w-5" />
                                  </button>
                                </div>
                              </div>

                              {/* Metadata Control Panel Column (4 cols) */}
                              <div className="md:col-span-4 border-l border-slate-800 p-6 flex flex-col justify-between bg-slate-900">
                                <div className="space-y-5">
                                  
                                  {/* Shot Header */}
                                  <div className="space-y-1">
                                    <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 bg-cyan-950 px-2 py-0.5 rounded border border-cyan-850 inline-block">
                                      Scene {activeScene.sceneNumber} Notes
                                    </span>
                                    <h3 className="font-display font-bold text-lg text-white">
                                      {activeScene.title}
                                    </h3>
                                  </div>

                                  {/* Shot mechanics */}
                                  <div className="bg-slate-950/50 p-3 rounded-lg border border-slate-850">
                                    <span className="text-[9px] font-mono uppercase text-slate-500">Camera / Cinematography Direction</span>
                                    <p className="text-xs font-mono font-bold text-slate-300 flex items-center gap-1.5 mt-0.5">
                                      <Camera className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                                      {activeScene.cameraAngle}
                                    </p>
                                  </div>

                                  {/* Action paragraph */}
                                  <div className="space-y-1.5">
                                    <span className="text-[9px] font-mono uppercase tracking-wider text-slate-500">Action & Scenic details</span>
                                    <p className="text-xs text-slate-350 leading-relaxed bg-slate-950/30 p-2.5 rounded-lg border border-slate-850/40">
                                      {activeScene.action}
                                    </p>
                                  </div>

                                  {/* Spoken dialogue */}
                                  {activeScene.dialogue && (
                                    <div className="bg-cyan-950/20 border-l-2 border-cyan-500 p-3 rounded-r-lg space-y-1">
                                      <span className="text-[9px] font-mono uppercase text-cyan-400 block tracking-widest">Character Speech</span>
                                      <p className="text-xs italic text-slate-200">
                                        &ldquo;{activeScene.dialogue}&rdquo;
                                      </p>
                                    </div>
                                  )}

                                  {/* Voiceover Description */}
                                  {activeScene.narration && (
                                    <p className="text-[11px] text-slate-500 leading-relaxed font-sans pt-1">
                                      <span className="font-mono text-[9px] uppercase font-bold text-slate-450 mr-1.5">Voiceover:</span>
                                      {activeScene.narration}
                                    </p>
                                  )}

                                </div>

                                {/* Bottom Controls */}
                                <div className="no-print pt-6 border-t border-slate-800 flex items-center justify-between gap-2">
                                  {/* Autoplay toggling */}
                                  <button
                                    onClick={() => setIsAutoplay(!isAutoplay)}
                                    className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all outline-none ${
                                      isAutoplay 
                                        ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-550/15" 
                                        : "bg-slate-950 hover:bg-slate-850 text-slate-350"
                                    }`}
                                  >
                                    {isAutoplay ? (
                                      <>
                                        <Pause className="h-3 w-3 fill-slate-950 shrink-0" />
                                        <span>Autoplay On</span>
                                      </>
                                    ) : (
                                      <>
                                        <Play className="h-3 w-3 fill-slate-350 shrink-0" />
                                        <span>Autoplay Deck</span>
                                      </>
                                    )}
                                  </button>

                                  {/* Redraw single cell button inside Slide */}
                                  <button
                                    onClick={() => triggerIndividualImageRender(activeScene, storyboard.aspectRatio)}
                                    disabled={isRedrawing}
                                    className="bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-300 hover:text-cyan-400 font-semibold text-xs px-3 py-2 rounded-xl transition-all disabled:opacity-45 inline-flex items-center gap-1"
                                  >
                                    <Sparkles className="h-3.5 w-3.5" />
                                    <span>AI Edit</span>
                                  </button>
                                </div>

                              </div>

                            </div>
                          </div>
                        );
                      })()}

                      {/* Small Dots Slide Indicators below stage */}
                      <div className="flex items-center justify-center gap-1.5 pt-2">
                        {storyboard.scenes.map((_, index) => (
                          <button
                            key={index}
                            onClick={() => { setCinemaActiveIndex(index); setIsAutoplay(false); }}
                            className={`h-2.5 rounded-full transition-all duration-300 ${
                              cinemaActiveIndex === index 
                                ? "w-6 bg-cyan-455" 
                                : "w-2.5 bg-slate-800 hover:bg-slate-705"
                            }`}
                          />
                        ))}
                      </div>

                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Print Layout Header block (Only visible during printing layout flow) */}
                <div className="hidden print:block border-t border-slate-300 pt-8 mt-12">
                  <div className="text-center space-y-2">
                    <p className="text-xs uppercase font-mono tracking-widest text-slate-500">End of storyboard sheets. StoryStream AI production workspace.</p>
                    <p className="text-xs text-slate-400">Direct questions or notes to: {`adinahmad2291@gmail.com`}</p>
                  </div>
                </div>

              </div>
            )}

          </div>

        </div>

      </main>

      {/* FOOTER BAR */}
      <footer className="no-print border-t border-slate-900 mt-16 bg-slate-950 py-8 px-4 text-center">
        <div className="max-w-7xl mx-auto space-y-3">
          <p className="text-xs text-slate-500 leading-relaxed">
            StoryStream AI utilizes server-side <strong className="text-slate-400">Gemini 3.5-flash</strong> for high-fidelity screenplay parsing combined with <strong className="text-slate-400">Gemini 2.5-flash-image</strong> illustrations.
          </p>
          <p className="text-[10px] text-slate-600 font-mono">
            &copy; 2026 StoryStream AI. Crafted for filmmakers, marketing directors, and creative storyboard developers.
          </p>
        </div>
      </footer>

    </div>
  );
}
