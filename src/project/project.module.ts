import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaModule } from '../prisma/prisma.module';
import { AdminGuard } from '../auth/guards/admin.guard';
import { ProjectController } from './project.controller';
import { ProjectService } from './services/project.service';
import { ProjectApiKeyGuard } from './guards/project-api-key.guard';

@Module({
  imports: [PrismaModule, ConfigModule],
  controllers: [ProjectController],
  providers: [ProjectService, ProjectApiKeyGuard, AdminGuard, JwtService],
  exports: [ProjectService, ProjectApiKeyGuard],
})
export class ProjectModule {}
