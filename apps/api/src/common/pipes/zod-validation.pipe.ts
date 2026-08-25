import { PipeTransform, BadRequestException, Injectable } from '@nestjs/common';
import { ZodSchema } from 'zod';

@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private schema: ZodSchema) {}

  transform(value: unknown) {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      const errorMessages = result.error.errors.map(
        (err) => `${err.path.join('.') || 'body'}: ${err.message}`
      );
      throw new BadRequestException({
        message: errorMessages,
        error: 'Validation failed',
      });
    }
    return result.data;
  }
}
