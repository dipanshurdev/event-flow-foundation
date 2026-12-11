-- CreateTable
CREATE TABLE "OrganizationSession" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "tokenHash" CHAR(64) NOT NULL,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrganizationSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OrganizationSession_tokenHash_key" ON "OrganizationSession"("tokenHash");

-- CreateIndex
CREATE INDEX "OrganizationSession_organizationId_expiresAt_idx" ON "OrganizationSession"("organizationId", "expiresAt");

-- CreateIndex
CREATE INDEX "OrganizationSession_expiresAt_idx" ON "OrganizationSession"("expiresAt");

-- AddForeignKey
ALTER TABLE "OrganizationSession" ADD CONSTRAINT "OrganizationSession_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
