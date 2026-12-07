CREATE TABLE "known_ips" (
	"user_id" text NOT NULL,
	"ip_hash" text NOT NULL,
	"last_seen" timestamp with time zone NOT NULL,
	CONSTRAINT "known_ips_user_id_ip_hash_pk" PRIMARY KEY("user_id","ip_hash")
);
--> statement-breakpoint
ALTER TABLE "known_ips" ADD CONSTRAINT "known_ips_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;