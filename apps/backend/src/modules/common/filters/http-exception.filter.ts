import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();

      let error = 'Error';
      let message: string | string[] = exception.message;

      if (typeof payload === 'object' && payload !== null) {
        const responseError = Reflect.get(payload, 'error');
        const responseMessage = Reflect.get(payload, 'message');
        if (typeof responseError === 'string') {
          error = responseError;
        }
        if (typeof responseMessage === 'string' || Array.isArray(responseMessage)) {
          message = responseMessage;
        }
      }

      response.status(status).json({
        statusCode: status,
        error,
        message,
        path: request.url,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    this.logger.error('Unhandled exception', exception instanceof Error ? exception.stack : undefined);
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'Unexpected server error',
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
