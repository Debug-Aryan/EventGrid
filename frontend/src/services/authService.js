import axiosClient from '../api/axiosClient';

/**
 * Authenticates a user (USER or ADMIN) and returns `{ token, user }`.
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<{ token: string, user: object }>}
 */
export async function login({ email, password }) {
  const response = await axiosClient.post('/auth/login', {
    email: typeof email === 'string' ? email.trim() : email,
    password,
  });

  return response.data?.data ?? null;
}

/**
 * Registers a new USER account and returns `{ user }`.
 * Never transmits `confirmPassword` or `role`.
 * @param {{ name: string, email: string, password: string }} payload
 * @returns {Promise<{ user: object }>}
 */
export async function register({ name, email, password }) {
  const response = await axiosClient.post('/auth/register', {
    name: typeof name === 'string' ? name.trim() : name,
    email: typeof email === 'string' ? email.trim() : email,
    password,
  });

  return response.data?.data ?? null;
}

const authService = {
  login,
  register,
};

export default authService;
