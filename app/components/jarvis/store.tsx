import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import type { JarvisState } from "./ribbon";
import { listZip, type ZipEntry } from "./zip";

export type Palette = "carmesi" | "vino" | "ultramar" | "ambar" | "ceniza";
export const PALETTES: { id: Palette; name: string; hue: string }[] = [
  { id: "carmesi", name: "Carmesí", hue: "hsl(348 70% 48%)" },
  { id: "vino", name: "Vino", hue: "hsl(345 58% 36%)" },
  { id: "ultramar", name: "Azul petróleo", hue: "hsl(202 48% 46%)" },
  { id: "ambar", name: "Ámbar", hue: "hsl(34 58% 48%)" },
  { id: "ceniza", name: "Ceniza", hue: "hsl(20 8% 74%)" },
];

export interface Attachment {
  id: string;
  name: string;
  format: string;
  size: number;
  isZip: boolean;
  entries: ZipEntry[] | null;
  zipError: boolean;
}

export interface LogEvent {
  id: number;
  at: string;
  text: string;
}

export interface Message {
  id: number;
  from: "tu" | "sistema";
  text: string;
}

interface Ctx {
  state: JarvisState;
  setState: (s: JarvisState) => void;
  stateNote: string;
  levelRef: React.MutableRefObject<number>;
  listening: boolean;
  toggleListen: () => void;
  palette: Palette;
  setPalette: (p: Palette) => void;
  reduceMotion: boolean;
  setReduceMotion: (v: boolean) => void;
  paused: boolean;
  setPaused: (v: boolean) => void;
  frozen: boolean;
  introSeen: boolean | null;
  dismissIntro: () => void;
  replayIntro: () => void;
  attachments: Attachment[];
  addFiles: (files: FileList | File[]) => Promise<void>;
  removeAttachment: (id: string) => void;
  log: LogEvent[];
  pushLog: (text: string) => void;
  messages: Message[];
  sendMessage: (text: string) => void;
  modal: null | "plus" | "project";
  setModal: (m: null | "plus" | "project") => void;
  auxOpen: boolean;
  setAuxOpen: (v: boolean) => void;
}

const C = createContext<Ctx | null>(null);
export const useJarvis = () => {
  const v = useContext(C);
  if (!v) throw new Error("JarvisProvider missing");
  return v;
};

const read = (k: string) => (typeof window === "undefined" ? null : localStorage.getItem(k));

export function JarvisProvider({ children }: { children: React.ReactNode }) {
  const [state, setStateRaw] = useState<JarvisState>("reposo");
  const [stateNote, setStateNote] = useState("");
  const [listening, setListening] = useState(false);
  const [palette, setPaletteRaw] = useState<Palette>("carmesi");
  const [reduceMotion, setReduceRaw] = useState(false);
  const [systemReduce, setSystemReduce] = useState(false);
  const [paused, setPausedRaw] = useState(false);
  const [introSeen, setIntroSeen] = useState<boolean | null>(null);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [log, setLog] = useState<LogEvent[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [modal, setModal] = useState<null | "plus" | "project">(null);
  const [auxOpen, setAuxOpen] = useState(false);
  const levelRef = useRef(0);
  const audio = useRef<{ stream: MediaStream; ctx: AudioContext; raf: number } | null>(null);
  const idc = useRef(1);

  useEffect(() => {
    const savedPalette = read("jv-palette") as Palette | null;
    setPaletteRaw(savedPalette && PALETTES.some((item) => item.id === savedPalette) ? savedPalette : "carmesi");
    setReduceRaw(read("jv-reduce") === "1");
    setPausedRaw(read("jv-paused") === "1");
    setIntroSeen(read("jv-intro") === "1");
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setSystemReduce(mq.matches);
    const h = () => setSystemReduce(mq.matches);
    mq.addEventListener("change", h);
    return () => mq.removeEventListener("change", h);
  }, []);

  const pushLog = useCallback((text: string) => {
    setLog((l) => [{ id: idc.current++, at: new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" }), text }, ...l].slice(0, 40));
  }, []);

  const setState = useCallback((s: JarvisState) => {
    setStateRaw(s);
    setStateNote("");
    pushLog(`Estado visual: ${s}`);
  }, [pushLog]);

  const stopListen = useCallback(() => {
    const a = audio.current;
    if (a) {
      cancelAnimationFrame(a.raf);
      a.stream.getTracks().forEach((t) => t.stop());
      void a.ctx.close();
      audio.current = null;
    }
    levelRef.current = 0;
    setListening(false);
  }, []);

  const toggleListen = useCallback(async () => {
    if (audio.current) {
      stopListen();
      setStateRaw("reposo");
      pushLog("Micrófono detenido");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const an = ctx.createAnalyser();
      an.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(an);
      const data = new Uint8Array(an.frequencyBinCount);
      const entry = { stream, ctx, raf: 0 };
      const tick = () => {
        an.getByteFrequencyData(data);
        let sum = 0;
        for (const v of data) sum += v;
        levelRef.current += (Math.min(1, sum / data.length / 90) - levelRef.current) * 0.3;
        entry.raf = requestAnimationFrame(tick);
      };
      tick();
      audio.current = entry;
      setListening(true);
      setStateRaw("escuchando");
      setStateNote("");
      pushLog("Micrófono activo (solo se analiza el nivel; el audio no se envía ni se guarda)");
    } catch {
      setStateRaw("error");
      setStateNote("No se pudo acceder al micrófono. Revisa el permiso del navegador.");
      pushLog("Error: micrófono no autorizado");
    }
  }, [pushLog, stopListen]);

  useEffect(() => stopListen, [stopListen]);

  const addFiles = useCallback(async (files: FileList | File[]) => {
    const out: Attachment[] = [];
    for (const f of Array.from(files)) {
      const ext = f.name.includes(".") ? f.name.split(".").pop()!.toUpperCase() : "Archivo";
      const isZip = /\.zip$/i.test(f.name) || f.type === "application/zip";
      let entries: ZipEntry[] | null = null;
      let zipError = false;
      if (isZip) {
        try {
          entries = await listZip(f);
          zipError = entries === null;
        } catch {
          zipError = true;
        }
      }
      out.push({ id: crypto.randomUUID(), name: f.name, format: isZip ? "ZIP" : ext, size: f.size, isZip, entries, zipError });
      pushLog(`Archivo seleccionado: ${f.name} (sin subir)`);
    }
    setAttachments((a) => [...out, ...a]);
  }, [pushLog]);

  const removeAttachment = useCallback((id: string) => setAttachments((a) => a.filter((x) => x.id !== id)), []);

  const sendMessage = useCallback((text: string) => {
    const t = text.trim();
    if (!t) return;
    setMessages((m) => [
      ...m,
      { id: idc.current++, from: "tu", text: t },
      { id: idc.current++, from: "sistema", text: "No enviado: el modelo de Jarvis aún no está conectado al backend." },
    ]);
    setStateRaw("error");
    setStateNote("Sin conexión con el modelo. Tu mensaje no se envió.");
    pushLog("Mensaje no enviado: modelo no conectado");
  }, [pushLog]);

  const frozen = reduceMotion || systemReduce || paused;
  const value = useMemo<Ctx>(() => ({
    state, setState, stateNote, levelRef, listening, toggleListen,
    palette, setPalette: (p) => { setPaletteRaw(p); localStorage.setItem("jv-palette", p); },
    reduceMotion, setReduceMotion: (v) => { setReduceRaw(v); localStorage.setItem("jv-reduce", v ? "1" : "0"); },
    paused, setPaused: (v) => { setPausedRaw(v); localStorage.setItem("jv-paused", v ? "1" : "0"); },
    frozen, introSeen,
    dismissIntro: () => { setIntroSeen(true); localStorage.setItem("jv-intro", "1"); },
    replayIntro: () => setIntroSeen(false),
    attachments, addFiles, removeAttachment, log, pushLog, messages, sendMessage,
    modal, setModal, auxOpen, setAuxOpen,
  }), [state, setState, stateNote, listening, toggleListen, palette, reduceMotion, paused, frozen, introSeen, attachments, addFiles, removeAttachment, log, pushLog, messages, sendMessage, modal, auxOpen]);

  return <C.Provider value={value}>{children}</C.Provider>;
}
