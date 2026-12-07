import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  findById(id: number): Promise<User | null> {
    return this.users.findOne({ where: { id } });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.users.findOne({ where: { email } });
  }

  /** Includes the password hash: use only where a password must be verified. */
  findByEmailWithPassword(email: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email })
      .getOne();
  }

  findByIdWithPassword(id: number): Promise<User | null> {
    return this.users
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id })
      .getOne();
  }

  async create(username: string, email: string, passwordHash: string): Promise<User> {
    const user = this.users.create({ username, email, password: passwordHash });
    return this.users.save(user);
  }

  /**
   * Stores a new password hash and bumps token_version in the same UPDATE, so every JWT issued
   * before this change stops being accepted at once. Returns the new token version.
   */
  async updatePasswordAndRevokeTokens(id: number, passwordHash: string): Promise<number> {
    await this.users
      .createQueryBuilder()
      .update(User)
      .set({ password: passwordHash, tokenVersion: () => 'token_version + 1' })
      .where('id = :id', { id })
      .execute();
    const user = await this.findById(id);
    return user?.tokenVersion ?? 0;
  }
}
