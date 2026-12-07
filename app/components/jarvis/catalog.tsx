import { IconSearch, IconShieldLock, IconUpload } from "@tabler/icons-react";
import { motion } from "motion/react";
import { useMemo, useRef, useState } from "react";

import { PageHead } from "./views";

type Status = "disponible" | "conectando" | "conectado" | "requiere autorización" | "error" | "desconectado";

interface Item {
  id: string;
  name: string;
  desc: string;
  perms: string[];
  status: Status;
  note?: string;
}

const STATUS_STYLE: Record<Status, string> = {
  disponible: "border-white/15 text-muted-foreground",
  conectando: "border-amber-400/40 text-amber-300",
  conectado: "border-emerald-400/40 text-emerald-300",
  "requiere autorización": "border-[hsl(var(--jv)/0.5)] text-[hsl(var(--jv))]",
  error: "border-red-500/50 text-red-300",
  desconectado: "border-white/10 text-muted-foreground/70",
};

const CONNECTORS: Item[] = [
  { id: "cal", name: "Calendario", desc: "Lee eventos y propone horarios libres.", perms: ["Leer eventos", "Crear eventos"], status: "disponible" },
  { id: "mail", name: "Correo", desc: "Resume bandejas y redacta borradores.", perms: ["Leer correos", "Crear borradores"], status: "disponible" },
  { id: "drive", name: "Almacenamiento en la nube", desc: "Busca y abre documentos compartidos.", perms: ["Leer archivos"], status: "disponible" },
  { id: "git", name: "Repositorios de código", desc: "Revisa incidencias y cambios abiertos.", perms: ["Leer repositorios", "Comentar"], status: "disponible" },
  { id: "chat", name: "Mensajería de equipo", desc: "Lee canales y publica avisos.", perms: ["Leer canales", "Enviar mensajes"], status: "disponible" },
  { id: "notes", name: "Notas y wikis", desc: "Consulta y actualiza tu base de conocimiento.", perms: ["Leer páginas", "Editar páginas"], status: "disponible" },
  { id: "home", name: "Domótica", desc: "Controla luces, escenas y sensores.", perms: ["Leer dispositivos", "Ejecutar escenas"], status: "disponible" },
];

const SKILLS: Item[] = [
  { id: "sum", name: "Resumir documentos", desc: "Extrae puntos clave de textos largos.", perms: ["Leer archivos adjuntos"], status: "disponible" },
  { id: "mail", name: "Redactar correos", desc: "Propone borradores con tu tono.", perms: ["Leer contexto de la conversación"], status: "disponible" },
  { id: "sheet", name: "Analizar hojas de cálculo", desc: "Detecta tendencias y anomalías en tablas.", perms: ["Leer archivos adjuntos"], status: "disponible" },
  { id: "daily", name: "Briefing diario", desc: "Agenda, correo y prioridades en un solo parte.", perms: ["Calendario", "Correo"], status: "disponible" },
  { id: "research", name: "Investigación guiada", desc: "Reúne fuentes y las compara con citas.", perms: ["Acceso a la web"], status: "disponible" },
  { id: "code", name: "Revisión de código", desc: "Señala errores y mejoras en cambios.", perms: ["Leer repositorios"], status: "disponible" },
];

function Catalog({ kind, initial, title, intro }: { kind: "conectores" | "skills"; initial: Item[]; title: string; intro: string }) {
  const [items, setItems] = useState(initial);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Status | "todos">("todos");
  const fileRef = useRef<HTMLInputElement>(null);
  const list = useMemo(
    () => items.filter((i) => (filter === "todos" || i.status === filter) && (i.name + i.desc).toLowerCase().includes(q.toLowerCase())),
    [items, q, filter],
  );
  const act = (id: string) =>
    setItems((s) =>
      s.map((i) =>
        i.id === id
          ? { ...i, status: "requiere autorización", note: kind === "conectores" ? "La autorización aún no está conectada al backend. Nada se ha conectado." : "La instalación requiere backend. Nada se ha instalado." }
          : i,
      ),
    );
  const filters: (Status | "todos")[] = ["todos", "disponible", "conectado", "requiere autorización", "error", "desconectado"];

  return (
    <div className="mx-auto max-w-4xl p-5 sm:p-8">
      <PageHead title={title} sub={intro}>
        {kind === "skills" && (
          <>
            <input
              ref={fileRef} type="file" accept=".zip,.md,.json" className="sr-only" tabIndex={-1} aria-label="Importar skill"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setItems((s) => [{ id: crypto.randomUUID(), name: f.name.replace(/\.[^.]+$/, ""), desc: `Archivo local (${f.name}). No se inspeccionó ni se ejecutó.`, perms: ["Sin revisar"], status: "desconectado", note: "Importación pendiente: requiere backend para validar e instalar." }, ...s]);
                e.target.value = "";
              }}
            />
            <button onClick={() => fileRef.current?.click()} className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm hover:bg-white/5">
              <IconUpload size={16} /> Importar skill
            </button>
          </>
        )}
      </PageHead>
      <div className="relative mb-3">
        <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Buscar ${kind}`} aria-label={`Buscar ${kind}`} className="w-full rounded-lg border border-white/10 bg-black/30 py-2 pl-9 pr-3 text-sm" />
      </div>
      <div className="mb-5 flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por estado">
        {filters.map((f) => (
          <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={`rounded-full border px-3 py-1 text-xs capitalize ${filter === f ? "border-[hsl(var(--jv)/0.6)] bg-[hsl(var(--jv)/0.12)] text-foreground" : "border-white/10 text-muted-foreground hover:bg-white/5"}`}>{f}</button>
        ))}
      </div>
      {list.length === 0 && <p className="text-sm text-muted-foreground">Nada coincide con tu búsqueda o filtro.</p>}
      <ul className="divide-y divide-white/[0.07] rounded-xl border border-white/10">
        {list.map((i, n) => (
          <motion.li key={i.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(n, 8) * 0.03, duration: 0.25 }} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-medium">{i.name}</h3>
                <span className={`rounded-full border px-2 py-0.5 text-[11px] ${STATUS_STYLE[i.status]}`}>{i.status}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{i.desc}</p>
              <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                <IconShieldLock size={13} /> Permisos:
                {i.perms.map((p) => <span key={p} className="rounded bg-white/[0.06] px-1.5 py-0.5">{p}</span>)}
              </p>
              {i.note && <p className="mt-2 text-xs text-amber-300/90" role="status">{i.note}</p>}
            </div>
            <button onClick={() => act(i.id)} disabled={i.status === "requiere autorización"} className="shrink-0 rounded-lg border border-white/10 px-3 py-1.5 text-xs hover:bg-white/5 disabled:opacity-50">
              {kind === "conectores" ? "Conectar" : "Instalar"}
            </button>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

export const ConnectorsView = () => <Catalog kind="conectores" initial={CONNECTORS} title="Conectores" intro="Servicios externos que Jarvis podrá usar. Un conector solo aparece como conectado cuando el sistema lo confirme." />;
export const SkillsView = () => <Catalog kind="skills" initial={SKILLS} title="Skills" intro="Habilidades que amplían lo que Jarvis sabe hacer. Ninguna está instalada hasta que el backend lo confirme." />;
