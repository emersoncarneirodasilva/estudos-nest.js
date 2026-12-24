import { HashingServiceProtocol } from './hashing.service';
import * as bcrypt from 'bcryptjs';

// Aqui sim é a classe que recebe a extensão da classe abstrata (HashingServiceProtocol)
export class BcryptService extends HashingServiceProtocol {
  async hash(password: string): Promise<string> {
    // O bcrypt combina este valor aleatório com a senha antes de gerar o hash.
    // Assim, a mesma senha gera hashes diferentes; o salt fica junto do hash
    // para que a biblioteca possa usá-lo ao verificar a senha depois.
    const salt = await bcrypt.genSalt();

    return bcrypt.hash(password, salt);
  }

  async compare(password: string, passwordHash: string): Promise<boolean> {
    return bcrypt.compare(password, passwordHash);
  }
}
