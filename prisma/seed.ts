import { PrismaClient } from '@prisma/client';
import { generateApiKey, normalizeOrigins } from '../src/project/utils/api-key.util';

const prisma = new PrismaClient();

async function main() {
  await prisma.status.createMany({
    data: [{ name: 'ACTIVE' }, { name: 'PENDING' }, { name: 'INACTIVE' }],
    skipDuplicates: true,
  });

  await prisma.role.createMany({
    data: [{ name: 'ADMIN' }, { name: 'CLIENT' }],
    skipDuplicates: true,
  });

  // Proyectos de Flembee. Orígenes permitidos opcionales: SEED_DELIVERA_URLS / SEED_RENTI_URLS
  // (separados por coma). Se pueden cambiar luego con PATCH /projects/:slug.
  const projects = [
    { slug: 'delivera', code: 'DLV', name: 'Delivera', urls: process.env.SEED_DELIVERA_URLS },
    { slug: 'renti', code: 'RNT', name: 'Renti', urls: process.env.SEED_RENTI_URLS },
  ];
  for (const p of projects) {
    if (await prisma.project.findUnique({ where: { slug: p.slug } })) {
      console.log(`Proyecto ${p.slug}: ya existe (no se toca; usa POST /projects/${p.slug}/rotate-key para una key nueva)`);
      continue;
    }
    const { key, hash, prefix } = generateApiKey();
    await prisma.project.create({
      data: {
        slug: p.slug,
        code: p.code,
        name: p.name,
        apiKeyHash: hash,
        apiKeyPrefix: prefix,
        allowedReturnUrls: normalizeOrigins((p.urls ?? '').split(',').map((u) => u.trim()).filter(Boolean)),
      },
    });
    // La key en claro solo se ve ahora: guárdala en el backend de ese proyecto.
    console.log(`Proyecto ${p.slug}: creado. API key (no se vuelve a mostrar): ${key}`);
  }
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
