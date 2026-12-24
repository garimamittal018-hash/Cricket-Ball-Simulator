export const SERVER = import.meta.env.VITE_SERVER_URL
    ?? (import.meta.env.DEV ? 'http://localhost:5000' : '');