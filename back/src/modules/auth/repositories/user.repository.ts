import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, QueryFailedError, Repository } from 'typeorm';
import { cleanupUnusedUploads } from '../../../common/services/unused-upload';
import { runSqliteWrite } from '../../../common/sqlite-writer';
import { User } from '../../../entities/user.entity';

@Injectable()
export class UserRepository {
  constructor(
    @InjectRepository(User)
    private readonly repository: Repository<User>,
  ) { }

  async findByEmail(email: string): Promise<User | null> {
    const normalized = (email ?? '').trim().toLowerCase();
    if (!normalized) return null;
    // Email addresses are not case sensitive: "Minh@Gmail.com" is the same account.
    return this.repository
      .createQueryBuilder('user')
      .where('LOWER(user.email) = :email', { email: normalized })
      .getOne();
  }

  async findById(id: string): Promise<User | null> {
    return this.repository.findOne({ where: { id } });
  }

  async findByIdWithRelations(id: string): Promise<User | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['vocabularies', 'practiceHistories', 'practiceHistories.vocabulary'],
    });
  }

  async create(userData: Partial<User>): Promise<User> {
    const email = typeof userData.email === 'string' ? userData.email.trim().toLowerCase() : userData.email;
    const user = this.repository.create({ ...userData, email });
    return runSqliteWrite(this.repository.manager.connection, async () => {
      try {
        return await this.repository.save(user);
      } catch (error) {
        if (error instanceof QueryFailedError &&
            error.driverError?.code === 'SQLITE_CONSTRAINT_UNIQUE' &&
            error.driverError?.message?.includes('users.email')) {
          throw new ConflictException('Email already exists');
        }
        throw error;
      }
    });
  }

  async update(id: string, userData: Partial<User>): Promise<User | null> {
    const previous = userData.avatar !== undefined ? await this.findById(id) : null;
    if (userData.normalPatternEnabled !== undefined) {
      if (userData.seasonalThemesEnabled === true) {
        throw new ConflictException('NORMAL_PATTERN_LOCKED');
      }
      // Apply the guard in the UPDATE itself so concurrent profile requests
      // cannot change the saved preference after seasonal mode is enabled.
      const criteria = userData.seasonalThemesEnabled === false ? { id } : { id, seasonalThemesEnabled: false };
      const result = await this.repository.update(criteria, userData);
      if (result.affected === 0) {
        if (await this.findById(id)) throw new ConflictException('NORMAL_PATTERN_LOCKED');
        return null;
      }
    } else {
      await this.repository.update(id, userData);
    }
    const saved = await this.findById(id);
    if (previous && saved && previous.avatar !== saved.avatar) {
      await cleanupUnusedUploads(this.repository.manager, [previous.avatar]);
    }
    return saved;
  }

  async replacePassword(id: string, previous: string, password: string): Promise<boolean> {
    const result = await this.repository.update({ id, password: previous }, { password });
    return result.affected === 1;
  }

  async saveVoicePreferences(id:string,key:string,group:string,previousKey:string,previousGroup:string):Promise<void> {
    await this.repository.manager.query(
      'UPDATE users SET preferredVoiceKey=?, preferredVoicesByLanguage=json_set(json_insert(CASE WHEN json_valid(preferredVoicesByLanguage) THEN preferredVoicesByLanguage ELSE ? END,?,?),?,?), updatedAt=CURRENT_TIMESTAMP WHERE id=?',
      [key,'{}','$.'+previousGroup,previousKey,'$.'+group,key,id],
    );
  }

  async findAll(): Promise<User[]> {
    return this.repository.find();
  }

  async incrementTotalWords(id: string, manager?: EntityManager): Promise<void> {
    await (manager?.getRepository(User) ?? this.repository).increment({ id }, 'totalWords', 1);
  }

  async decrementTotalWords(id: string, manager?: EntityManager): Promise<void> {
    await (manager?.getRepository(User) ?? this.repository).decrement({ id }, 'totalWords', 1);
  }

  async recalculateTotalWords(id: string): Promise<void> {
    // Count only this user's rows. The previous query also selected from the
    // users table, so the result was multiplied by the number of registered users.
    const rows: Array<{ count: number | string }> = await this.repository.manager.query(
      'SELECT COUNT(*) AS count FROM vocabularies WHERE userId = ?',
      [id],
    );
    const totalWords = parseInt(String(rows[0]?.count ?? 0), 10) || 0;

    await this.repository.update(id, { totalWords });
  }
}
