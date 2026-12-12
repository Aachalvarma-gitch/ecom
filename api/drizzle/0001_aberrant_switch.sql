ALTER TABLE "customer" ADD COLUMN "status" text DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "customer" ADD COLUMN "created_at" timestamp DEFAULT now();