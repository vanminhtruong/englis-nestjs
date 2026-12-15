import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { VocabularyWebSocketGateway } from './websocket.gateway';
import { AuthModule } from '../auth/auth.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { replicaJwtSecret } from '../replica-sync/replica-config';

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: replicaJwtSecret(config.get<string>('JWT_SECRET') || 'your-secret-key-here'),
        signOptions: { expiresIn: '7d' },
      }),
    }),
    forwardRef(() => AuthModule),
  ],
  providers: [VocabularyWebSocketGateway],
  exports: [VocabularyWebSocketGateway],
})
export class WebsocketModule {}
