import { Router } from 'express';
import { z } from 'zod';

import { HttpError } from '../http-error.js';
import { EmailTakenError } from '../repositories/user.repository.js';
import type { AuthService } from '../services/auth.service.js';
import { parseBody } from './parse-body.js';

// Trimmed and lowercased before it's checked, so Ada@Example.com and
// ada@example.com are the same user.
const emailSchema = z
  .string('Email is required.')
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address.'));

// The four character rules match the Flutter app's PasswordValidator.
const newPasswordSchema = z
  .string('Password is required.')
  .min(8, 'Password must be at least 8 characters.')
  .regex(/[a-z]/, 'Password needs a lowercase letter.')
  .regex(/[A-Z]/, 'Password needs an uppercase letter.')
  .regex(/\d/, 'Password needs a number.')
  .regex(/[!@#$%^&*()_\-+=[\]{};:"|,.<>/?`~]/, 'Password needs a special character.')
  // bcrypt ignores everything after 72 bytes, so a longer password would be
  // weaker than it looks. Bytes, not characters: an emoji takes four or more.
  .refine((password) => Buffer.byteLength(password) <= 72, 'Password is too long.');

const signUpSchema = z.object(
  { email: emailSchema, password: newPasswordSchema },
  'Send the request body as a JSON object.',
);

export function createAuthRouter(auth: AuthService): Router {
  const router = Router();

  router.post('/signup', async (req, res) => {
    const { email, password } = parseBody(signUpSchema, req.body);

    try {
      const user = await auth.signUp(email, password);
      // Name each field instead of sending `user`, which has the password hash.
      res.status(201).json({ user: { id: user.id, email: user.email, role: user.role } });
    } catch (error) {
      if (error instanceof EmailTakenError) {
        throw new HttpError(409, 'email_taken', 'An account with this email already exists.');
      }
      throw error;
    }
  });

  return router;
}
