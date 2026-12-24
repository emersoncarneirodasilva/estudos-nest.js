import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from '../src/prisma/prisma.service';
import * as dotenv from 'dotenv';
import { execSync } from 'node:child_process';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'node:path';
import { AuthModule } from '../src/auth/auth.module';
import { TasksModule } from '../src/tasks/tasks.module';
import { UsersModule } from '../src/users/users.module';

dotenv.config({ path: '.env.test' });

describe('Users (e2e)', () => {
  let app: INestApplication<App>;
  let prismaService: PrismaService;

  beforeAll(() => {
    execSync('npx prisma migrate deploy');
  });

  beforeEach(async () => {
    execSync(
      'cross-env DATABASE_URL=file:./dev-test.db npx prisma migrate deploy',
    );

    const module: TestingModule = await Test.createTestingModule({
      imports: [
        TasksModule,
        UsersModule,
        ConfigModule.forRoot({
          envFilePath: '.env.test',
        }),
        AuthModule,
        ServeStaticModule.forRoot({
          rootPath: join(__dirname, '..', 'files'),
          serveRoot: '/files',
        }),
      ],
    }).compile();

    app = module.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
      }),
    );

    prismaService = module.get<PrismaService>(PrismaService);

    await app.init();
  });

  afterEach(async () => {
    await prismaService.user.deleteMany();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('/users', () => {
    it('/users (POST) - create a user', async () => {
      const userData = {
        name: 'Mersio',
        email: 'mersio87@email.com',
        password: 'senhaMersio123',
      };

      const response = await request(app.getHttpServer())
        .post('/users')
        .send(userData);

      expect(response.status).toBe(201);

      expect(response.body).toEqual({
        id: response.body.id,
        name: 'Mersio',
        email: 'mersio87@email.com',
        createdAt: expect.any(String),
      });
    });

    it('/users (POST) - weak password', async () => {
      const userData = {
        name: 'Mersio',
        email: 'test@email.com',
        password: '123',
      };

      const response = await request(app.getHttpServer())
        .post('/users')
        .send(userData);

      expect(response.status).toBe(400);

      // Outra forma de fazer:
      // const response = await request(app.getHttpServer())
      //   .post('/users')
      //   .send(userData)
      //   .expect(400);
    });

    it('/users (PUT) - update a user', async () => {
      const userData = {
        name: 'Evandro',
        email: 'evendro@email.com',
        password: 'senhaEvandro123',
      };

      const updatedUserData = {
        name: 'Evandro Silva',
      };

      // Cadastrar o usuário
      const createdUser = await request(app.getHttpServer())
        .post('/users')
        .send(userData);

      // Logar com o usuário
      const auth = await request(app.getHttpServer()).post('/auth').send({
        email: userData.email,
        password: userData.password,
      });

      expect(createdUser.status).toBe(201);

      // Verifica se a resposta contém a propriedade token.
      expect(auth.body).toHaveProperty('token');

      // Verifica se o token é uma string e não está vazio.
      expect(auth.body.token).toEqual(expect.any(String));
      expect(auth.body.token.trim()).not.toBe('');

      // Atualizando o usuário
      const response = await request(app.getHttpServer())
        .put(`/users/${auth.body.id}`)
        .set('Authorization', `Bearer ${auth.body.token}`)
        .send(updatedUserData);

      expect(response.body).toEqual({
        id: auth.body.id,
        name: updatedUserData.name,
        email: createdUser.body.email,
      });
    });

    it('/users (DELETE) - delete a User', async () => {
      const user = {
        name: 'Evandro',
        email: 'evendro@email.com',
        password: 'senhaEvandro123',
      };

      // Cadastrar o usuário
      const createdUser = await request(app.getHttpServer())
        .post('/users')
        .send(user);

      // Logar com o usuário
      const auth = await request(app.getHttpServer()).post('/auth').send({
        email: user.email,
        password: user.password,
      });

      // Verifica se o login retornou um token válido.
      expect(auth.body.token).toEqual(expect.any(String));
      expect(auth.body.token.trim()).not.toBe('');

      // Exclui o usuário usando o token recebido no login.
      const response = await request(app.getHttpServer())
        .delete(`/users/${createdUser.body.id}`)
        .set('Authorization', `Bearer ${auth.body.token}`);

      // Verifica se a API confirmou a exclusão.
      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Usuário excluído com sucesso!');

      // Confirma que o usuário não existe mais no banco de dados.
      const deletedUser = await prismaService.user.findUnique({
        where: { id: createdUser.body.id },
      });

      expect(deletedUser).toBeNull();
    });
  });
});
