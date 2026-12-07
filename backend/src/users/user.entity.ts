import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'users' })
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 50 })
  username: string;

  @Column({ length: 254, unique: true })
  email: string;

  /** bcrypt hash. `select: false` keeps it out of every query unless explicitly asked for. */
  @Column({ length: 255, select: false })
  password: string;

  @Column({ name: 'token_version', default: 0 })
  tokenVersion: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}

/** The only user shape ever sent to the client. */
export interface PublicUser {
  id: number;
  username: string;
  email: string;
}

export function toPublicUser(user: User): PublicUser {
  return { id: user.id, username: user.username, email: user.email };
}
