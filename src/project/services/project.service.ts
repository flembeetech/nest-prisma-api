import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Project } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProjectDto } from '../dto/create-project.dto';
import { UpdateProjectDto } from '../dto/update-project.dto';
import { generateApiKey, hashApiKey, normalizeOrigins } from '../utils/api-key.util';

/** Nunca se devuelve el hash de la key. */
export const toPublicProject = ({ apiKeyHash, ...rest }: Project) => rest;

@Injectable()
export class ProjectService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateProjectDto) {
    const { key, hash, prefix } = generateApiKey();
    try {
      const project = await this.prisma.project.create({
        data: {
          slug: dto.slug,
          code: dto.code,
          name: dto.name,
          agreementId: dto.agreementId,
          allowedReturnUrls: normalizeOrigins(dto.allowedReturnUrls),
          apiKeyHash: hash,
          apiKeyPrefix: prefix,
        },
      });
      return { ...toPublicProject(project), apiKey: key }; // única vez que se ve en claro
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException('Ya existe un proyecto con ese slug o code');
      }
      throw e;
    }
  }

  async list() {
    const all = await this.prisma.project.findMany({ orderBy: { id: 'asc' } });
    return all.map(toPublicProject);
  }

  async findBySlug(slug: string): Promise<Project> {
    const p = await this.prisma.project.findUnique({ where: { slug } });
    if (!p) throw new NotFoundException('Proyecto no encontrado');
    return p;
  }

  async get(slug: string) {
    return toPublicProject(await this.findBySlug(slug));
  }

  async update(slug: string, dto: UpdateProjectDto) {
    await this.findBySlug(slug);
    const p = await this.prisma.project.update({
      where: { slug },
      data: {
        name: dto.name,
        agreementId: dto.agreementId,
        active: dto.active,
        allowedReturnUrls: dto.allowedReturnUrls ? normalizeOrigins(dto.allowedReturnUrls) : undefined,
      },
    });
    return toPublicProject(p);
  }

  /** La key anterior deja de funcionar al instante. */
  async rotateKey(slug: string) {
    await this.findBySlug(slug);
    const { key, hash, prefix } = generateApiKey();
    const p = await this.prisma.project.update({ where: { slug }, data: { apiKeyHash: hash, apiKeyPrefix: prefix } });
    return { ...toPublicProject(p), apiKey: key };
  }

  /** Para el guard: solo proyectos activos. */
  findActiveByApiKey(key: string): Promise<Project | null> {
    return this.prisma.project.findFirst({ where: { apiKeyHash: hashApiKey(key), active: true } });
  }

  /** Resumen para conciliar: cantidades por estado y bolívares acreditados. */
  async summary(slug: string, from?: string, to?: string) {
    const project = await this.findBySlug(slug);
    const createdAt: Prisma.DateTimeFilter = {};
    if (from) createdAt.gte = new Date(from);
    if (to) createdAt.lte = new Date(to);
    const where: Prisma.SpidiPaymentWhereInput = {
      projectId: project.id,
      ...(from || to ? { createdAt } : {}),
    };
    const [byStatus, accredited] = await Promise.all([
      this.prisma.spidiPayment.groupBy({
        by: ['status', 'currencyReference'],
        where,
        _count: { _all: true },
        _sum: { amountReference: true },
      }),
      this.prisma.spidiPayment.aggregate({
        where: { ...where, accredited: true },
        _count: { _all: true },
        _sum: { amountVesCredited: true },
      }),
    ]);
    return {
      project: { slug: project.slug, name: project.name },
      byStatus: byStatus.map((r) => ({
        status: r.status,
        currency: r.currencyReference,
        count: r._count._all,
        totalReference: r._sum.amountReference,
      })),
      accredited: { count: accredited._count._all, totalVesCredited: accredited._sum.amountVesCredited },
    };
  }
}
