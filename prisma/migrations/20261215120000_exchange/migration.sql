-- CreateEnum
CREATE TYPE "ExchangeType" AS ENUM ('BUY', 'SELL');

-- AlterEnum
ALTER TYPE "Permission" ADD VALUE 'CREATE_EXCHANGES';
ALTER TYPE "Permission" ADD VALUE 'VIEW_EXCHANGES';
ALTER TYPE "Permission" ADD VALUE 'MANAGE_CURRENCIES';

-- AlterEnum
ALTER TYPE "AuditAction" ADD VALUE 'CURRENCY_CREATED';
ALTER TYPE "AuditAction" ADD VALUE 'CURRENCY_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE 'CURRENCY_DELETED';
ALTER TYPE "AuditAction" ADD VALUE 'EXCHANGE_BOUGHT';
ALTER TYPE "AuditAction" ADD VALUE 'EXCHANGE_SOLD';

-- CreateTable
CREATE TABLE "currency" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "units" INTEGER NOT NULL,
    "rate" INTEGER NOT NULL,
    "buyPercent" DOUBLE PRECISION NOT NULL,
    "sellPercent" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "currency_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exchange" (
    "id" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "type" "ExchangeType" NOT NULL,
    "value" INTEGER NOT NULL,
    "profit" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exchange_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exchange_line" (
    "id" TEXT NOT NULL,
    "exchangeId" TEXT NOT NULL,
    "currencyId" TEXT,
    "name" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "units" INTEGER NOT NULL,
    "rate" INTEGER NOT NULL,
    "percent" DOUBLE PRECISION NOT NULL,
    "value" INTEGER NOT NULL,

    CONSTRAINT "exchange_line_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "currency_name_key" ON "currency"("name");

-- CreateIndex
CREATE UNIQUE INDEX "exchange_number_key" ON "exchange"("number");

-- CreateIndex
CREATE INDEX "exchange_employeeId_idx" ON "exchange"("employeeId");

-- CreateIndex
CREATE INDEX "exchange_createdAt_idx" ON "exchange"("createdAt");

-- CreateIndex
CREATE INDEX "exchange_type_idx" ON "exchange"("type");

-- CreateIndex
CREATE INDEX "exchange_value_idx" ON "exchange"("value");

-- CreateIndex
CREATE INDEX "exchange_line_exchangeId_idx" ON "exchange_line"("exchangeId");

-- CreateIndex
CREATE INDEX "exchange_line_currencyId_idx" ON "exchange_line"("currencyId");

-- AddForeignKey
ALTER TABLE "exchange" ADD CONSTRAINT "exchange_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exchange_line" ADD CONSTRAINT "exchange_line_exchangeId_fkey" FOREIGN KEY ("exchangeId") REFERENCES "exchange"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exchange_line" ADD CONSTRAINT "exchange_line_currencyId_fkey" FOREIGN KEY ("currencyId") REFERENCES "currency"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Starting rates, client gets 50% and resale goes for 75%
INSERT INTO "currency" ("id", "name", "units", "rate", "buyPercent", "sellPercent", "updatedAt") VALUES
    (gen_random_uuid()::text, 'Szwedzka korona', 7000, 1000, 50, 75, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Pesos kubańskie', 11000, 1000, 50, 75, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Pesos meksykańskie', 7000, 1000, 50, 75, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Funt', 1000, 1000, 50, 75, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Rubel', 14000, 1000, 50, 75, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Yen', 14000, 1000, 50, 75, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Dolar kanadyjski', 4000, 1000, 50, 75, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Frank', 4000, 1000, 50, 75, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Euro', 1000, 1000, 50, 75, CURRENT_TIMESTAMP);
