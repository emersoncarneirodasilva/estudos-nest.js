import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { TasksService } from './tasks.service';
import { TaskEntity } from './entities/task.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { PaginatedResponse, PaginationDto } from '../common/dto/pagination.dto';
import { LoggerInterceptor } from '../common/interceptors/logger.interceptor';
import { BodyCreateTaskInterceptor } from '../common/interceptors/body-create-task.interceptor';
import { AddHeaderInterceptor } from '../common/interceptors/add-header.interceptor';
import { AuthAdminGuard } from '../common/guards/admin.guard';
import { AuthTokenGuard } from '../auth/guard/auth-token.guard';
import { TokenPayloadParam } from '../auth/param/token-payload.param';
import { PayloadTokenDto } from '../auth/dto/payload-token.dto';

@Controller('tasks')
// @UseInterceptors(LoggerInterceptor) // Aplica o interceptor a todos os métodos do controlador
// @UseGuards(AuthAdminGuard) // Aplica o guard em todo o controller
export class TasksController {
  constructor(
    private readonly tasksService: TasksService,

    // @Inject('KEY_TOKEN') // Exemplo de injeção de valores
    // private readonly keyToken: string,
  ) {}

  @Get()
  // @UseInterceptors(LoggerInterceptor) // Aplica o interceptor apenas a este método
  // @UseInterceptors(AddHeaderInterceptor)
  // @UseGuards(AuthAdminGuard) // Aplica o guard somente nessa rota
  @ApiQuery({
    name: 'limit',
    required: false,
    example: 10,
    description: 'Quantidade de tarefaspor página',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    example: 1,
    description: 'Página atual',
  })
  getAllTasks(
    @Query() pagination: PaginationDto,
  ): Promise<PaginatedResponse<TaskEntity>> {
    // console.log(this.keyToken);

    return this.tasksService.getAllTasks(pagination);
  }

  @Get(':id')
  @ApiOkResponse({ type: TaskEntity })
  @ApiParam({
    name: 'id',
    description: 'ID da tarefa',
    example: 1,
  })
  getTaskById(@Param('id', ParseIntPipe) id: number): Promise<TaskEntity> {
    return this.tasksService.getTaskById(id);
  }

  // OU assim:
  // @Get(':id')
  // getTaskById(@Param() params: { id: string }): Task | undefined {
  //   const { id } = params;
  //   return this.tasksService.getTaskById(Number(id));
  // }

  @UseGuards(AuthTokenGuard)
  @ApiBearerAuth()
  @ApiParam({
    name: 'id',
    description: 'ID da tarefa',
    example: 1,
  })
  @Post()
  @ApiCreatedResponse({ type: TaskEntity })
  // @UseInterceptors(BodyCreateTaskInterceptor)
  createTask(
    @Body() task: CreateTaskDto,
    @TokenPayloadParam() tokenPayload: PayloadTokenDto,
  ): Promise<TaskEntity> {
    return this.tasksService.createTask(task, tokenPayload);
  }

  @UseGuards(AuthTokenGuard)
  @ApiBearerAuth()
  @Put(':id')
  @ApiOkResponse({ type: TaskEntity })
  updateTask(
    @Param('id', ParseIntPipe) id: number,
    @Body() task: UpdateTaskDto,
    @TokenPayloadParam() tokenPayload: PayloadTokenDto,
  ): Promise<TaskEntity> {
    return this.tasksService.updateTask(id, task, tokenPayload);
  }

  @UseGuards(AuthTokenGuard)
  @ApiBearerAuth()
  @Patch(':id')
  @ApiOkResponse({ type: TaskEntity })
  replaceTask(
    @Param('id', ParseIntPipe) id: number,
    @Body() task: UpdateTaskDto,
    @TokenPayloadParam() tokenPayload: PayloadTokenDto,
  ): Promise<TaskEntity> {
    return this.tasksService.updateTask(id, task, tokenPayload);
  }

  @UseGuards(AuthTokenGuard)
  @ApiBearerAuth()
  @Delete(':id')
  deleteTask(
    @Param('id', ParseIntPipe) id: number,
    @TokenPayloadParam() tokenPayload: PayloadTokenDto,
  ): Promise<{ message: string; task: TaskEntity }> {
    return this.tasksService.deleteTask(id, tokenPayload);
  }
}
