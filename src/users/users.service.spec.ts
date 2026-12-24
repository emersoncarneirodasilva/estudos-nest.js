// Testes Unitários e Teste ponta a ponta (e2e) - Tipos de testes
// AAA (Arrange Act Assert)
//  - Configuração do teste (Arrange)
//  - Algo que deseja fazer a ação (act)
//  - Conferir se ação foi esperada (Assert)

import { Test, TestingModule } from '@nestjs/testing';
import { HashingServiceProtocol } from '../auth/hash/hashing.service';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { HttpException, HttpStatus, NotFoundException } from '@nestjs/common';
import { UpdateUserDto } from './dto/update-user.dto';
import { PayloadTokenDto } from '../auth/dto/payload-token.dto';
import * as path from 'node:path';
import * as fs from 'node:fs/promises';

jest.mock('node:fs/promises', () => ({
  writeFile: jest.fn().mockResolvedValue(undefined),
}));

describe('UsersService', () => {
  let userService: UsersService;
  let prismaService: PrismaService;
  let hashingService: HashingServiceProtocol;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: {
            user: {
              // Lembrar que o nome do método é o do prisma,por isso create, findUnique
              create: jest.fn().mockResolvedValue({
                id: 1,
                name: 'Emerson Carneiro da Silva',
                email: 'mersiocarneiro87@gmail.com',
                createdAt: '2026-12-18',
              }),
              findMany: jest.fn(),
              findUnique: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
          },
        },
        {
          provide: HashingServiceProtocol,
          useValue: {
            hash: jest.fn(),
          },
        },
      ],
    }).compile();

    userService = module.get<UsersService>(UsersService);
    prismaService = module.get<PrismaService>(PrismaService);
    hashingService = module.get<HashingServiceProtocol>(HashingServiceProtocol);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be define service', () => {
    expect(userService).toBeDefined();
  });

  // Grupo de teste referente ao método getAllUsers
  describe('Get All Users', () => {
    // Teste para o método getAllUsers do UserService (Sucesso)
    it('should return all users', async () => {
      const mockUsers = [
        {
          id: 1,
          name: 'Emerson Carneiro da Silva',
          email: 'mersiocarneiro87@gmail.com',
          createdAt: new Date('2026-12-18'),
        },
        {
          id: 2,
          name: 'Raiane',
          email: 'raiane@email.com',
          createdAt: new Date('2026-12-19'),
        },
      ];

      jest
        .spyOn(prismaService.user, 'findMany')
        .mockResolvedValue(mockUsers as never);

      const result = await userService.getAllUsers();

      expect(prismaService.user.findMany).toHaveBeenCalledWith({
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
      });
      expect(result).toEqual(mockUsers);
    });

    // Teste para o método getAllUsers do UserService (Erro)
    it('should throw an internal server error if prisma findMany fails', async () => {
      jest
        .spyOn(prismaService.user, 'findMany')
        .mockRejectedValue(new Error('database error'));

      await expect(userService.getAllUsers()).rejects.toThrow(
        new HttpException(
          'Erro ao buscar usuários',
          HttpStatus.INTERNAL_SERVER_ERROR,
        ),
      );

      expect(prismaService.user.findMany).toHaveBeenCalledWith({
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
      });
    });
  });

  // Grupo de teste referente ao método createUser
  describe('Create User', () => {
    // Teste para o método createUser do UserService (Sucesso)
    it('should create a new user', async () => {
      const userData: CreateUserDto = {
        name: 'Emerson Carneiro da Silva',
        email: 'mersiocarneiro87@gmail.com',
        password: 'senhaMersio123',
      };

      jest.spyOn(hashingService, 'hash').mockResolvedValue('HASH_MOCK_EXAMPLO');

      const result = await userService.createUser(userData);

      expect(hashingService.hash).toHaveBeenCalled();

      expect(prismaService.user.create).toHaveBeenCalledWith({
        data: {
          name: userData.name,
          email: userData.email,
          passwordHash: 'HASH_MOCK_EXAMPLO',
        },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
      });

      expect(result).toEqual({
        id: 1,
        name: userData.name,
        email: userData.email,
        createdAt: '2026-12-18',
      });
    });

    // Teste para o método createUser do UserService (Erro)
    it('should throw error if prisma create fails', async () => {
      const userData: CreateUserDto = {
        name: 'Emerson Carneiro da Silva',
        email: 'mersiocarneiro87@gmail.com',
        password: 'senhaMersio123',
      };

      jest.spyOn(hashingService, 'hash').mockResolvedValue('HASH_MOCK_EXAMPLO');

      jest
        .spyOn(prismaService.user, 'create')
        .mockRejectedValue(new Error('database error'));

      await expect(userService.createUser(userData)).rejects.toThrow(
        new HttpException('Erro ao cadastrar usuário', HttpStatus.BAD_REQUEST),
      );

      expect(hashingService.hash).toHaveBeenCalledWith(userData.password);

      expect(prismaService.user.create).toHaveBeenCalledWith({
        data: {
          name: userData.name,
          email: userData.email,
          passwordHash: 'HASH_MOCK_EXAMPLO',
        },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
      });
    });
  });

  // Grupo de teste referente ao método getUserById
  describe('Get User By Id', () => {
    // Teste para o método getUserById do UserService (Sucesso)
    it('should return a user when found', async () => {
      const mockUser = {
        id: 1,
        name: 'Raiane',
        email: 'raiane@email.com',
        avatar: null,
        tasks: [],
        passwordHash: 'hash_example',
        active: true,
        createdAt: new Date(),
      };

      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(mockUser);

      const result = await userService.getUserById(1);

      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
          tasks: true,
        },
      });

      expect(result).toEqual(mockUser);
    });

    // Teste para o método getUserById do UserService (Erro)
    it('should throw error exception when user is not found', async () => {
      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(null);

      await expect(userService.getUserById(1)).rejects.toThrow(
        NotFoundException,
      );
      await expect(userService.getUserById(1)).rejects.toThrow(
        'Usuário não encontrado',
      );

      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
          tasks: true,
        },
      });
    });
  });

  // Grupo de teste referente ao método updateUser
  describe('Update User', () => {
    // Teste para o método updateUser do UserService (Erro) usuário não encontrado
    it('should throw exception when user is not found', async () => {
      const userData: UpdateUserDto = { name: 'Novo nome' };
      const tokenPayload: PayloadTokenDto = {
        sub: 1,
        email: 'mersiocarneiro87@gmail',
        iat: 123,
        exp: 321,
        aud: '',
        iss: '',
      };

      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(null);

      await expect(
        userService.updateUser(1, userData, tokenPayload),
      ).rejects.toThrow(
        new HttpException('Usuário não encontrado', HttpStatus.NOT_FOUND),
      );
    });

    // Teste para o método updateUser do UserService (Erro) usuário encontrado mas o id diferente do id vindo do token
    it('should throw FORBIDDEN exception when user is not authorized', async () => {
      const userData: UpdateUserDto = { name: 'Novo nome' };
      const tokenPayload: PayloadTokenDto = {
        sub: 5,
        email: 'mersiocarneiro87@gmail',
        iat: 123,
        exp: 321,
        aud: '',
        iss: '',
      };

      const mockUser = {
        id: 1,
        name: 'Emerson',
        email: 'mersiocarneiro87@gmail',
        avatar: null,
        tasks: [],
        passwordHash: 'hash_example',
        active: true,
        createdAt: new Date(),
      };

      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(mockUser);

      await expect(
        userService.updateUser(1, userData, tokenPayload),
      ).rejects.toThrow(
        new HttpException('Acesso negado!', HttpStatus.FORBIDDEN),
      );
    });

    // Teste para o método updateUser do UserService (Sucesso)
    it('should user update', async () => {
      const userData: UpdateUserDto = {
        name: 'Novo nome',
        password: 'Nova senha',
      };
      const tokenPayload: PayloadTokenDto = {
        sub: 1,
        email: 'mersiocarneiro87@gmail',
        iat: 123,
        exp: 321,
        aud: '',
        iss: '',
      };

      const mockUser = {
        id: 1,
        name: 'Emerson',
        email: 'mersiocarneiro87@gmail',
        avatar: null,
        passwordHash: 'hash_example',
        active: true,
        createdAt: new Date(),
      };

      const updateMockUser = {
        id: 1,
        name: 'Novo nome',
        email: 'mersiocarneiro87@gmail',
        avatar: null,
        passwordHash: 'new_hash_example',
        active: true,
        createdAt: new Date(),
      };

      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(mockUser);

      jest.spyOn(hashingService, 'hash').mockResolvedValue('new_hash_example');

      jest
        .spyOn(prismaService.user, 'update')
        .mockResolvedValue(updateMockUser);

      const result = await userService.updateUser(1, userData, tokenPayload);

      expect(hashingService.hash).toHaveBeenCalledWith(userData.password);

      expect(prismaService.user.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          name: userData.name,
          passwordHash: 'new_hash_example',
        },
        select: {
          id: true,
          name: true,
          email: true,
        },
      });

      expect(result).toEqual(updateMockUser);
    });
  });

  // Grupo de teste referente ao método uploadAvatar
  describe('Upload Avatar User', () => {
    // Teste para o método uploadAvatar do UserService (Erro) extensão da imagem não correspondente (jpeg, jpg, png)
    it('should reject unsupported image types', async () => {
      const tokenPayload: PayloadTokenDto = {
        sub: 1,
        email: 'mersiocarneiro87@gmail',
        iat: 123,
        exp: 321,
        aud: '',
        iss: '',
      };

      const file = {
        originalname: 'avatar.gif',
        mimetype: 'image/gif',
        buffer: Buffer.from(''),
      } as Express.Multer.File;

      await expect(
        userService.uploadAvatar(tokenPayload, file),
      ).rejects.toThrow(
        new HttpException(
          'Extensão e tipo MIME não correspondem',
          HttpStatus.BAD_REQUEST,
        ),
      );
    });

    // Teste para o método uploadAvatar do UserService (Erro) usuário não encontrado
    it('should throw NOT_FOUND when user is not found', async () => {
      const tokenPayload: PayloadTokenDto = {
        sub: 1,
        email: 'mersiocarneiro87@gmail',
        iat: 123,
        exp: 321,
        aud: '',
        iss: '',
      };

      const file = {
        originalname: 'avatar.png',
        mimetype: 'image/png',
        buffer: Buffer.from(''),
      } as Express.Multer.File;

      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(null);

      await expect(
        userService.uploadAvatar(tokenPayload, file),
      ).rejects.toThrow(
        new HttpException(
          'Erro ao atualizar avatar do usuário',
          HttpStatus.BAD_REQUEST,
        ),
      );
    });

    // Teste para o método uploadAvatar do UserService (Sucesso)
    it('should upload avatar and update successfully', async () => {
      const tokenPayload: PayloadTokenDto = {
        sub: 1,
        email: 'mersiocarneiro87@gmail',
        iat: 123,
        exp: 321,
        aud: '',
        iss: '',
      };

      const mockUser = {
        id: 1,
        name: 'Emerson',
        email: 'mersiocarneiro87@gmail',
        avatar: null,
        passwordHash: 'hash_example',
        active: true,
        createdAt: new Date(),
      };

      const updatedMockUser = {
        id: 1,
        name: 'Emerson',
        email: 'mersiocarneiro87@gmail',
        avatar: '1.png',
        passwordHash: 'hash_example',
        active: true,
        createdAt: new Date(),
      };

      const file = {
        originalname: 'avatar.png',
        mimetype: 'image/png',
        buffer: Buffer.from(''),
      } as Express.Multer.File;

      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(mockUser);

      jest
        .spyOn(prismaService.user, 'update')
        .mockResolvedValue(updatedMockUser);

      const result = await userService.uploadAvatar(tokenPayload, file);

      const fileLocale = path.resolve(process.cwd(), 'files', '1.png');

      expect(fs.writeFile).toHaveBeenCalledWith(fileLocale, file.buffer);
      expect(prismaService.user.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: { avatar: '1.png' },
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
        },
      });
      expect(result).toEqual(updatedMockUser);
    });

    // Teste para o método uploadAvatar do UserService (Erro) imagem falhar
    it('should throw error if file write fails', async () => {
      const tokenPayload: PayloadTokenDto = {
        sub: 1,
        email: 'mersiocarneiro87@gmail',
        iat: 123,
        exp: 321,
        aud: '',
        iss: '',
      };

      const mockUser = {
        id: 1,
        name: 'Emerson',
        email: 'mersiocarneiro87@gmail',
        avatar: null,
        passwordHash: 'hash_example',
        active: true,
        createdAt: new Date(),
      };

      const file = {
        originalname: 'avatar.png',
        mimetype: 'image/png',
        buffer: Buffer.from(''),
      } as Express.Multer.File;

      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(mockUser);

      jest
        .spyOn(fs, 'writeFile')
        .mockRejectedValue(new Error('File white error'));

      await expect(
        userService.uploadAvatar(tokenPayload, file),
      ).rejects.toThrow(
        new HttpException(
          'Erro ao atualizar avatar do usuário',
          HttpStatus.BAD_REQUEST,
        ),
      );
    });
  });

  // Grupo de teste referente ao método deleteUser
  describe('Delete User', () => {
    // Teste para o método deleteUser do UserService (Erro) usuário não encontrado
    it('should throw error when user is not found', async () => {
      const tokenPayload: PayloadTokenDto = {
        sub: 1,
        email: 'mersiocarneiro87@gmail',
        iat: 123,
        exp: 321,
        aud: '',
        iss: '',
      };

      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(null);

      await expect(userService.deleteUser(1, tokenPayload)).rejects.toThrow(
        new HttpException('Usuário não encontrado', HttpStatus.NOT_FOUND),
      );
    });

    // Teste para o método updateUser do UserService (Erro) usuário encontrado mas o id diferente do id vindo do token
    it('should throw FORBIDDEN when user is not authorized', async () => {
      const tokenPayload: PayloadTokenDto = {
        sub: 5,
        email: 'mersiocarneiro87@gmail',
        iat: 123,
        exp: 321,
        aud: '',
        iss: '',
      };

      const mockUser = {
        id: 1,
        name: 'Emerson',
        email: 'mersiocarneiro87@gmail',
        avatar: null,
        passwordHash: 'hash_example',
        active: true,
        createdAt: new Date(),
      };

      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(mockUser);

      await expect(userService.deleteUser(1, tokenPayload)).rejects.toThrow(
        new HttpException('Acesso negado!', HttpStatus.FORBIDDEN),
      );

      expect(prismaService.user.delete).not.toHaveBeenCalled();
    });

    // Teste para o método deleteUser do UserService (Sucesso)
    it('should delete user', async () => {
      const tokenPayload: PayloadTokenDto = {
        sub: 1,
        email: 'mersiocarneiro87@gmail',
        iat: 123,
        exp: 321,
        aud: '',
        iss: '',
      };

      const mockUser = {
        id: 1,
        name: 'Emerson',
        email: 'mersiocarneiro87@gmail',
        avatar: null,
        passwordHash: 'hash_example',
        active: true,
        createdAt: new Date(),
      };

      jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(mockUser);

      jest.spyOn(prismaService.user, 'delete').mockResolvedValue(mockUser);

      const result = await userService.deleteUser(1, tokenPayload);

      expect(prismaService.user.delete).toHaveBeenCalledWith({
        where: { id: mockUser.id },
      });

      expect(result).toEqual({
        message: 'Usuário excluído com sucesso!',
        user: { deletedUser: mockUser },
      });
    });
  });
});
