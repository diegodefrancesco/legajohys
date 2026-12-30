alter table ejemplo add column detalle text;
--> statement-breakpoint
update ejemplo set nombre = $$pisado$$;
--> statement-breakpoint
alter table no_existe add column detalle text;
