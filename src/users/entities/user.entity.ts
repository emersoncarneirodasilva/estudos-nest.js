import type { TaskEntity } from '../../tasks/entities/task.entity';

export interface UserSummaryEntity {
  id: number;
  name: string;
  email: string;
  createdAt: Date | null;
}

export interface UserDetailEntity {
  id: number;
  name: string;
  email: string;
  avatar: string | null;
  tasks: TaskEntity[];
}

export interface UserUpdateEntity {
  id: number;
  name: string;
  email: string;
}

export interface UserAvatarEntity {
  id: number;
  name: string;
  email: string;
  avatar: string | null;
}

export interface UserEntity {
  id: number;
  name: string;
  passwordHash: string;
  email: string;
  active: boolean;
  createdAt: Date | null;
  avatar: string | null;
  tasks?: TaskEntity[];
}
