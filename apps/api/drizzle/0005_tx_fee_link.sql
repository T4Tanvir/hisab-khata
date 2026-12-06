ALTER TABLE "transactions" ADD COLUMN "source_transaction_id" text;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_source_transaction_id_transactions_id_fk" FOREIGN KEY ("source_transaction_id") REFERENCES "public"."transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tx_source_idx" ON "transactions" USING btree ("source_transaction_id");--> statement-breakpoint
-- Link fee rows created before this column existed: a transfer and its fee expense were
-- inserted in one database transaction, so they share user, wallet, date and created_at (now()).
UPDATE "transactions" AS fee
SET "source_transaction_id" = tr."id"
FROM "transactions" AS tr
WHERE fee."type" = 'expense'
  AND tr."type" = 'transfer'
  AND fee."source_transaction_id" IS NULL
  AND fee."user_id" = tr."user_id"
  AND fee."wallet_id" = tr."wallet_id"
  AND fee."occurred_on" = tr."occurred_on"
  AND fee."created_at" = tr."created_at";
