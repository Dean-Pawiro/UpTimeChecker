const API_URL = import.meta.env.VITE_API_URL;
const TOKEN_KEY = 'token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

let onSessionExpired = () => {};
export const setSessionExpiredHandler = (handler) => { onSessionExpired = handler; };

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * Calls the backend and returns its JSON. Adds the login token, and logs out
 * when the backend no longer accepts it. Every failure is thrown as an ApiError
 * whose message can be shown to the user.
 */
async function request(method, path, body) {
  const token = getToken();
  // The browser sets the type of a form with files itself.
  const isForm = body instanceof FormData;
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body !== undefined && !isForm && { 'Content-Type': 'application/json' }),
      },
      body: body === undefined || isForm ? body : JSON.stringify(body),
    });
  } catch (_err) {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    // Without a token a 401 just means a wrong password on the login page.
    if (response.status === 401 && token) onSessionExpired();
    throw new ApiError(data?.error || `The server returned an error (${response.status})`, response.status);
  }
  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path) => request('DELETE', path),
};
