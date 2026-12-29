CREATE TABLE "custom_list_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"list_id" uuid NOT NULL,
	"anilist_media_id" integer NOT NULL,
	"position" integer NOT NULL,
	"note" text,
	"title" text NOT NULL,
	"cover_url" text,
	"cover_color" text,
	"format" text,
	"season_year" integer,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "custom_lists" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" integer NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"is_ranked" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "custom_list_items" ADD CONSTRAINT "custom_list_items_list_id_custom_lists_id_fk" FOREIGN KEY ("list_id") REFERENCES "public"."custom_lists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "custom_lists" ADD CONSTRAINT "custom_lists_owner_id_users_anilist_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("anilist_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "custom_list_items_list_media_idx" ON "custom_list_items" USING btree ("list_id","anilist_media_id");--> statement-breakpoint
CREATE INDEX "custom_list_items_list_pos_idx" ON "custom_list_items" USING btree ("list_id","position");--> statement-breakpoint
CREATE INDEX "custom_lists_owner_idx" ON "custom_lists" USING btree ("owner_id");