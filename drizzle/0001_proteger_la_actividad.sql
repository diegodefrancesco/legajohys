-- Una entrada del registro de actividad no se cambia ni se borra, tampoco directo en la base.
-- Hay tres excepciones, y cada una cambia solo lo suyo:
--   1. La línea de un bloqueo suma intentos y mueve la última hora.
--   2. A los 12 meses se borran la IP, el navegador y el sistema, salvo en las firmas, y queda
--      la fecha en que se hizo.
--   3. Volver al estado inicial vacía la tabla entera, y pide permiso para esa sola operación.
-- Sumar una columna vacía no necesita nada. Un cambio que tenga que tocar entradas viejas tiene
-- que apagar los dos disparadores a propósito, y volver a prenderlos en el mismo cambio.
CREATE FUNCTION "proteger_actividad"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
	permitida record;
BEGIN
	IF TG_OP = 'TRUNCATE' THEN
		IF current_setting('legajohys.vaciar_actividad', true) = 'si' THEN
			RETURN NULL;
		END IF;
	ELSIF TG_OP = 'UPDATE' THEN
		permitida := OLD;
		IF NEW.intentos > OLD.intentos AND NEW.ultimo_intento >= OLD.ultimo_intento THEN
			permitida.intentos := NEW.intentos;
			permitida.ultimo_intento := NEW.ultimo_intento;
			IF NEW IS NOT DISTINCT FROM permitida THEN
				RETURN NEW;
			END IF;
		ELSIF OLD.cuando < now() - interval '12 months'
			AND NOT OLD.es_firma
			AND OLD.limpiada_el IS NULL
			AND NEW.limpiada_el = now()
			AND (OLD.ip IS NOT NULL OR OLD.navegador IS NOT NULL OR OLD.sistema IS NOT NULL)
		THEN
			permitida.ip := NULL;
			permitida.navegador := NULL;
			permitida.sistema := NULL;
			permitida.limpiada_el := NEW.limpiada_el;
			IF NEW IS NOT DISTINCT FROM permitida THEN
				RETURN NEW;
			END IF;
		END IF;
	END IF;
	RAISE EXCEPTION 'Una entrada del registro de actividad no se puede cambiar ni borrar.'
		USING ERRCODE = 'restrict_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "actividad_sin_cambiar_ni_borrar" BEFORE UPDATE OR DELETE ON "actividad"
	FOR EACH ROW EXECUTE FUNCTION "proteger_actividad"();
--> statement-breakpoint
CREATE TRIGGER "actividad_sin_vaciar" BEFORE TRUNCATE ON "actividad"
	FOR EACH STATEMENT EXECUTE FUNCTION "proteger_actividad"();
