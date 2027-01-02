CREATE TABLE "configuracion" (
	"unica" boolean PRIMARY KEY DEFAULT true NOT NULL,
	"consultora" text NOT NULL,
	CONSTRAINT "configuracion_una_sola" CHECK ("configuracion"."unica"),
	CONSTRAINT "configuracion_consultora" CHECK (char_length("configuracion"."consultora") between 1 and 100 and "configuracion"."consultora" = btrim("configuracion"."consultora"))
);
--> statement-breakpoint
CREATE TABLE "correos_de_prueba" (
	"id" uuid PRIMARY KEY NOT NULL,
	"cuando" timestamp with time zone NOT NULL,
	"para" text NOT NULL,
	"asunto" text NOT NULL,
	"texto" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "claves" (
	"id" uuid PRIMARY KEY NOT NULL,
	"usuario_id" uuid NOT NULL,
	"contrasena" text NOT NULL,
	"cuenta" uuid NOT NULL,
	"proveedor" text DEFAULT 'credential' NOT NULL,
	"creada" timestamp with time zone NOT NULL,
	"cambiada" timestamp with time zone NOT NULL,
	CONSTRAINT "claves_una_por_usuario" UNIQUE("usuario_id")
);
--> statement-breakpoint
CREATE TABLE "emergencias_usadas" (
	"id" uuid PRIMARY KEY NOT NULL,
	"clave" text NOT NULL,
	"cuando" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enlaces" (
	"id" uuid PRIMARY KEY NOT NULL,
	"huella" text NOT NULL,
	"usuario_id" uuid NOT NULL,
	"vence" timestamp with time zone NOT NULL,
	"creado" timestamp with time zone NOT NULL,
	"cambiado" timestamp with time zone NOT NULL,
	CONSTRAINT "enlaces_huella_sin_repetir" UNIQUE("huella"),
	CONSTRAINT "enlaces_uno_por_usuario" UNIQUE("usuario_id")
);
--> statement-breakpoint
CREATE TABLE "frenos" (
	"conexion" text PRIMARY KEY NOT NULL,
	"errores" integer NOT NULL,
	"ultimo" timestamp with time zone NOT NULL,
	"espera" timestamp with time zone,
	CONSTRAINT "frenos_errores" CHECK ("frenos"."errores" between 0 and 5)
);
--> statement-breakpoint
CREATE TABLE "intentos" (
	"pedido" uuid PRIMARY KEY NOT NULL,
	"sobre" text NOT NULL,
	"conexion" text,
	"cuando" timestamp with time zone NOT NULL,
	"estado" text NOT NULL,
	CONSTRAINT "intentos_estado" CHECK ("intentos"."estado" in ('probando', 'error', 'bien', 'enlace'))
);
--> statement-breakpoint
CREATE TABLE "lineas_de_intentos" (
	"sobre" text PRIMARY KEY NOT NULL,
	"linea" uuid NOT NULL,
	"intentos" integer NOT NULL,
	"vence" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sesiones" (
	"id" uuid PRIMARY KEY NOT NULL,
	"usuario_id" uuid NOT NULL,
	"token" text NOT NULL,
	"ip" "inet",
	"aparato" text,
	"ingreso" timestamp with time zone NOT NULL,
	"ultimo_uso" timestamp with time zone NOT NULL,
	"vence" timestamp with time zone NOT NULL,
	CONSTRAINT "sesiones_token_sin_repetir" UNIQUE("token"),
	CONSTRAINT "sesiones_vence" CHECK ("sesiones"."vence" <= "sesiones"."ingreso" + interval '720 hours')
);
--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" uuid PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"apellido" text NOT NULL,
	"correo" text NOT NULL,
	"rol" text NOT NULL,
	CONSTRAINT "usuarios_correo_sin_repetir" UNIQUE("correo"),
	CONSTRAINT "usuarios_nombre" CHECK (char_length("usuarios"."nombre") between 1 and 100 and "usuarios"."nombre" = btrim("usuarios"."nombre")),
	CONSTRAINT "usuarios_apellido" CHECK (char_length("usuarios"."apellido") between 1 and 100 and "usuarios"."apellido" = btrim("usuarios"."apellido")),
	CONSTRAINT "usuarios_correo" CHECK (char_length("usuarios"."correo") between 3 and 254 and "usuarios"."correo" = lower(btrim("usuarios"."correo"))),
	CONSTRAINT "usuarios_rol" CHECK ("usuarios"."rol" in ('propietario', 'colaborador'))
);
--> statement-breakpoint
ALTER TABLE "claves" ADD CONSTRAINT "claves_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enlaces" ADD CONSTRAINT "enlaces_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "enlaces_por_vencimiento" ON "enlaces" USING btree ("vence");--> statement-breakpoint
CREATE INDEX "frenos_por_ultimo" ON "frenos" USING btree ("ultimo");--> statement-breakpoint
CREATE INDEX "intentos_por_sobre" ON "intentos" USING btree ("sobre","cuando");--> statement-breakpoint
CREATE INDEX "intentos_por_conexion" ON "intentos" USING btree ("conexion","cuando");--> statement-breakpoint
CREATE INDEX "intentos_por_fecha" ON "intentos" USING btree ("cuando");--> statement-breakpoint
CREATE INDEX "lineas_de_intentos_por_vencimiento" ON "lineas_de_intentos" USING btree ("vence");--> statement-breakpoint
CREATE INDEX "sesiones_por_usuario" ON "sesiones" USING btree ("usuario_id");--> statement-breakpoint
CREATE INDEX "sesiones_por_vencimiento" ON "sesiones" USING btree ("vence");