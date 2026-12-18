import { join } from 'path';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import request = require('supertest');
import { DataSource } from 'typeorm';
import { User } from '../../../entities/user.entity';
import { PracticeHistory } from '../../../entities/practice-history.entity';
import { AddAccountMenuPins1797100000000 } from '../../../migrations/1797100000000-AddAccountMenuPins';
import { AuthController } from '../auth.controller';
import { UserRepository } from '../repositories/user.repository';
import { AuthService } from './auth.service';
import { AuthHashService } from './auth-hash.service';
import { AuthTokenService } from './auth-token.service';
import { PasswordResetService } from './password-reset.service';
import { JwtStrategy } from '../strategies/jwt.strategy';
import { VocabularyWebSocketGateway } from '../../websocket/websocket.gateway';

describe('Account menu pins', () => {
  it('adds a nullable column safely without overwriting saved or existing preferences', async () => {
    const db = await new DataSource({ type: 'better-sqlite3', database: ':memory:' }).initialize();
    const runner = db.createQueryRunner();
    try {
      await runner.query('CREATE TABLE users (id text PRIMARY KEY, theme text)');
      await runner.query('INSERT INTO users VALUES (?, ?)', ['old', 'dark']);
      const migration = new AddAccountMenuPins1797100000000();
      await migration.up(runner);
      expect(await runner.query('SELECT * FROM users')).toEqual([{ id: 'old', theme: 'dark', accountMenuPins: null }]);
      await runner.query('UPDATE users SET accountMenuPins = ? WHERE id = ?', [JSON.stringify(['profile', 'voiceSettings']), 'old']);
      await migration.up(runner);
      await migration.down();
      expect(await runner.query('SELECT * FROM users')).toEqual([{ id: 'old', theme: 'dark', accountMenuPins: '["profile","voiceSettings"]' }]);
    } finally {
      await runner.release();
      await db.destroy();
    }
  });

  it('authenticates, validates, persists two ordered pins, keeps preferences isolated and supports unpinning', async () => {
    const db = await new DataSource({
      type: 'better-sqlite3', database: ':memory:',
      entities: [join(__dirname, '../../../entities/*.entity.ts')], synchronize: true,
    }).initialize();
    let app: INestApplication | undefined;
    try {
      const users = new UserRepository(db.getRepository(User));
      const tokenService = new AuthTokenService(new JwtService({ secret: 'synthetic-account-menu-test-only' }));
      const service = new AuthService(users, new AuthHashService(), tokenService, {} as never, db.getRepository(PracticeHistory));
      const events = { emitProfileUpdated: jest.fn() };
      const module = await Test.createTestingModule({
        controllers: [AuthController],
        providers: [
          { provide: AuthService, useValue: service },
          { provide: AuthTokenService, useValue: tokenService },
          { provide: PasswordResetService, useValue: {} },
          { provide: VocabularyWebSocketGateway, useValue: events },
          { provide: UserRepository, useValue: users },
          { provide: ConfigService, useValue: new ConfigService({ JWT_SECRET: 'synthetic-account-menu-test-only' }) },
          JwtStrategy,
        ],
      }).compile();
      app = module.createNestApplication();
      app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
      await app.init();
      const http = request(app.getHttpServer());
      const credentials = { email: 'account-pin-one@example.invalid', password: 'Synthetic-Audit-12345', fullName: 'First' };
      const first = (await http.post('/auth/register').send(credentials).expect(201)).body;
      const second = (await http.post('/auth/register').send({ ...credentials, email: 'account-pin-two@example.invalid' }).expect(201)).body;
      expect(first.user.accountMenuPins).toBeNull();
      expect(second.user.accountMenuPins).toBeNull();
      const update = (payload: object) => http.put('/auth/profile').set('Authorization', 'Bearer ' + first.token).send(payload);
      const read = (token: string) => http.get('/auth/me').set('Authorization', 'Bearer ' + token);
      await http.put('/auth/profile').send({ accountMenuPins: ['profile'] }).expect(401);
      for (const invalid of [null, 'profile', {}, [5], ['unknown'], ['profile', 'profile'], ['vocabulary-audit', 'vocabulary-audit'], [null, 'unknown'], [null, 5], [null, null, null], ['profile', 'favorites', 'history']]) {
        await update({ accountMenuPins: invalid }).expect(400);
      }
      const pair = ['voiceSettings', 'history'];
      expect((await update({ accountMenuPins: ['voiceSettings'] }).expect(200)).body.accountMenuPins).toEqual(['voiceSettings']);
      expect((await update({ accountMenuPins: pair, id: second.user.id }).expect(200)).body.accountMenuPins).toEqual(pair);
      expect((await read(first.token).expect(200)).body.accountMenuPins).toEqual(pair);
      expect((await read(second.token).expect(200)).body.accountMenuPins).toBeNull();
      expect((await users.findById(first.user.id))?.accountMenuPins).toEqual(pair);
      expect(events.emitProfileUpdated).toHaveBeenLastCalledWith(first.user.id, expect.objectContaining({ accountMenuPins: pair }));
      expect((await http.post('/auth/login').send(credentials).expect(201)).body.user.accountMenuPins).toEqual(pair);
      expect((await update({ normalPatternEnabled: false, theme: 'dark' }).expect(200)).body.accountMenuPins).toEqual(pair);
      expect((await update({ accountMenuPins: ['favorites', 'history'] }).expect(200)).body.accountMenuPins).toEqual(['favorites', 'history']);
      expect((await update({ accountMenuPins: ['history', 'favorites'] }).expect(200)).body.accountMenuPins).toEqual(['history', 'favorites']);
      expect((await update({ accountMenuPins: [null, 'favorites'] }).expect(200)).body.accountMenuPins).toEqual([null, 'favorites']);
      expect((await read(first.token).expect(200)).body.accountMenuPins).toEqual([null, 'favorites']);
      expect((await http.post('/auth/login').send(credentials).expect(201)).body.user.accountMenuPins).toEqual([null, 'favorites']);
      expect((await users.findById(first.user.id))?.accountMenuPins).toEqual([null, 'favorites']);
      expect((await update({ accountMenuPins: [null, null] }).expect(200)).body.accountMenuPins).toEqual([null, null]);
      expect((await update({ accountMenuPins: ['history'] }).expect(200)).body.accountMenuPins).toEqual(['history']);
      const auditOnlyInSlotTwo = [null, 'vocabulary-audit'];
      expect((await update({ accountMenuPins: auditOnlyInSlotTwo }).expect(200)).body.accountMenuPins).toEqual(auditOnlyInSlotTwo);
      expect((await read(first.token).expect(200)).body.accountMenuPins).toEqual(auditOnlyInSlotTwo);
      const auditAndExisting = ['vocabulary-audit', 'history'];
      expect((await update({ accountMenuPins: auditAndExisting }).expect(200)).body.accountMenuPins).toEqual(auditAndExisting);
      expect((await http.post('/auth/login').send(credentials).expect(201)).body.user.accountMenuPins).toEqual(auditAndExisting);
      expect((await users.findById(first.user.id))?.accountMenuPins).toEqual(auditAndExisting);
      expect((await read(second.token).expect(200)).body.accountMenuPins).toBeNull();
      expect((await update({ accountMenuPins: [] }).expect(200)).body.accountMenuPins).toEqual([]);
      expect((await read(first.token).expect(200)).body.accountMenuPins).toEqual([]);
      expect((await users.findById(first.user.id))?.theme).toBe('dark');
    } finally {
      await app?.close();
      await db.destroy();
    }
  });
});
