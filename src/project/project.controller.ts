import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../auth/guards/admin.guard';
import { ProjectService } from './services/project.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';

/** Administración de proyectos (Delivera, Renti...). Solo administradores. */
@Controller('projects')
@ApiTags('projects')
@ApiBearerAuth()
@UseGuards(AdminGuard)
export class ProjectController {
  constructor(private readonly projects: ProjectService) {}

  @Post()
  create(@Body() dto: CreateProjectDto) {
    return this.projects.create(dto);
  }

  @Get()
  list() {
    return this.projects.list();
  }

  @Get(':slug')
  get(@Param('slug') slug: string) {
    return this.projects.get(slug);
  }

  @Patch(':slug')
  update(@Param('slug') slug: string, @Body() dto: UpdateProjectDto) {
    return this.projects.update(slug, dto);
  }

  @Post(':slug/rotate-key')
  rotateKey(@Param('slug') slug: string) {
    return this.projects.rotateKey(slug);
  }

  @Get(':slug/summary')
  summary(@Param('slug') slug: string, @Query('from') from?: string, @Query('to') to?: string) {
    return this.projects.summary(slug, from, to);
  }
}
