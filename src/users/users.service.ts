import {
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { HashingServiceProtocol } from '../auth/hash/hashing.service';
import { PayloadTokenDto } from '../auth/dto/payload-token.dto';
import * as path from 'node:path';
import * as fs from 'node:fs/promises';
import type {
  UserAvatarEntity,
  UserDetailEntity,
  UserEntity,
  UserSummaryEntity,
  UserUpdateEntity,
} from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private readonly hashingService: HashingServiceProtocol,
  ) {}

  async getAllUsers(): Promise<UserSummaryEntity[]> {
    try {
      return await this.prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
      });
    } catch (error) {
      throw new HttpException(
        'Erro ao buscar usuários',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getUserById(id: number): Promise<UserDetailEntity> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id },
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
          tasks: true,
        },
      });

      if (!user) {
        throw new NotFoundException('Usuário não encontrado');
      }

      return {
        ...user,
        tasks: user.tasks.map((task) => ({
          ...task,
          createdAt: task.createdAt ?? undefined,
        })),
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      throw new HttpException('Erro ao buscar usuário', HttpStatus.BAD_REQUEST);
    }
  }

  async createUser(
    userData: CreateUserDto,
  ): Promise<UserSummaryEntity> {
    try {
      const passwordHash = await this.hashingService.hash(userData.password);

      const newUser = await this.prisma.user.create({
        data: {
          name: userData.name,
          email: userData.email,
          passwordHash: passwordHash,
        },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
      });

      return newUser;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      throw new HttpException(
        'Erro ao cadastrar usuário',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  async updateUser(
    id: number,
    userData: UpdateUserDto,
    tokenPayload: PayloadTokenDto,
  ): Promise<UserUpdateEntity> {
    try {
      const existingUser = await this.prisma.user.findUnique({
        where: { id },
      });

      if (!existingUser)
        throw new HttpException('Usuário não encontrado', HttpStatus.NOT_FOUND);

      if (existingUser.id !== tokenPayload.sub)
        throw new HttpException('Acesso negado!', HttpStatus.FORBIDDEN);

      const userNewData: { name?: string; passwordHash?: string } = {
        name: userData.name ? userData.name : existingUser.name,
      };

      if (userData?.password) {
        const passwordHash = await this.hashingService.hash(userData?.password);
        userNewData['passwordHash'] = passwordHash;
      }

      const updatedUser = await this.prisma.user.update({
        where: { id: existingUser.id },
        data: {
          name: userNewData.name,
          passwordHash: userNewData?.passwordHash
            ? userNewData?.passwordHash
            : existingUser?.passwordHash,
        },
        select: {
          id: true,
          name: true,
          email: true,
        },
      });

      return updatedUser;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      throw new HttpException(
        'Erro ao atualizar usuário',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  async uploadAvatar(
    tokenPayload: PayloadTokenDto,
    file: Express.Multer.File,
  ): Promise<UserAvatarEntity> {
    try {
      const allowedMimeTypes: Record<string, string[]> = {
        jpg: ['image/jpeg', 'image/jpg'],
        jpeg: ['image/jpeg', 'image/jpg'],
        png: ['image/png'],
      };
      const fileExtension = path
        .extname(file.originalname)
        .toLocaleLowerCase()
        .substring(1);

      if (
        !allowedMimeTypes[fileExtension]?.includes(file.mimetype)
      ) {
        throw new HttpException(
          'Extensão e tipo MIME não correspondem',
          HttpStatus.BAD_REQUEST,
        );
      }

      const fileName = `${tokenPayload.sub}.${fileExtension}`;
      const fileLocale = path.resolve(process.cwd(), 'files', fileName); // cwd é o caminho da aplicação

      await fs.writeFile(fileLocale, file.buffer);

      const existingUser = await this.prisma.user.findUnique({
        where: { id: tokenPayload.sub },
      });

      if (!existingUser) {
        throw new HttpException(
          'Erro ao atualizar avatar do usuário',
          HttpStatus.BAD_REQUEST,
        );
      }

      const updatedUser = await this.prisma.user.update({
        where: {
          id: existingUser.id,
        },
        data: {
          avatar: fileName,
        },
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
        },
      });

      return updatedUser;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      throw new HttpException(
        'Erro ao atualizar avatar do usuário',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  async deleteUser(
    id: number,
    tokenPayload: PayloadTokenDto,
  ): Promise<{ message: string; user: { deletedUser: UserEntity } }> {
    try {
      const existingUser = await this.prisma.user.findUnique({
        where: { id },
      });

      if (!existingUser)
        throw new HttpException('Usuário não encontrado', HttpStatus.NOT_FOUND);

      if (existingUser.id !== tokenPayload.sub)
        throw new HttpException('Acesso negado!', HttpStatus.FORBIDDEN);

      const deletedUser = await this.prisma.user.delete({
        where: { id: existingUser.id },
      });

      return {
        message: 'Usuário excluído com sucesso!',
        user: { deletedUser },
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      throw new HttpException(
        'Erro ao excluir usuário',
        HttpStatus.BAD_REQUEST,
      );
    }
  }
}
