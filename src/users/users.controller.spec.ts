import { PayloadTokenDto } from '../auth/dto/payload-token.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('Users Contoller', () => {
  let controller: UsersController;

  const usersServiceMock = {
    getAllUsers: jest.fn(),
    getUserById: jest.fn(),
    createUser: jest.fn(),
    updateUser: jest.fn(),
    uploadAvatar: jest.fn(),
    deleteUser: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new UsersController(
      usersServiceMock as unknown as UsersService,
    );
  });

  // Teste para o método getAllUsers do UserController (Sucesso)
  it('should get all users', async () => {
    const mockUsers = [
      {
        id: 1,
        name: 'Emerson',
        email: 'mersiocarneiro87@gmail.com',
        createdAt: new Date('2026-12-18'),
      },
      {
        id: 2,
        name: 'Raiane',
        email: 'raiane@email.com',
        createdAt: new Date('2026-12-18'),
      },
    ];

    usersServiceMock.getAllUsers.mockResolvedValue(mockUsers);

    const result = await controller.getAllUsers();

    expect(usersServiceMock.getAllUsers).toHaveBeenCalledTimes(1);
    expect(result).toEqual(mockUsers);
  });

  // Teste para o método getUserById do UserController (Sucesso)
  it('should get user by id', async () => {
    const userId = 1;

    await controller.getUserById(userId);

    expect(usersServiceMock.getUserById).toHaveBeenCalledWith(userId);
  });

  // Teste para o método createUser do UserController (Sucesso)
  it('should create a new user', async () => {
    const userData: CreateUserDto = {
      name: 'Emerson',
      email: 'mersiocarneiro87@gmail.com',
      password: 'senhaMersio123',
    };

    await controller.createUser(userData);

    expect(usersServiceMock.createUser).toHaveBeenCalledWith(userData);

    // Opcional (outra versão):
    // const userData: CreateUserDto = {
    //   name: 'Emerson',
    //   email: 'mersiocarneiro87@gmail.com',
    //   password: 'senhaMersio123',
    // };

    // const mockUser = {
    //   id: 1,
    //   name: 'Emerson',
    //   email: 'mersiocarneiro87@gmail.com',
    // };

    // usersServiceMock.createUser.mockResolvedValue(mockUser);

    // const result = await controller.createUser(userData);

    // expect(usersServiceMock.createUser).toHaveBeenCalledWith(userData);

    // expect(result).toEqual(mockUser);
  });

  // Teste para o método updateUser do UserController (Sucesso)
  it('should update user', async () => {
    const userId = 1;
    const tokenPayload: PayloadTokenDto = {
      sub: userId,
      email: 'mersiocarneiro87@gmail.com',
      aud: '',
      exp: 1,
      iat: 1,
      iss: '',
    };
    const updatedDataUser: UpdateUserDto = {
      name: 'Emerson',
    };

    await controller.updateUser(userId, updatedDataUser, tokenPayload);

    expect(usersServiceMock.updateUser).toHaveBeenCalledWith(
      userId,
      updatedDataUser,
      tokenPayload,
    );

    // Opcional (outra versão):
    // const userId = 1;
    // const tokenPayload: PayloadTokenDto = {
    //   sub: userId,
    //   email: 'mersiocarneiro87@gmail.com',
    //   aud: '',
    //   exp: 1,
    //   iat: 1,
    //   iss: '',
    // };
    // const udatedUser = {
    //   id: userId,
    //   name: 'Emerson',
    //   email: 'mersiocarneiro87@gmail.com',
    // };

    // usersServiceMock.updateUser.mockResolvedValue(udatedUser);

    // const result = await controller.updateUser(
    //   userId,
    //   updatedDataUser,
    //   tokenPayload,
    // );

    // expect(usersServiceMock.updateUser).toHaveBeenCalledWith(
    //   userId,
    //   updatedDataUser,
    //   tokenPayload,
    // );

    // expect(result);
  });

  // Teste para o método uploadAvatar do UserController (Sucesso)
  it('should upload avatar', async () => {
    const userId = 1;
    const tokenPayload: PayloadTokenDto = {
      sub: userId,
      email: 'mersiocarneiro87@gmail.com',
      aud: '',
      exp: 1,
      iat: 1,
      iss: '',
    };
    const mockFile = {
      originalname: 'avatar.png',
      mimetype: 'image/png',
      buffer: Buffer.from('mock'),
    } as Express.Multer.File;

    await controller.uploadAvatar(tokenPayload, mockFile);

    expect(usersServiceMock.uploadAvatar).toHaveBeenCalledWith(
      tokenPayload,
      mockFile,
    );
  });

  // Teste para o método deleteUser do UserController (Sucesso)
  it('should delete a user', async () => {
    const userId = 1;
    const tokenPayload: PayloadTokenDto = {
      sub: userId,
      email: 'mersiocarneiro87@gmail.com',
      aud: '',
      exp: 1,
      iat: 1,
      iss: '',
    };

    await controller.deleteUser(userId, tokenPayload);

    expect(usersServiceMock.deleteUser).toHaveBeenCalledWith(
      userId,
      tokenPayload,
    );
  });
});
