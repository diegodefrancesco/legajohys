select pg_sleep(0.5);
--> statement-breakpoint
alter table ejemplo add column detalle text;
--> statement-breakpoint
create table ejemplo_nuevo (id integer primary key);
