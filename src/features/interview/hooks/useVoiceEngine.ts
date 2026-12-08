"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { InterviewLanguage } from "@/types";

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function useVoiceEngine(language: InterviewLanguage) {
  const [sttSupported, setSttSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speechRate, setSpeechRate] = useState(1.0);
  const [interimText, setInterimText] = useState("");
  const [finalTranscript, setFinalTranscript] = useState("");
  const [micError, setMicError] = useState<string | null>(null);
  const [audioLevels, setAudioLevels] = useState<number[]>(Array(16).fill(12));

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    setSttSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  const stopAudioMeter = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevels(Array(16).fill(12));
  }, []);

  const startAudioMeter = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const bars: number[] = [];
        for (let i = 0; i < 16; i++) {
          const v = data[i] || 0;
          bars.push(Math.max(12, Math.min(100, Math.round((v / 255) * 100))));
        }
        setAudioLevels(bars);
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // Mic visualizer optional if permission denied
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (muted || typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === "vi" ? "vi-VN" : "en-US";
      utterance.rate = speechRate;

      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find((v) =>
        v.lang.toLowerCase().startsWith(language === "vi" ? "vi" : "en")
      );
      if (preferred) utterance.voice = preferred;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [language, muted, speechRate]
  );

  const startListening = useCallback(() => {
    if (typeof window === "undefined") return;
    setMicError(null);
    // Barge-in: stop AI speaking when user starts talking
    stopSpeaking();

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const RecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!RecognitionCtor) {
      setMicError(
        "Trình duyệt này chưa hỗ trợ Web Speech API. Bạn vẫn có thể gõ câu trả lời ở chế độ văn bản bên dưới."
      );
      return;
    }

    try {
      const rec = new RecognitionCtor();
      rec.lang = language === "vi" ? "vi-VN" : "en-US";
      rec.continuous = true;
      rec.interimResults = true;

      rec.onresult = (event) => {
        let interim = "";
        let finalChunk = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) finalChunk += piece + " ";
          else interim += piece;
        }
        if (finalChunk) {
          setFinalTranscript((prev) => (prev + " " + finalChunk).trim());
        }
        setInterimText(interim);
      };

      rec.onerror = (event) => {
        if (event.error === "not-allowed") {
          setMicError(
            "Bạn chưa cấp quyền Micro cho trình duyệt. Hãy bật quyền Micro hoặc dùng chế độ gõ văn bản."
          );
        } else if (event.error !== "no-speech") {
          setMicError(`Lỗi nhận diện giọng nói: ${event.error}`);
        }
        setIsListening(false);
        stopAudioMeter();
      };

      rec.onend = () => {
        setIsListening(false);
        setInterimText("");
        stopAudioMeter();
      };

      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
      startAudioMeter();
    } catch {
      setMicError("Không thể khởi động micro. Vui lòng dùng chế độ văn bản dự phòng.");
    }
  }, [language, startAudioMeter, stopAudioMeter, stopSpeaking]);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setIsListening(false);
    setInterimText("");
    stopAudioMeter();
  }, [stopAudioMeter]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      stopListening();
    };
  }, [stopListening, stopSpeaking]);

  return {
    sttSupported,
    isListening,
    isSpeaking,
    muted,
    setMuted,
    speechRate,
    setSpeechRate,
    interimText,
    finalTranscript,
    setFinalTranscript,
    micError,
    audioLevels,
    speak,
    stopSpeaking,
    startListening,
    stopListening,
  };
}
