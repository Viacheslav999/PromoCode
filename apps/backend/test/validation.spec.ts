import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RegisterDto } from '../src/modules/auth/dto/register.dto';
import { CreateOrderDto } from '../src/modules/orders/dto/create-order.dto';

describe('DTO validation', () => {
  it('rejects invalid register payload', async () => {
    const dto = plainToInstance(RegisterDto, {
      email: 'wrong-email',
      name: 'User',
      phone: '12345',
      password: 'short',
    });

    const errors = await validate(dto);

    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((error) => error.property === 'email')).toBe(true);
    expect(errors.some((error) => error.property === 'password')).toBe(true);
  });

  it('rejects invalid order amount', async () => {
    const dto = plainToInstance(CreateOrderDto, {
      amount: 0,
    });

    const errors = await validate(dto);

    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((error) => error.property === 'amount')).toBe(true);
  });
});
