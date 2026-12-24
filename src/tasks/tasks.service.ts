import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TaskEntity } from './entities/task.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { PrismaService } from '../prisma/prisma.service';
import { PaginatedResponse, PaginationDto } from '../common/dto/pagination.dto';
import { PayloadTokenDto } from '../auth/dto/payload-token.dto';
// import { TasksUtils } from './tasks.utils';

@Injectable()
export class TasksService {
  constructor(
    private prisma: PrismaService,
    // private taskUtil: TasksUtils, // Exemplo de injeção de dependência
  ) {}

  async getAllTasks(
    pagination?: PaginationDto,
  ): Promise<PaginatedResponse<TaskEntity>> {
    const page = pagination?.page ?? 1;
    const limit = pagination?.limit ?? 10;
    const offset = (page - 1) * limit;

    // console.log(this.taskUtil.splitString('Aprendendo Nest.js do Zero!'));

    try {
      const [totalItems, allTasks] = await this.prisma.$transaction([
        this.prisma.task.count(),
        this.prisma.task.findMany({
          take: limit,
          skip: offset,
          orderBy: {
            createdAt: 'desc',
          },
        }),
      ]);

      return {
        data: allTasks.map((task) => ({
          ...task,
          createdAt: task.createdAt ?? undefined,
        })),
        pagination: {
          page,
          limit,
          totalItems,
          totalPages: Math.ceil(totalItems / limit),
        },
      };
    } catch (error) {
      throw new HttpException(
        'Erro ao buscar tarefas',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async getTaskById(id: number): Promise<TaskEntity> {
    try {
      const task = await this.prisma.task.findFirst({
        where: { id },
      });

      if (!task) {
        // throw new HttpException('Task not found', 404);
        // throw new HttpException('Task not found', HttpStatus.NOT_FOUND);
        throw new NotFoundException('Tarefa não encontrada!');
      }

      return {
        ...task,
        createdAt: task.createdAt ?? undefined,
      };
    } catch (error) {
      throw new HttpException('Erro ao buscar tarefa!', HttpStatus.BAD_REQUEST);
    }
  }

  async createTask(
    task: CreateTaskDto,
    tokenPayload: PayloadTokenDto,
  ): Promise<TaskEntity> {
    try {
      const newTask = await this.prisma.task.create({
        data: {
          name: task.name,
          description: task.description,
          completed: false,
          userId: tokenPayload.sub,
        },
      });

      return {
        ...newTask,
        createdAt: newTask.createdAt ?? undefined,
      };
    } catch (error) {
      throw new HttpException('Erro ao criar tarefa', HttpStatus.BAD_REQUEST);
    }
  }

  async updateTask(
    id: number,
    task: UpdateTaskDto,
    tokenPayload: PayloadTokenDto,
  ): Promise<TaskEntity> {
    try {
      const existingTask = await this.prisma.task.findUnique({
        where: { id },
      });

      if (!existingTask) {
        throw new NotFoundException(
          'Tarefa a ser atualizada não foi encontrada!',
        );
      }

      if (existingTask.id !== tokenPayload.sub) {
        throw new ForbiddenException(
          'Usuário não tem permissão para atualizar tarefas que não pertence ao mesmo!',
        );
      }

      const updatedTask = await this.prisma.task.update({
        where: { id: existingTask.id },
        data: {
          name: task?.name ? task?.name : existingTask.name,
          description: task?.description
            ? task?.description
            : existingTask.description,
          completed: task?.completed ? task?.completed : existingTask.completed,
        },
      });

      return {
        ...updatedTask,
        createdAt: updatedTask.createdAt ?? undefined,
      };
    } catch (error) {
      throw new HttpException(
        'Erro ao atualizar tarefa',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async deleteTask(
    id: number,
    tokenPayload: PayloadTokenDto,
  ): Promise<{ message: string; task: TaskEntity }> {
    try {
      const existingTask = await this.prisma.task.findUnique({
        where: { id },
      });

      if (!existingTask) {
        throw new NotFoundException(
          'Tarefa a ser deletada não foi encontrada!',
        );
      }

      if (existingTask.id !== tokenPayload.sub) {
        throw new ForbiddenException(
          'Usuário não tem permissão para excluir tarefas que não pertence ao mesmo!',
        );
      }

      const deletedTask = await this.prisma.task.delete({
        where: { id: existingTask.id },
      });

      return {
        message: 'Tarefa deletada com sucesso!',
        task: {
          ...deletedTask,
          createdAt: deletedTask.createdAt ?? undefined,
        },
      };
    } catch (error) {
      throw new HttpException(
        'Erro ao deletar tarefa',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
