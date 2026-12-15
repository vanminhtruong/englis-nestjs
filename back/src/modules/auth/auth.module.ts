import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { User } from '../../entities/user.entity';
import { Vocabulary } from '../../entities/vocabulary.entity';
import { PracticeHistory } from '../../entities/practice-history.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './services/auth.service';
import { AuthHashService } from './services/auth-hash.service';
import { AuthTokenService } from './services/auth-token.service';
import { UserRepository } from './repositories/user.repository';
import { JwtStrategy } from './strategies/jwt.strategy';
import { GoogleStrategy } from './strategies/google.strategy';
import { PasswordResetChallenge } from '../../entities/password-reset-challenge.entity';
import { PasswordResetService } from './services/password-reset.service';
import { PasswordResetMailService } from './services/password-reset-mail.service';
import { WebsocketModule } from '../websocket/websocket.module';
import { replicaJwtSecret } from '../replica-sync/replica-config';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Vocabulary, PracticeHistory, PasswordResetChallenge]),
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: replicaJwtSecret(configService.get<string>('JWT_SECRET') || 'your-secret-key-here'),
        signOptions: { expiresIn: '7d' },
      }),
      inject: [ConfigService],
    }),
    forwardRef(() => WebsocketModule),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthHashService,
    AuthTokenService,
    PasswordResetService,
    PasswordResetMailService,
    UserRepository,
    JwtStrategy,
    GoogleStrategy,
  ],
  exports: [AuthService, JwtStrategy, UserRepository],
})
export class AuthModule { }
