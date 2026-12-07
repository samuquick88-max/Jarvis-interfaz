import { useActionMutation } from "@agent-native/core/client/hooks";
import {
  IconAlertTriangle, IconArchive, IconFileZip, IconFolder, IconHistory, IconHome2,
  IconLayoutSidebarLeftCollapse, IconLayoutSidebarLeftExpand, IconLayoutSidebarRight,
  IconMenu2, IconPlug, IconPlus, IconPuzzle, IconSettings, IconUpload, IconUser, IconX,
} from "@tabler/icons-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router";

import { Modal } from "./modal";
import { Ribbon, type JarvisState } from "./ribbon";
import { JarvisProvider, useJarvis, type Attachment } from "./store";
import { formatBytes } from "./zip";

const NAV = [
  { to: "/", label: "Inicio", icon: IconHome2 },
  { to: "/historial", label: "Historial", icon: IconHistory },
  { to: "/proyectos", label: "Proyectos", icon: IconFolder },
  { to: "/archivos", label: "Archivos", icon: IconArchive },
  { to: "/conectores", label: "Conectores", icon: IconPlug },
  { to: "/skills", label: "Skills", icon: IconPuzzle },
  { to: "/ajustes", label: "Ajustes", icon: IconSettings },
];

export const STATE_LABEL: Record<JarvisState, string> = {
  reposo: "En reposo",
  escuchando: "Escuchando",
  procesando: "Procesando",
  respondiendo: "Respondiendo",
  error: "Sin conexión",
};

const DOT: Record<JarvisState, string> = {
  reposo: "bg-white/40",
  escuchando: "bg-[hsl(var(--jv))]",
  procesando: "bg-amber-400",
  respondiendo: "bg-emerald-400",
  error: "bg-red-500",
};

export function Shell() {
  return (
    <JarvisProvider>
      <ShellInner />
    </JarvisProvider>
  );
}

function ShellInner() {
  const j = useJarvis();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);

  return (
    <div data-palette={j.palette} className="relative flex h-[100dvh] w-full overflow-hidden bg-background text-foreground">
      <a href="#jv-main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[70] focus:rounded focus:bg-primary focus:px-3 focus:py-1.5 focus:text-primary-foreground">Saltar al contenido</a>

      <motion.aside
        animate={{ width: collapsed ? 60 : 208 }}
        transition={{ type: "spring", stiffness: 420, damping: 40 }}
        className="hidden shrink-0 flex-col border-r border-white/[0.08] bg-[hsl(var(--sidebar-background))] md:flex"
        aria-label="Navegación principal"
      >
        <NavList collapsed={collapsed} />
        <button
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expandir navegación" : "Contraer navegación"}
          className="m-2 flex h-9 items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground hover:bg-white/5 hover:text-foreground"
        >
          {collapsed ? <IconLayoutSidebarLeftExpand size={18} /> : <IconLayoutSidebarLeftCollapse size={18} />}
          {!collapsed && <span>Contraer</span>}
        </button>
      </motion.aside>

      <AnimatePresence>
        {drawer && (
          <div className="fixed inset-0 z-40 md:hidden">
            <motion.div className="absolute inset-0 bg-black/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.nav
              aria-label="Navegación principal"
              className="absolute inset-y-0 left-0 flex w-64 flex-col border-r border-white/10 bg-[hsl(var(--sidebar-background))]"
              initial={{ x: -260 }} animate={{ x: 0 }} exit={{ x: -260 }} transition={{ type: "spring", stiffness: 420, damping: 40 }}
              onClick={() => setDrawer(false)}
            >
              <NavList collapsed={false} />
            </motion.nav>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenu={() => setDrawer(true)} />
        <div className="flex min-h-0 flex-1">
          <main id="jv-main" tabIndex={-1} className="min-w-0 flex-1 overflow-y-auto outline-none" data-scroller>
            <Outlet />
          </main>
          <AuxPanel />
        </div>
      </div>

      <PlusModal />
      <ProjectModal />
      <Intro />
    </div>
  );
}

function NavList({ collapsed }: { collapsed: boolean }) {
  return (
    <div className="flex flex-1 flex-col gap-0.5 p-2 pt-3">
      <div className={`mb-3 flex h-8 items-center ${collapsed ? "justify-center" : "px-3"}`}>
        <span aria-hidden className="h-4 w-1 rounded-full bg-gradient-to-b from-[hsl(var(--jv))] to-[hsl(var(--jv-2))]" />
        {!collapsed && <span className="ml-3 text-[13px] font-semibold tracking-[0.28em]">JARVIS</span>}
      </div>
      {NAV.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/"}
          title={collapsed ? label : undefined}
          aria-label={label}
          className={({ isActive }) =>
            `group relative flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors ${isActive ? "bg-white/[0.07] text-foreground" : "text-muted-foreground hover:bg-white/5 hover:text-foreground"}`
          }
        >
          {({ isActive }) => (
            <>
              {isActive && <motion.span layoutId="jv-nav-mark" className="absolute left-0 top-2 h-5 w-0.5 rounded-full bg-[hsl(var(--jv))]" />}
              <Icon size={18} stroke={1.6} />
              {!collapsed && <span>{label}</span>}
            </>
          )}
        </NavLink>
      ))}
    </div>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const j = useJarvis();
  const navigate = useNavigate();
  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-white/[0.08] px-3">
      <button onClick={onMenu} aria-label="Abrir menú" className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-white/5 md:hidden">
        <IconMenu2 size={18} />
      </button>
      <span className="text-[13px] font-semibold tracking-[0.28em] md:hidden">JARVIS</span>
      <div role="status" aria-live="polite" className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-1 text-xs text-muted-foreground">
        <span className={`h-1.5 w-1.5 rounded-full ${DOT[j.state]}`} />
        {STATE_LABEL[j.state]}
      </div>
      <div className="flex-1" />
      <motion.button
        layoutId="jv-modal"
        onClick={() => j.setModal("plus")}
        transition={{ type: "spring", stiffness: 380, damping: 36 }}
        aria-label="Añadir: archivos, conectores, skills o proyecto"
        aria-haspopup="dialog"
        style={{ borderRadius: 10 }}
        className="flex h-9 items-center gap-1.5 bg-[hsl(var(--jv))] px-3 text-sm font-medium text-white hover:brightness-110"
      >
        <IconPlus size={18} stroke={2} />
        <span className="hidden sm:inline">Añadir</span>
      </motion.button>
      <button onClick={() => j.setAuxOpen(!j.auxOpen)} aria-pressed={j.auxOpen} aria-label="Panel de contexto" className={`hidden h-9 w-9 place-items-center rounded-lg hover:bg-white/5 sm:grid ${j.auxOpen ? "bg-white/[0.07] text-foreground" : "text-muted-foreground"}`}>
        <IconLayoutSidebarRight size={18} />
      </button>
      <button onClick={() => navigate("/ajustes")} aria-label="Ajustes" className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-white/5">
        <IconSettings size={18} />
      </button>
      <button onClick={() => navigate("/ajustes")} aria-label="Perfil: Invitado" className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-white/5 text-muted-foreground">
        <IconUser size={16} />
      </button>
    </header>
  );
}

const Row = ({ k, v, warn }: { k: string; v: string; warn?: boolean }) => (
  <div className="flex items-baseline justify-between gap-3 border-b border-white/[0.06] pb-2">
    <dt className="text-xs text-muted-foreground">{k}</dt>
    <dd className={`text-right text-xs ${warn ? "text-amber-300/90" : ""}`}>{v}</dd>
  </div>
);
const Empty = ({ text }: { text: string }) => <p className="text-xs text-muted-foreground">{text}</p>;

function AuxPanel() {
  const j = useJarvis();
  const [tab, setTab] = useState<"contexto" | "archivos" | "actividad">("contexto");
  const tabs = [
    { id: "contexto", label: "Contexto" },
    { id: "archivos", label: "Archivos" },
    { id: "actividad", label: "Actividad" },
  ] as const;
  return (
    <AnimatePresence initial={false}>
      {j.auxOpen && (
        <motion.aside
          aria-label="Panel auxiliar"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 320, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ type: "spring", stiffness: 420, damping: 42 }}
          className="hidden shrink-0 overflow-hidden border-l border-white/[0.08] bg-[hsl(var(--sidebar-background))] sm:block"
        >
          <div className="flex h-full w-80 flex-col">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-2">
              <div role="tablist" className="flex">
                {tabs.map((t) => (
                  <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`relative px-3 py-3 text-xs ${tab === t.id ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                    {t.label}
                    {tab === t.id && <motion.span layoutId="jv-aux-tab" className="absolute inset-x-3 bottom-0 h-px bg-[hsl(var(--jv))]" />}
                  </button>
                ))}
              </div>
              <button onClick={() => j.setAuxOpen(false)} aria-label="Cerrar panel" className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-white/5"><IconX size={16} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 text-sm" role="tabpanel">
              {tab === "contexto" && (
                <div className="space-y-4">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">Qué ve Jarvis ahora</p>
                  <dl className="space-y-3">
                    <Row k="Estado" v={STATE_LABEL[j.state]} />
                    <Row k="Archivos adjuntos" v={String(j.attachments.length)} />
                    <Row k="Mensajes en la sesión" v={String(j.messages.filter((m) => m.from === "tu").length)} />
                    <Row k="Modelo de IA" v="Pendiente de backend" warn />
                    <Row k="Memoria y contexto largo" v="Pendiente de backend" warn />
                  </dl>
                </div>
              )}
              {tab === "archivos" &&
                (j.attachments.length === 0 ? (
                  <Empty text="Sin archivos. Usa Añadir para seleccionar alguno." />
                ) : (
                  <ul className="space-y-2">
                    {j.attachments.map((a) => (
                      <li key={a.id} className="rounded-lg border border-white/10 p-2.5">
                        <p className="truncate text-sm">{a.name}</p>
                        <p className="text-xs text-muted-foreground">{a.format} · {formatBytes(a.size)} · sin subir</p>
                      </li>
                    ))}
                  </ul>
                ))}
              {tab === "actividad" &&
                (j.log.length === 0 ? (
                  <Empty text="Todavía no hay actividad en esta sesión." />
                ) : (
                  <ol className="space-y-3">
                    {j.log.map((e) => (
                      <li key={e.id} className="flex gap-3 text-xs">
                        <span className="w-10 shrink-0 tabular-nums text-muted-foreground">{e.at}</span>
                        <span>{e.text}</span>
                      </li>
                    ))}
                  </ol>
                ))}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function PlusModal() {
  const j = useJarvis();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<"menu" | "files">("menu");
  const open = j.modal === "plus";
  useEffect(() => { if (open) setView("menu"); }, [open]);
  const close = () => j.setModal(null);
  const go = (to: string) => { close(); navigate(to); };

  const options = [
    { icon: IconUpload, title: "Adjuntar archivos", desc: "Selecciona archivos o un ZIP. Verás una vista previa antes de cualquier acción.", run: () => fileRef.current?.click() },
    { icon: IconPlug, title: "Conectores", desc: "Revisa, añade o administra servicios externos.", run: () => go("/conectores") },
    { icon: IconPuzzle, title: "Skills", desc: "Añade, importa o administra habilidades.", run: () => go("/skills") },
    { icon: IconFolder, title: "Nuevo proyecto", desc: "Crea un espacio de trabajo para una tarea.", run: () => j.setModal("project") },
  ];

  return (
    <Modal open={open} onClose={close} title="Añadir" layoutId="jv-modal" wide>
      <input
        ref={fileRef} type="file" multiple className="sr-only" tabIndex={-1} aria-label="Seleccionar archivos"
        onChange={async (e) => {
          const files = e.target.files;
          if (files?.length) { await j.addFiles(files); setView("files"); }
          e.target.value = "";
        }}
      />
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold">{view === "menu" ? "Añadir a Jarvis" : "Archivos seleccionados"}</h2>
        <button onClick={close} aria-label="Cerrar" className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-white/5"><IconX size={16} /></button>
      </div>
      {view === "menu" ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {options.map((o, i) => (
            <motion.li key={o.title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.04, duration: 0.25 }}>
              <button onClick={o.run} className="flex h-full w-full flex-col gap-1.5 rounded-xl border border-white/10 p-3.5 text-left transition-colors hover:border-[hsl(var(--jv)/0.6)] hover:bg-white/[0.04]">
                <o.icon size={20} className="text-[hsl(var(--jv))]" stroke={1.6} />
                <span className="text-sm font-medium">{o.title}</span>
                <span className="text-xs text-muted-foreground">{o.desc}</span>
              </button>
            </motion.li>
          ))}
        </ul>
      ) : (
        <div className="space-y-3">
          {j.attachments.slice(0, 6).map((a) => (
            <div key={a.id} className="rounded-xl border border-white/10 p-3">
              <div className="flex items-center gap-3">
                {a.isZip ? <IconFileZip size={20} className="text-[hsl(var(--jv))]" /> : <IconArchive size={20} className="text-muted-foreground" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{a.name}</p>
                  <p className="text-xs text-muted-foreground">{a.format} · {formatBytes(a.size)} · <span className="text-amber-300/90">Seleccionado, sin subir (backend no conectado)</span></p>
                </div>
              </div>
              {a.isZip && <ZipPreview a={a} />}
            </div>
          ))}
          <div className="flex justify-between pt-1">
            <button onClick={() => setView("menu")} className="rounded-lg px-3 py-1.5 text-sm text-muted-foreground hover:bg-white/5">Volver</button>
            <button onClick={() => go("/archivos")} className="rounded-lg border border-white/10 px-3 py-1.5 text-sm hover:bg-white/5">Ver en Archivos</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

export function ZipPreview({ a }: { a: Attachment }) {
  if (a.zipError) return <p className="mt-3 text-xs text-red-300">No se pudo leer el índice del ZIP. Puede estar dañado o usar un formato no compatible.</p>;
  if (!a.entries) return null;
  const risky = a.entries.filter((e) => e.risky).length;
  return (
    <div className="mt-3 space-y-2">
      <p className="text-xs text-muted-foreground">Vista previa: {a.entries.length} entradas (solo el índice; nada se extrae ni se ejecuta)</p>
      <ul className="max-h-40 overflow-y-auto rounded-lg border border-white/[0.08] bg-black/30 p-2 font-mono text-[11px] leading-5">
        {a.entries.slice(0, 80).map((e, i) => (
          <li key={i} className="flex justify-between gap-3">
            <span className={`truncate ${e.risky ? "text-amber-300" : ""}`}>{e.name}</span>
            <span className="shrink-0 text-muted-foreground">{formatBytes(e.size)}</span>
          </li>
        ))}
        {a.entries.length > 80 && <li className="text-muted-foreground">… y {a.entries.length - 80} más</li>}
      </ul>
      {risky > 0 && (
        <p className="flex items-start gap-2 text-xs text-amber-300"><IconAlertTriangle size={14} className="mt-0.5 shrink-0" />{risky} archivo(s) parecen ejecutables o scripts. Jarvis nunca los ejecutará automáticamente.</p>
      )}
      <div className="flex items-center gap-3">
        <button disabled className="cursor-not-allowed rounded-lg bg-white/10 px-3 py-1.5 text-xs text-muted-foreground">Confirmar extracción</button>
        <span className="text-xs text-muted-foreground">Requiere backend: pendiente.</span>
      </div>
    </div>
  );
}

function ProjectModal() {
  const j = useJarvis();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const create = useActionMutation("create-project");
  const open = j.modal === "project";
  useEffect(() => { if (open) { setName(""); setDesc(""); } }, [open]);
  const close = () => j.setModal(null);
  return (
    <Modal open={open} onClose={close} title="Nuevo proyecto">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          create.mutate({ name, description: desc }, { onSuccess: () => { j.pushLog(`Proyecto creado: ${name.trim()}`); close(); } });
        }}
        className="space-y-3"
      >
        <h2 className="text-base font-semibold">Nuevo proyecto</h2>
        <label className="block text-xs text-muted-foreground">Nombre
          <input value={name} onChange={(e) => setName(e.target.value)} required className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-foreground" />
        </label>
        <label className="block text-xs text-muted-foreground">Descripción
          <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={3} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-foreground" />
        </label>
        {create.isError && <p className="text-xs text-red-300">No se pudo crear el proyecto.</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={close} className="rounded-lg px-3 py-1.5 text-sm text-muted-foreground hover:bg-white/5">Cancelar</button>
          <button type="submit" disabled={create.isPending} className="rounded-lg bg-[hsl(var(--jv))] px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60">Crear</button>
        </div>
      </form>
    </Modal>
  );
}

function Intro() {
  const j = useJarvis();
  const open = j.introSeen === false;
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    btn.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") j.dismissIntro(); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [open, j]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog" aria-modal="true" aria-label="Presentación de Jarvis"
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[hsl(240_6%_5%)]"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.35 } }}
        >
          <Ribbon state="respondiendo" frozen={j.frozen} className="absolute inset-0 h-full w-full opacity-90" />
          <div className="relative z-10 px-6 text-center">
            <motion.h1 initial={{ opacity: 0, y: 14, letterSpacing: "0.1em" }} animate={{ opacity: 1, y: 0, letterSpacing: "0.38em" }} transition={{ duration: 0.9, delay: 0.2, ease: [0, 0.71, 0.2, 1.01] }} className="text-4xl font-semibold sm:text-6xl">
              JARVIS
            </motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6, duration: 0.6 }} className="mt-4 text-base text-muted-foreground sm:text-lg">
              Atento a lo que sigue.
            </motion.p>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="mt-8 flex justify-center gap-3">
              <button ref={btn} onClick={j.dismissIntro} className="rounded-xl bg-[hsl(var(--jv))] px-5 py-2.5 text-sm font-medium text-white hover:brightness-110">Entrar</button>
              <button onClick={j.dismissIntro} className="rounded-xl border border-white/15 px-5 py-2.5 text-sm text-muted-foreground hover:bg-white/5">Omitir</button>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
