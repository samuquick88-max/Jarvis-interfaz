import { useActionMutation, useActionQuery } from "@agent-native/core/client/hooks";
import {
  IconArchive, IconFileZip, IconFolder, IconMicrophone, IconMicrophoneOff, IconPlug, IconPlus, IconPuzzle,
  IconSearch, IconSend, IconTrash, IconUpload,
} from "@tabler/icons-react";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef, useState } from "react";
import { Link } from "react-router";

import { ConfirmDialog } from "./modal";
import { Ribbon, type JarvisState } from "./ribbon";
import { STATE_LABEL, ZipPreview } from "./shell";
import { PALETTES, useJarvis } from "./store";
import { formatBytes } from "./zip";

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {sub && <p className="mt-1 max-w-xl text-sm text-muted-foreground">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

const STATE_COPY: Record<JarvisState, string> = {
  reposo: "Aquí, en silencio. Dime qué sigue.",
  escuchando: "Te escucho.",
  procesando: "Ordenando ideas…",
  respondiendo: "Esto es lo que encontré.",
  error: "No puedo continuar ahora mismo.",
};

const tr = { duration: 0.8, delay: 0.1, ease: [0, 0.71, 0.2, 1.01] as [number, number, number, number] };

const CAPS = [
  { icon: IconMicrophone, title: "Voz", body: "Activa el micrófono y la forma de Jarvis reacciona al nivel del sonido. La conversación por voz necesita un modelo conectado.", status: "Visual: funciona · Respuesta: pendiente" },
  { icon: IconArchive, title: "Archivos y ZIP", body: "Selecciona archivos y revisa el índice de un ZIP sin extraerlo ni ejecutar nada.", status: "Selección: funciona · Subida: pendiente" },
  { icon: IconPlug, title: "Conectores", body: "Calendario, correo, repositorios y más. Cada uno muestra sus permisos antes de conectarse.", status: "Autorización: pendiente" },
  { icon: IconPuzzle, title: "Skills", body: "Habilidades reutilizables que puedes revisar, importar y administrar.", status: "Instalación: pendiente" },
];

export function HomeView() {
  const j = useJarvis();
  const [text, setText] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const projects = useActionQuery("list-projects", {});
  const { scrollYProgress: page } = useScroll({ container: scroller });
  const { scrollYProgress } = useScroll({ container: scroller, target: track, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], ["0%", "-62%"]);
  const spring = j.frozen ? { duration: 0 } : { type: "spring" as const, stiffness: 300, damping: 30 };

  return (
    <div ref={scroller} className="relative h-full overflow-y-auto">
      <motion.div aria-hidden style={{ scaleX: page, originX: 0 }} className="sticky top-0 z-20 h-0.5 w-full bg-[hsl(var(--jv))]" />

      <section className="relative -mt-0.5 flex min-h-[calc(100dvh-5.5rem)] flex-col justify-between overflow-hidden">
        <Ribbon state={j.state} levelRef={j.levelRef} frozen={j.frozen} className="pointer-events-none absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/60" />

        <div className="relative z-10 p-5 sm:p-10">
          <motion.p key={j.state} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={tr} className="text-xs uppercase tracking-[0.3em] text-[hsl(var(--jv))]">
            {STATE_LABEL[j.state]}
          </motion.p>
          <motion.h1 key={j.state + "h"} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={tr} className="mt-3 max-w-lg text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">
            {STATE_COPY[j.state]}
          </motion.h1>
          {j.stateNote && (
            <p role="alert" className="mt-4 max-w-md rounded-lg border border-red-500/30 bg-red-950/30 px-3 py-2 text-sm text-red-200">{j.stateNote}</p>
          )}
        </div>

        <div className="relative z-10 space-y-4 p-5 sm:p-10">
          {j.messages.length > 0 && (
            <ul className="max-h-28 max-w-md space-y-1 overflow-y-auto text-sm" aria-label="Conversación de esta sesión">
              {j.messages.slice(-4).map((m) => (
                <li key={m.id} className={m.from === "tu" ? "text-foreground" : "text-xs text-amber-300/90"}>{m.from === "tu" ? `Tú: ${m.text}` : m.text}</li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <motion.button
              onClick={j.toggleListen}
              aria-pressed={j.listening}
              whileTap={{ scale: 0.97 }}
              transition={spring}
              className={`flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-medium ${j.listening ? "bg-[hsl(var(--jv))] text-white" : "border border-white/15 bg-white/[0.04] hover:bg-white/[0.08]"}`}
            >
              {j.listening ? <IconMicrophoneOff size={18} /> : <IconMicrophone size={18} />}
              {j.listening ? "Dejar de escuchar" : "Hablar con Jarvis"}
            </motion.button>
            <form
              onSubmit={(e) => { e.preventDefault(); j.sendMessage(text); setText(""); }}
              className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-black/40 pl-3 pr-1 backdrop-blur sm:max-w-sm"
            >
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Escribe una orden breve" aria-label="Mensaje para Jarvis" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
              <button type="submit" aria-label="Enviar" className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-white/10 hover:text-foreground"><IconSend size={16} /></button>
            </form>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs" role="group" aria-label="Previsualizar estados visuales">
            <span className="mr-1 text-muted-foreground">Probar forma:</span>
            {(["reposo", "procesando", "respondiendo", "error"] as JarvisState[]).map((s) => (
              <button key={s} onClick={() => j.setState(s)} aria-pressed={j.state === s} className={`rounded-full border px-2.5 py-1 capitalize ${j.state === s ? "border-[hsl(var(--jv)/0.6)] text-foreground" : "border-white/10 text-muted-foreground hover:bg-white/5"}`}>{s === "error" ? "desconexión" : s}</button>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-8 border-t border-white/[0.07] p-5 sm:p-10 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <h2 className="mb-3 text-xs uppercase tracking-[0.25em] text-muted-foreground">Acciones</h2>
          <ul className="divide-y divide-white/[0.07] rounded-xl border border-white/10">
            {[
              { icon: IconUpload, label: "Adjuntar un archivo o ZIP", run: () => j.setModal("plus") },
              { icon: IconFolder, label: "Crear un proyecto", run: () => j.setModal("project") },
            ].map((a) => (
              <li key={a.label}>
                <button onClick={a.run} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-white/[0.04]"><a.icon size={18} className="text-[hsl(var(--jv))]" />{a.label}</button>
              </li>
            ))}
            <li><Link to="/conectores" className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-white/[0.04]"><IconPlug size={18} className="text-[hsl(var(--jv))]" />Revisar conectores</Link></li>
            <li><Link to="/skills" className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-white/[0.04]"><IconPuzzle size={18} className="text-[hsl(var(--jv))]" />Explorar skills</Link></li>
          </ul>
        </div>
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs uppercase tracking-[0.25em] text-muted-foreground">En marcha</h2>
            <Link to="/proyectos" className="text-xs text-muted-foreground hover:text-foreground">Ver todos</Link>
          </div>
          <ul className="divide-y divide-white/[0.07] rounded-xl border border-white/10">
            {(projects.data ?? []).slice(0, 4).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0"><p className="truncate text-sm">{p.name}</p><p className="truncate text-xs text-muted-foreground">{p.description}</p></div>
                <span className="shrink-0 rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-muted-foreground">{p.status}</span>
              </li>
            ))}
            {projects.data?.length === 0 && <li className="px-4 py-6 text-sm text-muted-foreground">Sin proyectos todavía.</li>}
            {projects.isLoading && <li className="px-4 py-6 text-sm text-muted-foreground">Cargando…</li>}
          </ul>
        </div>
      </section>

      <section ref={track} className="relative hidden border-t border-white/[0.07] md:block" style={{ height: "260vh" }}>
        <div className="sticky top-0 flex h-[calc(100dvh-3rem)] flex-col justify-center overflow-hidden">
          <h2 className="mb-8 px-10 text-xs uppercase tracking-[0.25em] text-muted-foreground">Lo que Jarvis puede hacer — y qué falta</h2>
          <motion.div style={{ x: j.frozen ? 0 : x }} className="flex w-max gap-6 px-10">
            {CAPS.map((c, i) => (
              <article key={c.title} className="flex h-72 w-[26rem] shrink-0 flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.025] p-6">
                <div><c.icon size={24} className="text-[hsl(var(--jv))]" stroke={1.5} /><h3 className="mt-4 text-2xl font-semibold">{`0${i + 1} · ${c.title}`}</h3><p className="mt-3 text-sm text-muted-foreground">{c.body}</p></div>
                <p className="text-xs text-amber-300/90">{c.status}</p>
              </article>
            ))}
          </motion.div>
        </div>
      </section>
      <section className="space-y-3 border-t border-white/[0.07] p-5 md:hidden">
        <h2 className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Lo que Jarvis puede hacer</h2>
        {CAPS.map((c) => (
          <article key={c.title} className="rounded-xl border border-white/10 p-4"><c.icon size={20} className="text-[hsl(var(--jv))]" /><h3 className="mt-2 font-medium">{c.title}</h3><p className="mt-1 text-sm text-muted-foreground">{c.body}</p><p className="mt-2 text-xs text-amber-300/90">{c.status}</p></article>
        ))}
      </section>
    </div>
  );
}

export function HistoryView() {
  const j = useJarvis();
  const [q, setQ] = useState("");
  const msgs = j.messages.filter((m) => m.text.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="mx-auto max-w-3xl p-5 sm:p-8">
      <PageHead title="Historial" sub="Conversaciones anteriores con Jarvis." />
      <div className="relative mb-5">
        <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar en el historial" aria-label="Buscar en el historial" className="w-full rounded-lg border border-white/10 bg-black/30 py-2 pl-9 pr-3 text-sm" />
      </div>
      <div className="mb-6 rounded-xl border border-dashed border-white/15 p-4 text-sm text-muted-foreground">
        El historial persistente aún no está conectado al backend. Abajo solo aparecen los mensajes de esta sesión, que se pierden al recargar.
      </div>
      {msgs.length === 0 ? (
        <p className="text-sm text-muted-foreground">{q ? "Sin resultados." : "Todavía no hay mensajes en esta sesión."}</p>
      ) : (
        <ul className="space-y-2">{msgs.map((m) => <li key={m.id} className="rounded-lg border border-white/10 px-3 py-2 text-sm"><span className="mr-2 text-xs text-muted-foreground">{m.from === "tu" ? "Tú" : "Sistema"}</span>{m.text}</li>)}</ul>
      )}
    </div>
  );
}

export function ProjectsView() {
  const j = useJarvis();
  const projects = useActionQuery("list-projects", {});
  const del = useActionMutation("delete-project");
  const [target, setTarget] = useState<{ id: string; name: string } | null>(null);
  return (
    <div className="mx-auto max-w-4xl p-5 sm:p-8">
      <PageHead title="Proyectos" sub="Espacios de trabajo para tareas largas.">
        <button onClick={() => j.setModal("project")} className="flex items-center gap-2 rounded-lg bg-[hsl(var(--jv))] px-3 py-2 text-sm font-medium text-white"><IconPlus size={16} />Nuevo proyecto</button>
      </PageHead>
      {projects.isLoading && <p className="text-sm text-muted-foreground">Cargando…</p>}
      {projects.data?.length === 0 && <p className="text-sm text-muted-foreground">Aún no hay proyectos. Crea el primero.</p>}
      <ul className="divide-y divide-white/[0.07] rounded-xl border border-white/10">
        {projects.data?.map((p) => (
          <li key={p.id} className="flex items-center gap-3 p-4">
            <IconFolder size={18} className="text-[hsl(var(--jv))]" />
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{p.name}</p><p className="truncate text-xs text-muted-foreground">{p.description || "Sin descripción"}</p></div>
            <span className="rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-muted-foreground">{p.status}</span>
            <button onClick={() => setTarget({ id: p.id, name: p.name })} aria-label={`Eliminar ${p.name}`} className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-red-500/10 hover:text-red-300"><IconTrash size={16} /></button>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={!!target} onClose={() => setTarget(null)} title="¿Eliminar proyecto?"
        body={`Se eliminará «${target?.name ?? ""}». Esta acción no se puede deshacer.`} confirmLabel="Eliminar"
        onConfirm={() => target && del.mutate({ id: target.id })}
      />
    </div>
  );
}

export function FilesView() {
  const j = useJarvis();
  const ref = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<string | null>(null);
  return (
    <div className="mx-auto max-w-3xl p-5 sm:p-8">
      <PageHead title="Archivos" sub="Archivos seleccionados en esta sesión.">
        <button onClick={() => ref.current?.click()} className="flex items-center gap-2 rounded-lg bg-[hsl(var(--jv))] px-3 py-2 text-sm font-medium text-white"><IconUpload size={16} />Seleccionar</button>
      </PageHead>
      <input ref={ref} type="file" multiple className="sr-only" tabIndex={-1} aria-label="Seleccionar archivos" onChange={(e) => { if (e.target.files) void j.addFiles(e.target.files); e.target.value = ""; }} />
      <div className="mb-6 rounded-xl border border-dashed border-white/15 p-4 text-sm text-muted-foreground">La subida y el almacenamiento aún no están conectados al backend. Los archivos solo se leen en tu navegador y no se guardan.</div>
      {j.attachments.length === 0 && <p className="text-sm text-muted-foreground">No hay archivos seleccionados.</p>}
      <ul className="space-y-3">
        {j.attachments.map((a) => (
          <li key={a.id} className="rounded-xl border border-white/10 p-4">
            <div className="flex items-center gap-3">
              {a.isZip ? <IconFileZip size={20} className="text-[hsl(var(--jv))]" /> : <IconArchive size={20} className="text-muted-foreground" />}
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{a.name}</p><p className="text-xs text-muted-foreground">{a.format} · {formatBytes(a.size)} · Sin subir</p></div>
              <button onClick={() => setTarget(a.id)} aria-label={`Quitar ${a.name}`} className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-red-500/10 hover:text-red-300"><IconTrash size={16} /></button>
            </div>
            {a.isZip && <ZipPreview a={a} />}
          </li>
        ))}
      </ul>
      <ConfirmDialog open={!!target} onClose={() => setTarget(null)} title="¿Quitar archivo?" body="Se quitará de la lista de esta sesión. El archivo original no se toca." confirmLabel="Quitar" onConfirm={() => target && j.removeAttachment(target)} />
    </div>
  );
}

export function SettingsView() {
  const j = useJarvis();
  const Toggle = ({ label, desc, on, set }: { label: string; desc: string; on: boolean; set: (v: boolean) => void }) => (
    <div className="flex items-center justify-between gap-4 py-3">
      <div><p className="text-sm">{label}</p><p className="text-xs text-muted-foreground">{desc}</p></div>
      <button role="switch" aria-checked={on} aria-label={label} onClick={() => set(!on)} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-[hsl(var(--jv))]" : "bg-white/15"}`}>
        <motion.span layout transition={{ type: "spring", stiffness: 500, damping: 35 }} className={`absolute top-1 h-4 w-4 rounded-full bg-white ${on ? "right-1" : "left-1"}`} />
      </button>
    </div>
  );
  return (
    <div className="mx-auto max-w-2xl p-5 sm:p-8">
      <PageHead title="Ajustes" />
      <h2 className="mb-3 text-xs uppercase tracking-[0.25em] text-muted-foreground">Paleta</h2>
      <div className="mb-8 grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Paleta">
        {PALETTES.map((p) => (
          <button key={p.id} role="radio" aria-checked={j.palette === p.id} onClick={() => j.setPalette(p.id)} className={`flex items-center gap-2 rounded-xl border p-3 text-sm ${j.palette === p.id ? "border-[hsl(var(--jv))] bg-white/[0.04]" : "border-white/10 hover:bg-white/[0.03]"}`}>
            <span className="h-4 w-4 rounded-full" style={{ background: p.hue }} />{p.name}
          </button>
        ))}
      </div>
      <h2 className="mb-1 text-xs uppercase tracking-[0.25em] text-muted-foreground">Movimiento</h2>
      <div className="mb-8 divide-y divide-white/[0.07]">
        <Toggle label="Reducir movimiento" desc="Congela la forma de Jarvis. También se activa con la preferencia del sistema." on={j.reduceMotion} set={j.setReduceMotion} />
        <Toggle label="Pausar animación" desc="Detiene la forma sin cambiar el resto de la interfaz." on={j.paused} set={j.setPaused} />
      </div>
      <h2 className="mb-3 text-xs uppercase tracking-[0.25em] text-muted-foreground">Estado de los sistemas</h2>
      <ul className="mb-8 divide-y divide-white/[0.07] rounded-xl border border-white/10 text-sm">
        {[["Interfaz y animaciones", "Funciona"], ["Micrófono (nivel visual)", "Funciona, con permiso del navegador"], ["Proyectos (base de datos)", "Funciona"], ["Modelo de IA y chat", "Pendiente de backend"], ["Subida de archivos y extracción de ZIP", "Pendiente de backend"], ["Conectores y skills", "Pendiente de autorización y backend"], ["Historial persistente", "Pendiente de backend"]].map(([k, v]) => (
          <li key={k} className="flex justify-between gap-3 px-4 py-2.5"><span>{k}</span><span className={v.startsWith("Funciona") ? "text-emerald-300" : "text-amber-300/90"}>{v}</span></li>
        ))}
      </ul>
      <button onClick={j.replayIntro} className="rounded-lg border border-white/10 px-3 py-2 text-sm hover:bg-white/5">Ver la introducción otra vez</button>
    </div>
  );
}
