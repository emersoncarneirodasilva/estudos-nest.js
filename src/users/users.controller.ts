import {
  Body,
  Controller,
  Delete,
  Get,
  HttpStatus,
  Param,
  ParseFilePipeBuilder,
  ParseIntPipe,
  Post,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AuthTokenGuard } from '../auth/guard/auth-token.guard';
import { TokenPayloadParam } from '../auth/param/token-payload.param';
import { PayloadTokenDto } from '../auth/dto/payload-token.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import type {
  UserAvatarEntity,
  UserDetailEntity,
  UserSummaryEntity,
  UserUpdateEntity,
  UserEntity,
} from './entities/user.entity';
import { ApiBearerAuth, ApiBody, ApiConsumes } from '@nestjs/swagger';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  getAllUsers(): Promise<UserSummaryEntity[]> {
    return this.usersService.getAllUsers();
  }

  @Get(':id')
  getUserById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<UserDetailEntity> {
    console.log('Token teste: ', process.env.TOKEN_KEY);

    return this.usersService.getUserById(id);
  }

  @Post()
  createUser(@Body() userData: CreateUserDto): Promise<UserSummaryEntity> {
    return this.usersService.createUser(userData);
  }

  @UseGuards(AuthTokenGuard)
  @ApiBearerAuth()
  @Put(':id')
  updateUser(
    @Param('id', ParseIntPipe) id: number,
    @Body() userData: UpdateUserDto,
    @TokenPayloadParam() tokenPayload: PayloadTokenDto,
  ): Promise<UserUpdateEntity> {
    return this.usersService.updateUser(id, userData, tokenPayload);
  }

  @UseGuards(AuthTokenGuard)
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data') // Para o swagger ler arquivos (imagens, vídeos)
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(FileInterceptor('avatar'))
  @Post('upload')
  async uploadAvatar(
    @TokenPayloadParam() tokenPayload: PayloadTokenDto,
    @UploadedFile(
      new ParseFilePipeBuilder()
        .addFileTypeValidator({
          fileType: /jpeg|jpg|png/g,
        })
        .addMaxSizeValidator({
          maxSize: 3 * (1024 * 1024), // Tamanho máximo de 3 MB
        })
        .build({
          errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        }),
    )
    file: Express.Multer.File,
  ): Promise<UserAvatarEntity> {
    return this.usersService.uploadAvatar(tokenPayload, file);
  }

  @UseGuards(AuthTokenGuard)
  @ApiBearerAuth()
  @Delete(':id')
  deleteUser(
    @Param('id', ParseIntPipe) id: number,
    @TokenPayloadParam() tokenPayload: PayloadTokenDto,
  ): Promise<{ message: string; user: { deletedUser: UserEntity } }> {
    return this.usersService.deleteUser(id, tokenPayload);
  }
}
