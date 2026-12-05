/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import {
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  X,
  Clock,
  CheckCircle2,
  Sparkles,
  Flame,
  Plus,
  Minus,
  Keyboard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { getIndianLanguageByCode } from "@/lib/indianLanguages";

// ─── Helpers ───────────────────────────────────────────────────────────────────

const MIN_UNITS_RE =
  "min|minute|minutes|मिनट|मिनिटे|मिनिट|মিনিট|நிமிடம்|நிமிடங்கள்|నిమిషం|నిమిషాలు|મિનિટ|ನಿಮಿಷ|ನಿಮಿಷಗಳು|മിനിറ്റ്|ਮਿੰਟ|منٹ";
const SEC_UNITS_RE =
  "sec|second|seconds|सेकंड|सेकंद|সেকেন্ড|வினாடி|விநாடிகள்|సెకను|సెకన్లు|સેકન્ડ|ಸೆಕೆಂಡ್|സെക്കൻഡ്|ਸਕਿੰਟ|سیکنڈ";

/** Extract the first time mention (in seconds) from a step's text */
function extractStepTime(step) {
  const text = `${step?.instruction || ""} ${step?.title || ""}`;
  const match = text.match(
    new RegExp(`(\\d+)\\s*(${MIN_UNITS_RE}|${SEC_UNITS_RE})`, "i")
  );
  if (!match) return 0;
  const num = parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  const isSeconds = new RegExp(`^(${SEC_UNITS_RE})$`, "i").test(unit);
  return isSeconds ? num : num * 60;
}

function selectVoiceForLanguage(voices, fallbackLangs) {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  for (const tag of fallbackLangs) {
    const lowerTag = tag.toLowerCase();
    const exact = voices.find((v) => v.lang?.toLowerCase() === lowerTag);
    if (exact) return exact;
    const base = lowerTag.split("-")[0];
    const prefix = voices.find((v) =>
      v.lang?.toLowerCase().startsWith(`${base}-`) || v.lang?.toLowerCase() === base
    );
    if (prefix) return prefix;
  }
  return null;
}

function formatTime(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

// ─── Component ─────────────────────────────────────────────────────────────────

export default function CookingModeModal({
  isOpen,
  onClose,
  recipe,
  languageCode = "en",
}) {
  const activeLang = getIndianLanguageByCode(languageCode);
  const { speechLang, speechFallbackLangs, voiceStrings } = activeLang;

  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState(new Set());
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [lastCommand, setLastCommand] = useState("");
  const [availableVoices, setAvailableVoices] = useState([]);

  // Timer
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerInitial, setTimerInitial] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  // Keyboard shortcuts hint visibility
  const [showShortcuts, setShowShortcuts] = useState(false);

  const recognitionRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const autoRestartRef = useRef(true); // keep mic alive

  const instructions = useMemo(
    () => recipe?.instructions || [],
    [recipe?.instructions]
  );
  const totalSteps = instructions.length;
  const step = instructions[currentStep] || {};

  // ── Speech Synthesis ──────────────────────────────────────────────────────

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) setAvailableVoices(list);
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", loadVoices);
    };
  }, []);

  const speakText = useCallback(
    (text) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        toast.error("Text-to-speech not supported in this browser");
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices =
        availableVoices.length > 0
          ? availableVoices
          : window.speechSynthesis.getVoices();
      const matchedVoice = selectVoiceForLanguage(voices, speechFallbackLangs);
      utterance.lang = matchedVoice?.lang || speechLang;
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
      utterance.rate = 0.92;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [availableVoices, speechFallbackLangs, speechLang]
  );

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const readCurrentStep = useCallback(
    (stepIdx) => {
      const idx = stepIdx ?? currentStep;
      const s = instructions[idx];
      if (!s) return;
      const text = `${voiceStrings.stepLabel} ${idx + 1}: ${s.title || ""}. ${
        s.instruction || ""
      }. ${s.tip ? `${voiceStrings.tipLabel}: ${s.tip}` : ""}`;
      speakText(text);
    },
    [currentStep, instructions, speakText, voiceStrings]
  );

  // ── Navigation ────────────────────────────────────────────────────────────

  const goToStep = useCallback(
    (idx, autoRead = false) => {
      if (idx < 0 || idx >= totalSteps) return;
      stopSpeaking();
      setTimerRunning(false);
      setCurrentStep(idx);
      const detected = extractStepTime(instructions[idx]);
      setTimerSeconds(detected);
      setTimerInitial(detected);
      if (autoRead) {
        // slight delay so state settles before speaking
        setTimeout(() => readCurrentStep(idx), 300);
      }
    },
    [totalSteps, instructions, stopSpeaking, readCurrentStep]
  );

  const handleNext = useCallback(() => {
    if (currentStep < totalSteps - 1) {
      setCompletedSteps((prev) => new Set([...prev, currentStep]));
      goToStep(currentStep + 1, true);
    } else {
      setCompletedSteps((prev) => new Set([...prev, currentStep]));
      speakText(voiceStrings.completeMsg);
      toast.success("🎉 Recipe complete! Bon appétit!", { duration: 6000 });
    }
  }, [currentStep, totalSteps, goToStep, speakText, voiceStrings.completeMsg]);

  const handlePrev = useCallback(() => {
    if (currentStep > 0) goToStep(currentStep - 1, false);
  }, [currentStep, goToStep]);

  // ── Auto-detect timer when step changes ───────────────────────────────────

  useEffect(() => {
    if (!isOpen) return;
    const detected = extractStepTime(step);
    setTimerSeconds(detected);
    setTimerInitial(detected);
    setTimerRunning(false);
  }, [currentStep, isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Timer countdown ───────────────────────────────────────────────────────

  useEffect(() => {
    if (timerRunning && timerSeconds > 0) {
      timerIntervalRef.current = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(timerIntervalRef.current);
            setTimerRunning(false);
            speakText(voiceStrings.timerDoneMsg);
            toast.success("⏰ Timer done!", { duration: 6000 });
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerIntervalRef.current);
    }
    return () => clearInterval(timerIntervalRef.current);
  }, [timerRunning]); // eslint-disable-line react-hooks/exhaustive-deps

  const resetTimer = () => {
    setTimerRunning(false);
    setTimerSeconds(timerInitial || 60);
  };

  const adjustTimer = (deltaSecs) => {
    setTimerSeconds((prev) => Math.max(0, prev + deltaSecs));
  };

  // ── Voice Recognition (auto-restart to stay alive) ────────────────────────

  const startListening = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast.error("Voice commands need Chrome or Edge");
      return;
    }

    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = speechLang;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      const last = event.results.length - 1;
      const cmd = event.results[last][0].transcript.trim().toLowerCase();
      setLastCommand(cmd);
      console.log("🎙️ Voice command:", cmd);

      if (
        cmd.includes("next") ||
        cmd.includes("अगला") ||
        cmd.includes("आगे") ||
        cmd.includes("पुढे") ||
        cmd.includes("agla") ||
        cmd.includes("aage")
      ) {
        handleNext();
        toast.info("👉 Next step");
      } else if (
        cmd.includes("back") ||
        cmd.includes("previous") ||
        cmd.includes("prev") ||
        cmd.includes("पिछला") ||
        cmd.includes("पीछे") ||
        cmd.includes("मागे") ||
        cmd.includes("pichla")
      ) {
        handlePrev();
        toast.info("👈 Previous step");
      } else if (
        cmd.includes("read") ||
        cmd.includes("repeat") ||
        cmd.includes("again") ||
        cmd.includes("speak") ||
        cmd.includes("पढ़ो") ||
        cmd.includes("बोलो") ||
        cmd.includes("दोहराओ") ||
        cmd.includes("padho")
      ) {
        readCurrentStep();
        toast.info("🔊 Reading step…");
      } else if (
        cmd.includes("stop") ||
        cmd.includes("quiet") ||
        cmd.includes("silence") ||
        cmd.includes("mute") ||
        cmd.includes("रुको") ||
        cmd.includes("चुप") ||
        cmd.includes("बंद") ||
        cmd.includes("ruko")
      ) {
        stopSpeaking();
        toast.info("🔇 Stopped audio");
      } else if (
        cmd.includes("pause timer") ||
        cmd.includes("pause") ||
        cmd.includes("रोको")
      ) {
        setTimerRunning(false);
        toast.info("⏸️ Timer paused");
      } else if (
        cmd.includes("timer") ||
        cmd.includes("start timer") ||
        cmd.includes("begin") ||
        cmd.includes("टाइमर")
      ) {
        setTimerRunning(true);
        toast.info("⏱️ Timer started");
      }
    };

    recognition.onerror = (e) => {
      console.warn("Recognition error:", e.error);
      if (e.error === "not-allowed") {
        toast.error("Microphone access denied. Allow mic in browser settings.");
        autoRestartRef.current = false;
        setIsListening(false);
      }
    };

    recognition.onend = () => {
      // Chrome stops recognition after silence — restart automatically
      if (autoRestartRef.current) {
        try {
          recognition.start();
        } catch {
          setIsListening(false);
        }
      } else {
        setIsListening(false);
      }
    };

    recognitionRef.current = recognition;
    autoRestartRef.current = true;

    try {
      recognition.start();
      toast.success(
        `🎙️ Voice commands ON (${activeLang.nativeName}) — say "Next", "Back", "Read", "Stop", or "Timer"`,
        { duration: 4000 }
      );
    } catch {
      setIsListening(false);
    }
  }, [handleNext, handlePrev, readCurrentStep, stopSpeaking, speechLang, activeLang.nativeName]);

  const stopListening = useCallback(() => {
    autoRestartRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
    setIsListening(false);
    setLastCommand("");
    toast.info("🎙️ Voice commands OFF");
  }, []);

  const toggleListening = () => {
    if (isListening) stopListening();
    else startListening();
  };

  // ── Cleanup on close ──────────────────────────────────────────────────────

  const handleClose = useCallback(() => {
    stopSpeaking();
    stopListening();
    clearInterval(timerIntervalRef.current);
    setTimerRunning(false);
    setCurrentStep(0);
    setCompletedSteps(new Set());
    onClose();
  }, [stopSpeaking, stopListening, onClose]);

  // ── Keyboard shortcuts ────────────────────────────────────────────────────

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      switch (e.key) {
        case "ArrowRight":
        case "l":
          handleNext();
          break;
        case "ArrowLeft":
        case "j":
          handlePrev();
          break;
        case " ":
          e.preventDefault();
          readCurrentStep();
          break;
        case "m":
          toggleListening();
          break;
        case "t":
          setTimerRunning((r) => !r);
          break;
        case "Escape":
          handleClose();
          break;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, handleNext, handlePrev, readCurrentStep, handleClose]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen || !recipe) return null;

  const progressPct = ((currentStep + 1) / totalSteps) * 100;
  const isLastStep = currentStep === totalSteps - 1;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl w-[96vw] sm:w-[95vw] h-[94dvh] sm:h-[92vh] max-h-[900px] p-0 overflow-hidden flex flex-col bg-stone-900 text-stone-100 border-stone-800 rounded-2xl">
        <DialogTitle className="sr-only">Hands-Free Cooking Mode</DialogTitle>

        {/* ── Top Bar ────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between gap-2 px-3 sm:px-5 py-3 sm:py-3.5 border-b border-stone-800 bg-stone-950 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span className="bg-orange-600 text-white p-1.5 sm:p-2 rounded-xl shrink-0">
              <Flame className="w-4 h-4 sm:w-5 sm:h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-bold text-sm sm:text-base text-white leading-tight truncate">
                {recipe.title}
              </h2>
              <p className="text-[11px] sm:text-xs text-stone-400 flex items-center gap-1.5 sm:gap-2 truncate">
                <span>
                  {voiceStrings.stepLabel} {currentStep + 1}/{totalSteps}
                </span>
                <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-300 border border-orange-500/30 text-[10px]">
                  {activeLang.nativeName}
                  <span className="hidden sm:inline"> · {speechLang}</span>
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Keyboard shortcuts hint */}
            <button
              onClick={() => setShowShortcuts((v) => !v)}
              className="hidden sm:inline-flex p-2 text-stone-400 hover:text-stone-200 rounded-lg hover:bg-stone-800 transition-colors"
              title="Keyboard shortcuts"
            >
              <Keyboard className="w-4 h-4" />
            </button>

            {/* Voice toggle */}
            <Button
              size="sm"
              onClick={toggleListening}
              className={`gap-1 sm:gap-1.5 rounded-full text-xs sm:text-sm px-2.5 sm:px-3 ${
                isListening
                  ? "bg-red-600 hover:bg-red-700 text-white animate-pulse border-red-500"
                  : "bg-stone-800 hover:bg-stone-700 text-stone-300 border border-stone-700"
              }`}
            >
              {isListening ? (
                <>
                  <Mic className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="hidden sm:inline">Listening</span>
                </>
              ) : (
                <>
                  <MicOff className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="hidden sm:inline">Voice Off</span>
                </>
              )}
            </Button>

            {/* Read aloud */}
            <Button
              size="sm"
              onClick={isSpeaking ? stopSpeaking : () => readCurrentStep()}
              className="border border-stone-700 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-full gap-1 sm:gap-1.5 text-xs sm:text-sm px-2.5 sm:px-3"
            >
              {isSpeaking ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-400" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>Read</span>
                </>
              )}
            </Button>

            <button
              onClick={handleClose}
              className="p-1.5 sm:p-2 text-stone-400 hover:text-white rounded-lg hover:bg-stone-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ── Keyboard shortcuts panel ──────────────────────────────────── */}
        {showShortcuts && (
          <div className="bg-stone-950/95 px-6 py-3 border-b border-stone-800 flex flex-wrap gap-4 text-xs text-stone-400 shrink-0">
            {[
              ["→ / L", "Next step"],
              ["← / J", "Previous step"],
              ["Space", "Read aloud"],
              ["M", "Toggle mic"],
              ["T", "Start/pause timer"],
              ["Esc", "Close"],
            ].map(([key, label]) => (
              <span key={key} className="flex items-center gap-1.5">
                <kbd className="bg-stone-800 border border-stone-700 rounded px-1.5 py-0.5 font-mono text-stone-300">
                  {key}
                </kbd>
                <span>{label}</span>
              </span>
            ))}
          </div>
        )}

        {/* ── Progress bar ──────────────────────────────────────────────── */}
        <div className="w-full bg-stone-800 h-1 shrink-0">
          <div
            className="bg-orange-500 h-1 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* ── Step dots nav ─────────────────────────────────────────────── */}
        <div className="flex items-center justify-center gap-1.5 py-3 px-4 bg-stone-900 shrink-0 overflow-x-auto">
          {instructions.map((_, i) => {
            const done = completedSteps.has(i);
            const active = i === currentStep;
            return (
              <button
                key={i}
                onClick={() => goToStep(i)}
                title={`Step ${i + 1}: ${instructions[i]?.title || ""}`}
                className={`flex-shrink-0 rounded-full transition-all duration-200 ${
                  active
                    ? "w-6 h-6 bg-orange-500 ring-2 ring-orange-300/40 scale-110"
                    : done
                    ? "w-5 h-5 bg-green-600"
                    : "w-3 h-3 bg-stone-700 hover:bg-stone-500"
                } flex items-center justify-center`}
              >
                {active && (
                  <span className="text-[9px] font-bold text-white">{i + 1}</span>
                )}
                {done && !active && (
                  <CheckCircle2 className="w-3 h-3 text-white" />
                )}
              </button>
            );
          })}
        </div>

        {/* ── Main step area ────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6 md:px-12 md:py-8 flex flex-col">
          <div className="max-w-2xl mx-auto w-full my-auto space-y-5 sm:space-y-6">
            {/* Step badge + title */}
            <div className="flex items-center gap-3 flex-wrap">
              <Badge className="bg-orange-600/20 text-orange-400 border border-orange-500/40 px-3 py-1 text-sm font-bold tracking-wide shrink-0">
                STEP {currentStep + 1}
              </Badge>
              {step.title && (
                <span className="text-xl font-semibold text-stone-200">
                  {step.title}
                </span>
              )}
              {completedSteps.has(currentStep) && (
                <Badge className="bg-green-700/30 text-green-400 border border-green-600/30 text-xs">
                  ✓ Done
                </Badge>
              )}
            </div>

            {/* Instruction text */}
            <p className="text-xl sm:text-2xl md:text-3xl font-bold leading-relaxed tracking-tight text-white">
              {step.instruction}
            </p>

            {/* Chef's tip */}
            {step.tip && (
              <div className="bg-orange-950/50 border border-orange-600/30 rounded-2xl p-5">
                <div className="flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
                  <p className="text-orange-200 text-sm md:text-base leading-relaxed">
                    <strong className="text-orange-300 font-semibold">
                      Chef&apos;s Tip:{" "}
                    </strong>
                    {step.tip}
                  </p>
                </div>
              </div>
            )}

            {/* ── Smart Timer ─────────────────────────────────────────── */}
            <div className="bg-stone-950 border border-stone-800 rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Clock
                    className={`w-6 h-6 ${
                      timerRunning ? "text-orange-400 animate-pulse" : "text-stone-500"
                    }`}
                  />
                  <div>
                    <div className="text-3xl font-mono font-bold text-white tracking-widest">
                      {formatTime(timerSeconds)}
                    </div>
                    <div className="text-xs text-stone-500">
                      {timerInitial > 0
                        ? `Auto-detected: ${formatTime(timerInitial)}`
                        : "Step timer"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Adjust –30s / +30s */}
                  <button
                    onClick={() => adjustTimer(-30)}
                    className="p-1.5 text-stone-400 hover:text-white hover:bg-stone-800 rounded-lg transition-colors"
                    title="-30 seconds"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="text-xs text-stone-600">30s</span>
                  <button
                    onClick={() => adjustTimer(30)}
                    className="p-1.5 text-stone-400 hover:text-white hover:bg-stone-800 rounded-lg transition-colors"
                    title="+30 seconds"
                  >
                    <Plus className="w-4 h-4" />
                  </button>

                  <div className="w-px h-6 bg-stone-800 mx-1" />

                  <Button
                    size="sm"
                    onClick={() => setTimerRunning((r) => !r)}
                    className={
                      timerRunning
                        ? "bg-amber-600 hover:bg-amber-700 text-white"
                        : "bg-green-600 hover:bg-green-700 text-white"
                    }
                    disabled={timerSeconds === 0}
                  >
                    {timerRunning ? (
                      <>
                        <Pause className="w-4 h-4 mr-1" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 mr-1" /> Start
                      </>
                    )}
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={resetTimer}
                    className="text-stone-400 hover:text-white hover:bg-stone-800"
                    title="Reset timer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Timer progress bar */}
              {timerInitial > 0 && (
                <div className="h-1.5 w-full rounded-full bg-stone-800 overflow-hidden">
                  <div
                    className={`h-1.5 rounded-full transition-all duration-1000 ${
                      timerRunning ? "bg-orange-500" : "bg-stone-600"
                    }`}
                    style={{
                      width: `${Math.round(
                        (timerSeconds / timerInitial) * 100
                      )}%`,
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Voice command banner ──────────────────────────────────────── */}
        {isListening && (
          <div className="bg-stone-950/95 py-2 px-6 border-t border-stone-800/60 text-center text-xs text-stone-400 shrink-0">
            🎙️{" "}
            <span className="text-orange-400 font-bold">&quot;Next&quot;</span>{" "}
            ·{" "}
            <span className="text-orange-400 font-bold">&quot;Back&quot;</span>{" "}
            ·{" "}
            <span className="text-orange-400 font-bold">&quot;Read&quot;</span>{" "}
            ·{" "}
            <span className="text-orange-400 font-bold">&quot;Stop&quot;</span>{" "}
            ·{" "}
            <span className="text-orange-400 font-bold">&quot;Timer&quot;</span>
            {lastCommand && (
              <span className="ml-3 text-stone-500 italic">
                Heard: &quot;{lastCommand}&quot;
              </span>
            )}
          </div>
        )}

        {/* ── Bottom navigation ─────────────────────────────────────────── */}
        <div className="p-3 sm:p-4 md:p-5 border-t border-stone-800 bg-stone-950 flex items-center justify-between gap-2 sm:gap-3 shrink-0">
          <Button
            size="lg"
            variant="ghost"
            disabled={currentStep === 0}
            onClick={handlePrev}
            className="border border-stone-700 text-stone-200 hover:bg-stone-800 px-5 gap-2"
          >
            <ChevronLeft className="w-5 h-5" /> Prev
          </Button>

          {/* Step quick-jump label */}
          <div className="text-sm font-mono text-stone-500 select-none">
            {currentStep + 1} / {totalSteps}
          </div>

          <Button
            size="lg"
            onClick={handleNext}
            className={`px-6 gap-2 ${
              isLastStep
                ? "bg-green-600 hover:bg-green-700"
                : "bg-orange-600 hover:bg-orange-700"
            } text-white`}
          >
            {isLastStep ? (
              <>
                <CheckCircle2 className="w-5 h-5" /> Finish!
              </>
            ) : (
              <>
                Next <ChevronRight className="w-5 h-5" />
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
