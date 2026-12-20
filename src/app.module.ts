import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { UserModule } from './user/user.module';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { EmailModule } from './email';
import { SpidiModule } from './spidi/spidi.module';
import { ProjectModule } from './project/project.module';

@Module({
  imports: [PrismaModule, AuthModule, AdminModule, EmailModule, UserModule, ProjectModule, SpidiModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
