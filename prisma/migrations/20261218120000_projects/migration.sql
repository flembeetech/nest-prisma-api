-- Nota: projectId es obligatorio; esta migración asume SpidiPayment vacía (la tabla se creó en la migración anterior, aún sin uso).
-- AlterTable
ALTER TABLE "SpidiPayment" ADD COLUMN     "externalReference" TEXT,
ADD COLUMN     "projectId" INTEGER NOT NULL,
ADD COLUMN     "returnUrl" TEXT;

-- CreateTable
CREATE TABLE "Project" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "apiKeyHash" TEXT NOT NULL,
    "apiKeyPrefix" TEXT NOT NULL,
    "allowedReturnUrls" TEXT[],
    "agreementId" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpidiSetting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SpidiSetting_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "Project_slug_key" ON "Project"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Project_code_key" ON "Project"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Project_apiKeyHash_key" ON "Project"("apiKeyHash");

-- CreateIndex
CREATE INDEX "SpidiPayment_projectId_createdAt_idx" ON "SpidiPayment"("projectId", "createdAt");

-- CreateIndex
CREATE INDEX "SpidiPayment_projectId_externalReference_idx" ON "SpidiPayment"("projectId", "externalReference");

-- AddForeignKey
ALTER TABLE "SpidiPayment" ADD CONSTRAINT "SpidiPayment_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

