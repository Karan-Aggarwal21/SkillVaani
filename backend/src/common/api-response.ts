import {
  ArgumentsHost,
  CallHandler,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ApiSuccess<T> {
  status: true;
  statusCode: number;
  data: T;
}

export interface ApiFailure {
  status: false;
  statusCode: number;
  message: string;
  error: {
    code: string;
    details?: unknown;
  };
}

@Injectable()
export class ApiResponseInterceptor<T> implements NestInterceptor<T, ApiSuccess<T>> {
  intercept(_context: unknown, next: CallHandler<T>): Observable<ApiSuccess<T>> {
    return next.handle().pipe(
      map((data) => ({
        status: true as const,
        statusCode: HttpStatus.OK,
        data,
      })),
    );
  }
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const isHttp = exception instanceof HttpException;
    const statusCode = isHttp
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    let message = 'Internal server error';
    let code = 'INTERNAL_ERROR';
    let details: unknown;

    if (isHttp) {
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (body && typeof body === 'object') {
        const record = body as Record<string, unknown>;
        message = Array.isArray(record.message)
          ? record.message.join('; ')
          : String(record.message ?? exception.message);
        code = String(record.error ?? 'HTTP_ERROR').toUpperCase().replace(/\s+/g, '_');
        details = Array.isArray(record.message) ? record.message : undefined;
      }
    } else if (exception instanceof Error) {
      message = exception.message;
      code = 'INTERNAL_ERROR';
    }

    const payload: ApiFailure = {
      status: false,
      statusCode,
      message,
      error: { code, details },
    };
    response.status(statusCode).json(payload);
  }
}
