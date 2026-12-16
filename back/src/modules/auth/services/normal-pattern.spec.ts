import { join } from 'path';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import request = require('supertest');
import { DataSource } from 'typeorm';
import { User } from '../../../entities/user.entity';
import { PracticeHistory } from '../../../entities/practice-history.entity';
import { AddNormalPatternPreference1797000000000 } from '../../../migrations/1797000000000-AddNormalPatternPreference';
import { AuthController } from '../auth.controller';
import { UserRepository } from '../repositories/user.repository';
import { AuthService } from './auth.service';
import { AuthHashService } from './auth-hash.service';
import { AuthTokenService } from './auth-token.service';
import { PasswordResetService } from './password-reset.service';
import { JwtStrategy } from '../strategies/jwt.strategy';
import { VocabularyWebSocketGateway } from '../../websocket/websocket.gateway';

describe('Normal background pattern preference', () => {
  it('migrates existing accounts to on without changing theme or seasonal settings, and is idempotent', async () => {
    const db = await new DataSource({ type: 'better-sqlite3', database: ':memory:' }).initialize();
    const runner = db.createQueryRunner();
    try {
      await runner.query('CREATE TABLE users (id text PRIMARY KEY, theme text, seasonalThemesEnabled boolean)');
      await runner.query('INSERT INTO users VALUES (?, ?, ?)', ['existing', 'dark', 1]);
      const migration = new AddNormalPatternPreference1797000000000();
      await migration.up(runner);
      await runner.query('UPDATE users SET normalPatternEnabled = 0 WHERE id = ?', ['existing']);
      await migration.up(runner);
      await runner.query('INSERT INTO users (id, theme, seasonalThemesEnabled) VALUES (?, ?, ?)', ['new', 'light', 0]);
      expect(await runner.query('SELECT * FROM users ORDER BY id')).toEqual([
        { id: 'existing', theme: 'dark', seasonalThemesEnabled: 1, normalPatternEnabled: 0 },
        { id: 'new', theme: 'light', seasonalThemesEnabled: 0, normalPatternEnabled: 1 },
      ]);
    } finally {
      await runner.release();
      await db.destroy();
    }
  });

  it('uses authenticated HTTP routes, persists per user, rejects invalid inputs and preserves holiday state', async () => {
    const db = await new DataSource({
      type: 'better-sqlite3', database: ':memory:',
      entities: [join(__dirname, '../../../entities/*.entity.ts')], synchronize: true,
    }).initialize();
    let app: INestApplication | undefined;
    try {
      const users = new UserRepository(db.getRepository(User));
      const tokenService = new AuthTokenService(new JwtService({ secret: 'synthetic-normal-pattern-test-only' }));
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
          { provide: ConfigService, useValue: new ConfigService({ JWT_SECRET: 'synthetic-normal-pattern-test-only' }) },
          JwtStrategy,
        ],
      }).compile();
      app = module.createNestApplication();
      app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
      await app.init();
      const http = request(app.getHttpServer());
      const firstCredentials = { email: 'first@example.invalid', password: 'synthetic-test-only', fullName: 'First' };
      const secondCredentials = { email: 'second@example.invalid', password: 'synthetic-test-only', fullName: 'Second' };
      const first = (await http.post('/auth/register').send(firstCredentials).expect(201)).body;
      const second = (await http.post('/auth/register').send(secondCredentials).expect(201)).body;
      expect(first.user.normalPatternEnabled).toBe(true);
      expect(second.user.normalPatternEnabled).toBe(true);
      const update = (payload: object) => http.put('/auth/profile').set('Authorization', 'Bearer ' + first.token).send(payload);
      const read = (token: string) => http.get('/auth/me').set('Authorization', 'Bearer ' + token);
      await http.put('/auth/profile').send({ normalPatternEnabled: false }).expect(401);
      for (const invalid of [null, 0, 1, 'false', {}, []]) await update({ normalPatternEnabled: invalid }).expect(400);
      await update({ seasonalThemesEnabled: true, normalPatternEnabled: false, theme: 'dark' }).expect(409);
      expect((await read(first.token).expect(200)).body).toMatchObject({ normalPatternEnabled: true, seasonalThemesEnabled: false, theme: 'light' });
      expect((await update({ normalPatternEnabled: false, id: second.user.id }).expect(200)).body).toMatchObject({ id: first.user.id, normalPatternEnabled: false, seasonalThemesEnabled: false });
      expect((await update({ theme: 'dark', seasonalThemesEnabled: true }).expect(200)).body).toMatchObject({ normalPatternEnabled: false, seasonalThemesEnabled: true, theme: 'dark' });
      const notificationCount = events.emitProfileUpdated.mock.calls.length;
      for (const normalPatternEnabled of [true, false]) {
        const rejected = await update({ normalPatternEnabled }).expect(409);
        expect(rejected.body.message).toBe('NORMAL_PATTERN_LOCKED');
      }
      expect(events.emitProfileUpdated).toHaveBeenCalledTimes(notificationCount);
      expect(events.emitProfileUpdated).toHaveBeenLastCalledWith(first.user.id, expect.objectContaining({ normalPatternEnabled: false, seasonalThemesEnabled: true }));
      expect((await read(second.token).expect(200)).body).toMatchObject({ normalPatternEnabled: true, seasonalThemesEnabled: false });
      expect((await read(first.token).expect(200)).body.normalPatternEnabled).toBe(false);
      const login = (await http.post('/auth/login').send({ email: firstCredentials.email, password: firstCredentials.password }).expect(201)).body;
      expect(login.user.normalPatternEnabled).toBe(false);
      expect((await update({ fullName: 'Renamed' }).expect(200)).body.normalPatternEnabled).toBe(false);
      expect((await update({ seasonalThemesEnabled: false }).expect(200)).body.normalPatternEnabled).toBe(false);
      expect((await update({ normalPatternEnabled: true }).expect(200)).body).toMatchObject({ normalPatternEnabled: true, seasonalThemesEnabled: false, theme: 'dark' });
      expect((await update({ seasonalThemesEnabled: true }).expect(200)).body.normalPatternEnabled).toBe(true);
      await update({ normalPatternEnabled: false }).expect(409);
      expect((await update({ seasonalThemesEnabled: false }).expect(200)).body.normalPatternEnabled).toBe(true);
      await update({ seasonalThemesEnabled: true }).expect(200);
      expect((await update({ seasonalThemesEnabled: false, normalPatternEnabled: true }).expect(200)).body).toMatchObject({ normalPatternEnabled: true, seasonalThemesEnabled: false });
      expect((await users.findById(first.user.id))?.normalPatternEnabled).toBe(true);
    } finally {
      await app?.close();
      await db.destroy();
    }
  });
});
