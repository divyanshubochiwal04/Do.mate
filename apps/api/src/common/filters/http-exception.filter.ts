import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { FastifyReply, FastifyRequest } from 'fastify';
import { ApiErrorResponse } from '@domate/contracts';

@Catch()
export class GlobalHttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalHttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error occurred';
    let errorName = 'InternalServerError';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const resObj = res as Record<string, unknown>;
        message = (resObj['message'] as string | string[]) || exception.message;
        errorName = (resObj['error'] as string) || exception.name;
      }
    } else if (typeof exception === 'object' && exception !== null && 'code' in exception) {
      const prismaError = exception as { code: string; message: string };
      this.logger.warn(`Prisma error ${prismaError.code}: ${prismaError.message}`);

      if (prismaError.code === 'P2025') {
        status = HttpStatus.NOT_FOUND;
        errorName = 'NotFound';
        message = 'Requested resource not found or already deleted';
      } else if (prismaError.code === 'P2002') {
        status = HttpStatus.CONFLICT;
        errorName = 'Conflict';
        message = 'A resource with this unique constraint already exists';
      } else if (prismaError.code === 'P2003') {
        status = HttpStatus.BAD_REQUEST;
        errorName = 'BadRequest';
        message = 'Invalid relation reference constraint';
      } else {
        status = HttpStatus.INTERNAL_SERVER_ERROR;
        errorName = 'DatabaseError';
        message = 'A database operation could not be completed';
      }
    } else if (exception instanceof Error) {
      this.logger.error(`Unhandled Exception: ${exception.message}`, exception.stack);
      message = process.env.NODE_ENV === 'production' ? 'Internal server error occurred' : exception.message;
    }

    const errorResponse: ApiErrorResponse = {
      success: false,
      statusCode: status,
      error: errorName,
      message,
      timestamp: new Date().toISOString(),
      path: request.url,
    };

    response.status(status).send(errorResponse);
  }
}
