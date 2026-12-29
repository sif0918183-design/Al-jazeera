-- CreateTable
CREATE TABLE "BrigadeRegistration" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "deviceHash" TEXT NOT NULL,
    "ipHash" TEXT,
    "userAgent" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "consentAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrigadeRegistration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrigadeDevice" (
    "deviceHash" TEXT NOT NULL,
    "submissions" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrigadeDevice_pkey" PRIMARY KEY ("deviceHash")
);

-- CreateIndex
CREATE UNIQUE INDEX "BrigadeRegistration_reference_key" ON "BrigadeRegistration"("reference");

-- CreateIndex
CREATE INDEX "BrigadeRegistration_deviceHash_createdAt_idx" ON "BrigadeRegistration"("deviceHash", "createdAt");

-- CreateIndex
CREATE INDEX "BrigadeRegistration_createdAt_idx" ON "BrigadeRegistration"("createdAt");

-- CreateIndex
CREATE INDEX "BrigadeRegistration_status_createdAt_idx" ON "BrigadeRegistration"("status", "createdAt");
