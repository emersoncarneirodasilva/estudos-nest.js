import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const authorization = req.headers.authorization;

    if (authorization) {
      (req as Request & { user: { token: string; role: string } }).user = {
        token: authorization,
        role: 'admin',
      };
    }

    next();
  }
}
