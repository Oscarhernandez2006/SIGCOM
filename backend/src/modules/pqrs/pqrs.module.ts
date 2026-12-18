import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientRecord } from '../clients/entities/client-record.entity';
import { Order } from '../orders/entities/order.entity';
import { UsersModule } from '../users/users.module';
import { PqrsController } from './pqrs.controller';
import { Pqrs, PqrsAttachment } from './pqrs.entity';
import { PqrsService } from './pqrs.service';

@Module({
  imports: [
    HttpModule,
    TypeOrmModule.forFeature([Pqrs, PqrsAttachment, Order, ClientRecord]),
    UsersModule,
  ],
  controllers: [PqrsController],
  providers: [PqrsService],
})
export class PqrsModule {}
