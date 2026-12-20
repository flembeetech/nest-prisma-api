-- CreateTable
CREATE TABLE "SpidiPayment" (
    "id" SERIAL NOT NULL,
    "sessionId" TEXT NOT NULL,
    "agreementId" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amountReference" DECIMAL(18,2) NOT NULL,
    "currencyReference" TEXT NOT NULL,
    "paymentUrl" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "paidAt" TIMESTAMP(3),
    "accredited" BOOLEAN NOT NULL DEFAULT false,
    "accreditedAt" TIMESTAMP(3),
    "amountVesCredited" DECIMAL(18,2),
    "bankReferenceId" TEXT,
    "accreditationFailedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SpidiPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpidiWebhookEvent" (
    "id" SERIAL NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "sessionId" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SpidiWebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SpidiPayment_sessionId_key" ON "SpidiPayment"("sessionId");
CREATE UNIQUE INDEX "SpidiPayment_identifier_key" ON "SpidiPayment"("identifier");
CREATE UNIQUE INDEX "SpidiWebhookEvent_idempotencyKey_key" ON "SpidiWebhookEvent"("idempotencyKey");
