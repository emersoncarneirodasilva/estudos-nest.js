import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/*
- 'src/app.module.ts': Módulo principal do aplicativo.
- 'src/app.controller.ts': Define as rotas e lida com as requisições.
- 'src/app.service.ts': Contém a lógica de negócios e fornece dados para o controlador.
*/

// Arquivo de inicialização do app
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors(); // Libera para qualquer url.

  // app.enableCors({
  //   origin: ['http://localhost:3000'],
  // }); // OBS: se quiser limitar colocar as urls em um objeto

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Remove propriedades não definidas no DTO
      transform: true, // Transforma os tipos de dados para os tipos definidos no DTO
    }),
  );

  // Configuração do Swagger
  const configSwagger = new DocumentBuilder()
    .setTitle('Lista de tarefas')
    .setDescription('API lista de tarefas')
    .addBearerAuth() // Para o token
    .setVersion('1.0.0')
    .build();

  const documentFactory = () =>
    SwaggerModule.createDocument(app, configSwagger);

  SwaggerModule.setup('docs', app, documentFactory);

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
