CREATE TABLE "projects" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'activo' NOT NULL,
	"created_at" text DEFAULT now() NOT NULL
);

--> statement-breakpoint
INSERT INTO "projects" ("id","name","description","status","created_at") VALUES
('p-1','Informe trimestral','Resumen de ventas y hallazgos para la reunión del lunes.','activo','2026-12-01T10:00:00.000Z'),
('p-2','Migración de notas','Ordenar y etiquetar notas antiguas por tema.','activo','2026-11-20T10:00:00.000Z'),
('p-3','Rutina de mañana','Briefing diario: agenda, correo y prioridades.','pausado','2026-11-05T10:00:00.000Z');
