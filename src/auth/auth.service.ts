import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { SignInDto } from './dto/signIn.dto';
import { PrismaService } from '../prisma/prisma.service';
import { HashingServiceProtocol } from './hash/hashing.service';
import jwtConfig from './config/jwt.config';
import type { ConfigType } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private readonly hashingService: HashingServiceProtocol,

    @Inject(jwtConfig.KEY)
    private readonly jwtConfiguration: ConfigType<typeof jwtConfig>,
    private readonly jwtService: JwtService,
  ) {}

  async authenticate(signIn: SignInDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: {
        email: signIn.email,
        active: true,
      },
    });

    if (!existingUser) {
      throw new HttpException(
        'Falha ao autenticar usuário',
        HttpStatus.UNAUTHORIZED,
      );
    }

    // Validar senha
    const passwordIsValid = await this.hashingService.compare(
      signIn.password,
      existingUser.passwordHash,
    );

    if (!passwordIsValid) {
      throw new HttpException(
        'Credenciais incorretas!',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const token = await this.jwtService.signAsync(
      {
        sub: existingUser.id,
        email: existingUser.email,
      },
      {
        secret: this.jwtConfiguration.secret,
        expiresIn: this.jwtConfiguration.jwtTtl as JwtSignOptions['expiresIn'],
        audience: this.jwtConfiguration.audience,
        issuer: this.jwtConfiguration.issuer,
      },
    );

    return {
      id: existingUser.id,
      name: existingUser.name,
      email: existingUser.email,
      avatar: existingUser.avatar,
      token: token,
    };
  }
}
