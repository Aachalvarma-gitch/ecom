CREATE TABLE "customer" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"mobile" text NOT NULL,
	"address" text NOT NULL,
	"gender" text NOT NULL,
	"otp" text,
	"otp_expiry" timestamp,
	CONSTRAINT "customer_email_unique" UNIQUE("email"),
	CONSTRAINT "customer_mobile_unique" UNIQUE("mobile")
);
--> statement-breakpoint
CREATE TABLE "admin" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password" text NOT NULL,
	CONSTRAINT "admin_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "order" (
	"id" serial PRIMARY KEY NOT NULL,
	"status" text DEFAULT 'placed' NOT NULL,
	"customer_id" integer,
	"product_id" integer,
	"qty" integer DEFAULT 1 NOT NULL,
	"created_id" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "product" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"images" text NOT NULL,
	"price" integer NOT NULL,
	"size" text NOT NULL,
	"color" text NOT NULL,
	"gender" text NOT NULL,
	"stock" integer NOT NULL,
	"category" text NOT NULL,
	"material" text NOT NULL,
	"brand" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "order" ADD CONSTRAINT "order_customer_id_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customer"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order" ADD CONSTRAINT "order_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE no action ON UPDATE no action;