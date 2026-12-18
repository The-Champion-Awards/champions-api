import bcrypt from 'bcrypt';

import type { User } from '../generated/prisma/client.js';
import type { UserRepository } from '../repositories/user.repository.js';

// How slow hashing is, on purpose: each step up doubles the work. 12 takes
// a fraction of a second, which a person signing in won't notice but makes
// guessing passwords from a leaked database very slow.
const BCRYPT_COST = 12;

export type AuthService = ReturnType<typeof createAuthService>;

/** Sign-up, and later sign-in and passwords. */
export function createAuthService(users: UserRepository) {
  return {
    /** Creates a user. Throws `EmailTakenError` if the email is in use. */
    async signUp(email: string, password: string): Promise<User> {
      const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
      return users.createWithAccount({ email, passwordHash });
    },
  };
}
