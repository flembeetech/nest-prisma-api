import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ProjectService } from '../services/project.service';

/** Identifica al proyecto por la cabecera x-api-key y lo deja en req.project. */
@Injectable()
export class ProjectApiKeyGuard implements CanActivate {
  constructor(private readonly projects: ProjectService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const key = req.headers['x-api-key'];
    if (!key || typeof key !== 'string') throw new UnauthorizedException('Falta la cabecera x-api-key');
    const project = await this.projects.findActiveByApiKey(key);
    if (!project) throw new UnauthorizedException('API key inválida');
    req.project = project;
    return true;
  }
}
