import { Prisma, type PrismaClient, type User } from '../generated/prisma/client.js';

/** Thrown when creating a user with an email that another user already has. */
export class EmailTakenError extends Error {
  constructor() {
    super('A user with this email already exists');
    this.name = 'EmailTakenError';
  }
}

export type UserRepository = ReturnType<typeof createUserRepository>;

/** Queries for the `users` table. */
export function createUserRepository(prisma: PrismaClient) {
  return {
    /**
     * Saves a new user and their empty account (public profile). Prisma runs a
     * nested create as one transaction, so there's never one without the other.
     *
     * Relies on the database's unique rule rather than looking the email up
     * first: two sign-ups at the same moment could both pass a lookup.
     */
    async createWithAccount(data: { email: string; passwordHash: string }): Promise<User> {
      try {
        return await prisma.user.create({ data: { ...data, account: { create: {} } } });
      } catch (error) {
        // P2002 is Prisma's code for a broken unique rule. Email is the only
        // one a new user can break, since their id is freshly generated.
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw new EmailTakenError();
        }
        throw error;
      }
    },
  };
}
