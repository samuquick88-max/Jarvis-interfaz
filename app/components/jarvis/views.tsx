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
  const reveal = j.frozen ? { duration: 0 } : tr;
  const quickActions = [
    { icon: IconFolder, title: "Abrir proyecto", detail: "Continúa donde lo dejaste", to: "/proyectos" },
    { icon: IconArchive, title: "Revisar archivos", detail: "Selecciona o administra archivos", to: "/archivos" },
    { icon: IconPlug, title: "Conectar servicio", detail: "Conexiones aún sin configurar", to: "/conectores" },
  ];

  return (
    <div ref={scroller} className="relative h-full overflow-y-auto">
      <motion.div aria-hidden style={{ scaleX: page, originX: 0 }} className="sticky top-0 z-20 h-0.5 w-full bg-[hsl(var(--jv))]" />

      <section className="jv-home-screen relative -mt-0.5 overflow-hidden">
        <Ribbon state={j.state} levelRef={j.levelRef} frozen={j.frozen} className="jv-home-ribbon pointer-events-none absolute" />
        <div className="jv-home-grid" aria-hidden="true" />

        <div className="jv-home-hero-copy relative z-10">
          <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={reveal} className="jv-overline">
            <span /> TU ESPACIO DE TRABAJO
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={reveal} className="jv-greeting">
            Buenos días,<br /><em>Samuel.</em>
          </motion.h1>
          <p className="jv-prompt">¿Qué ponemos en marcha?</p>
          <div className="jv-live-state" role="status" aria-live="polite">
            <span className={`jv-live-dot jv-live-dot-${j.state}`} />
            <span>JARVIS <i>·</i> {STATE_LABEL[j.state].toUpperCase()}</span>
          </div>
          {j.stateNote && <p role="alert" className="jv-state-note">{j.stateNote}</p>}
        </div>

        <div className="jv-home-presence-label" aria-hidden="true"><span /> PRESENCIA DEL SISTEMA</div>

        <nav className="jv-quick-actions" aria-label="Accesos rápidos">
          {quickActions.map((action, index) => (
            <Link key={action.to} to={action.to} className="jv-quick-action">
              <motion.span whileTap={j.frozen ? undefined : { scale: 0.96 }} transition={spring} className="jv-quick-icon"><action.icon size={18} stroke={1.55} /></motion.span>
              <span className="jv-quick-copy"><b>{action.title}</b><small>{action.detail}</small></span>
              <span className="jv-quick-arrow" aria-hidden="true">↗</span>
              <span className="jv-action-index" aria-hidden="true">0{index + 1}</span>
            </Link>
          ))}
        </nav>

        <div className="jv-home-lower">
          <section className="jv-activity" aria-labelledby="jv-activity-title">
            <div className="jv-section-heading"><h2 id="jv-activity-title">Actividad reciente</h2><Link to="/historial">Ver historial <span aria-hidden="true">→</span></Link></div>
            {j.log.length === 0 && (projects.data ?? []).length === 0 ? (
              <div className="jv-activity-empty"><span className="jv-activity-mark"><IconArchive size={17} stroke={1.5} /></span><span><b>Tu espacio está listo.</b><small>Las conversaciones y tareas aparecerán aquí a medida que trabajes.</small></span></div>
            ) : (
              <ul className="jv-activity-list">
                {j.log.slice(0, 2).map((event) => <li key={event.id}><time>{event.at}</time><span>{event.text}</span></li>)}
                {j.log.length === 0 && (projects.data ?? []).slice(0, 2).map((project) => <li key={project.id}><time>PROYECTO</time><span>{project.name}</span></li>)}
              </ul>
            )}
          </section>
          <section className="jv-status-card" aria-label="Estado del sistema">
            <div className="jv-status-top"><span>ESTADO DEL SISTEMA</span><i /></div>
            <h2>Base lista.<br /><em>Conexiones pendientes.</em></h2>
            <p>El modelo de IA y los servicios aún no están conectados.</p>
            <Link to="/conectores">Configurar conexiones <span aria-hidden="true">→</span></Link>
          </section>
        </div>

        <div className="jv-composer-area">
          {j.messages.length > 0 && <ul className="jv-message-preview" aria-label="Conversación de esta sesión">{j.messages.slice(-2).map((message) => <li key={message.id} className={message.from === "tu" ? "from-user" : "from-system"}>{message.from === "tu" ? `Tú: ${message.text}` : message.text}</li>)}</ul>}
          <form onSubmit={(event) => { event.preventDefault(); j.sendMessage(text); setText(""); }} className="jv-composer">
            <button type="button" className="jv-composer-add" aria-label="Añadir archivo, conector, skill o proyecto" onClick={() => j.setModal("plus")}><IconPlus size={20} /></button>
            <input value={text} onChange={(event) => setText(event.target.value)} placeholder="Escribe una idea o una tarea…" aria-label="Mensaje para Jarvis" />
            <motion.button type="button" className={`jv-composer-voice${j.listening ? " is-listening" : ""}`} onClick={j.toggleListen} aria-label={j.listening ? "Dejar de escuchar" : "Hablar con Jarvis"} aria-pressed={j.listening} whileTap={j.frozen ? undefined : { scale: 0.94 }} transition={spring}>{j.listening ? <IconMicrophoneOff size={17} /> : <IconMicrophone size={17} />}</motion.button>
            <button type="submit" className="jv-composer-send" aria-label="Enviar mensaje"><IconSend size={17} /></button>
          </form>
          <p className="jv-composer-note">El modelo de Jarvis aún no está conectado. Los mensajes no se envían.</p>
        </div>
      </section>

      <section ref={track} className="relative hidden border-t border-white/[0.07] md:block" style={{ height: "260vh" }}>
        <div className="sticky top-0 flex h-[calc(100dvh-3rem)] flex-col justify-center overflow-hidden">
          <h2 className="mb-8 px-10 text-xs uppercase tracking-[0.25em] text-muted-foreground">Lo que Jarvis puede hacer — y qué falta</h2>
          <motion.div style={{ x: j.frozen ? 0 : x }} className="flex w-max gap-6 px-10">
            {CAPS.map((capability, index) => (
              <article key={capability.title} className="flex h-72 w-[26rem] shrink-0 flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.025] p-6">
                <div><capability.icon size={24} className="text-[hsl(var(--jv))]" stroke={1.5} /><h3 className="mt-4 text-2xl font-semibold">{`0${index + 1} · ${capability.title}`}</h3><p className="mt-3 text-sm text-muted-foreground">{capability.body}</p></div>
                <p className="text-xs text-amber-300/90">{capability.status}</p>
              </article>
            ))}
          </motion.div>
        </div>
      </section>
      <section className="space-y-3 border-t border-white/[0.07] p-5 md:hidden">
        <h2 className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Lo que Jarvis puede hacer</h2>
        {CAPS.map((capability) => (
          <article key={capability.title} className="rounded-xl border border-white/10 p-4"><capability.icon size={20} className="text-[hsl(var(--jv))]" /><h3 className="mt-2 font-medium">{capability.title}</h3><p className="mt-1 text-sm text-muted-foreground">{capability.body}</p><p className="mt-2 text-xs text-amber-300/90">{capability.status}</p></article>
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
