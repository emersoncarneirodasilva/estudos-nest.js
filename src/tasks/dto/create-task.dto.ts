/*
  DTO - Data Transfer Object (Objeto de Transferência de Dados)
  Validar dados, transformar dados
*/

import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class CreateTaskDto {
  @IsNotEmpty()
  @IsString({ message: 'Name is required' })
  @MinLength(5, { message: 'Name must be at least 5 characters long' })
  readonly name: string;

  @IsNotEmpty()
  @IsString({ message: 'Description is required' })
  @MinLength(5, { message: 'Description must be at least 5 characters long' })
  readonly description: string;
}
