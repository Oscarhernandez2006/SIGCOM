import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientRecord } from '../clients/entities/client-record.entity';
import { Order } from '../orders/entities/order.entity';
import { UsersModule } from '../users/users.module';
import { PqrsController, PublicPqrsController } from './pqrs.controller';
import { Pqrs, PqrsAttachment } from './pqrs.entity';
import { PqrsService } from './pqrs.service';

@Module({
  imports: [
    HttpModule,
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 30 }]),
    TypeOrmModule.forFeature([Pqrs, PqrsAttachment, Order, ClientRecord]),
    UsersModule,
  ],
  controllers: [PqrsController, PublicPqrsController],
  providers: [PqrsService],
})
export class PqrsModule {}
