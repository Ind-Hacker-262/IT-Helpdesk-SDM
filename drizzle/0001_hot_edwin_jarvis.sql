ALTER TABLE "qr_identifiers" ADD COLUMN "qr_token" text NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "qr_identifiers_qr_token_uidx" ON "qr_identifiers" USING btree ("qr_token");