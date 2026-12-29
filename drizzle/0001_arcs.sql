CREATE TABLE "arc_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" integer NOT NULL,
	"arc_id" uuid,
	"saga_id" uuid,
	"score" real,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "arc_entries_target_chk" CHECK (("arc_entries"."arc_id" is null) <> ("arc_entries"."saga_id" is null)),
	CONSTRAINT "arc_entries_score_chk" CHECK ("arc_entries"."score" is null or ("arc_entries"."score" >= 0 and "arc_entries"."score" <= 10))
);
--> statement-breakpoint
CREATE TABLE "arc_maps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" integer NOT NULL,
	"anilist_media_id" integer NOT NULL,
	"title" text NOT NULL,
	"is_public" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "arc_segments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"arc_id" uuid NOT NULL,
	"anilist_media_id" integer NOT NULL,
	"ep_start" integer NOT NULL,
	"ep_end" integer,
	"position" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "arc_segments_range_chk" CHECK ("arc_segments"."ep_start" >= 1 and ("arc_segments"."ep_end" is null or "arc_segments"."ep_end" >= "arc_segments"."ep_start"))
);
--> statement-breakpoint
CREATE TABLE "arcs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"arc_map_id" uuid NOT NULL,
	"saga_id" uuid,
	"name" text NOT NULL,
	"position" integer NOT NULL,
	"synopsis" text
);
--> statement-breakpoint
CREATE TABLE "sagas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"arc_map_id" uuid NOT NULL,
	"name" text NOT NULL,
	"position" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "arc_entries" ADD CONSTRAINT "arc_entries_user_id_users_anilist_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("anilist_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arc_entries" ADD CONSTRAINT "arc_entries_arc_id_arcs_id_fk" FOREIGN KEY ("arc_id") REFERENCES "public"."arcs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arc_entries" ADD CONSTRAINT "arc_entries_saga_id_sagas_id_fk" FOREIGN KEY ("saga_id") REFERENCES "public"."sagas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arc_maps" ADD CONSTRAINT "arc_maps_owner_id_users_anilist_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("anilist_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arc_segments" ADD CONSTRAINT "arc_segments_arc_id_arcs_id_fk" FOREIGN KEY ("arc_id") REFERENCES "public"."arcs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arcs" ADD CONSTRAINT "arcs_arc_map_id_arc_maps_id_fk" FOREIGN KEY ("arc_map_id") REFERENCES "public"."arc_maps"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arcs" ADD CONSTRAINT "arcs_saga_id_sagas_id_fk" FOREIGN KEY ("saga_id") REFERENCES "public"."sagas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sagas" ADD CONSTRAINT "sagas_arc_map_id_arc_maps_id_fk" FOREIGN KEY ("arc_map_id") REFERENCES "public"."arc_maps"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "arc_entries_user_arc_idx" ON "arc_entries" USING btree ("user_id","arc_id");--> statement-breakpoint
CREATE UNIQUE INDEX "arc_entries_user_saga_idx" ON "arc_entries" USING btree ("user_id","saga_id");--> statement-breakpoint
CREATE UNIQUE INDEX "arc_maps_owner_media_idx" ON "arc_maps" USING btree ("owner_id","anilist_media_id");--> statement-breakpoint
CREATE INDEX "arc_segments_arc_idx" ON "arc_segments" USING btree ("arc_id");--> statement-breakpoint
CREATE INDEX "arc_segments_media_idx" ON "arc_segments" USING btree ("anilist_media_id");--> statement-breakpoint
CREATE INDEX "arcs_map_idx" ON "arcs" USING btree ("arc_map_id");--> statement-breakpoint
CREATE INDEX "sagas_map_idx" ON "sagas" USING btree ("arc_map_id");