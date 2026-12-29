CREATE TABLE "reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" integer NOT NULL,
	"anilist_media_id" integer NOT NULL,
	"target_type" text NOT NULL,
	"saga_id" uuid,
	"arc_id" uuid,
	"target_name" text,
	"media_title" text NOT NULL,
	"media_cover_url" text,
	"title" text,
	"body" text DEFAULT '' NOT NULL,
	"score" real,
	"criteria" jsonb,
	"has_spoilers" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	CONSTRAINT "reviews_target_type_chk" CHECK ("reviews"."target_type" in ('anime', 'saga', 'arc')),
	CONSTRAINT "reviews_status_chk" CHECK ("reviews"."status" in ('draft', 'published')),
	CONSTRAINT "reviews_target_chk" CHECK (("reviews"."target_type" = 'anime' and "reviews"."arc_id" is null and "reviews"."saga_id" is null)
      or ("reviews"."target_type" = 'arc' and "reviews"."saga_id" is null)
      or ("reviews"."target_type" = 'saga' and "reviews"."arc_id" is null)),
	CONSTRAINT "reviews_score_chk" CHECK ("reviews"."score" is null or ("reviews"."score" >= 0 and "reviews"."score" <= 10))
);
--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_user_id_users_anilist_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("anilist_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_saga_id_sagas_id_fk" FOREIGN KEY ("saga_id") REFERENCES "public"."sagas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_arc_id_arcs_id_fk" FOREIGN KEY ("arc_id") REFERENCES "public"."arcs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "reviews_user_idx" ON "reviews" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "reviews_media_idx" ON "reviews" USING btree ("user_id","anilist_media_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reviews_user_anime_idx" ON "reviews" USING btree ("user_id","anilist_media_id") WHERE "reviews"."target_type" = 'anime';--> statement-breakpoint
CREATE UNIQUE INDEX "reviews_user_arc_idx" ON "reviews" USING btree ("user_id","arc_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reviews_user_saga_idx" ON "reviews" USING btree ("user_id","saga_id");