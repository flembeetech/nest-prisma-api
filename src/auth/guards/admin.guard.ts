import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

/** Exige el JWT del login (Authorization: Bearer ...) con isAdmin = true. */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly config: ConfigService) {}

  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    const [type, token] = String(req.headers.authorization ?? '').split(' ');
    if (type !== 'Bearer' || !token) throw new UnauthorizedException('Falta el token de administrador');
    let payload: { isAdmin?: boolean };
    try {
      payload = this.jwt.verify(token, { secret: this.config.get<string>('JWT_ACCESS_TOKEN_SECRET') });
    } catch {
      throw new UnauthorizedException('Token inválido o vencido');
    }
    if (payload.isAdmin !== true) throw new ForbiddenException('Se requiere rol de administrador');
    return true;
  }
}
