import { API_URL, USE_MOCK } from '../config';

// ---- Mock (solo desarrollo) ----
// Los roles usan los mismos valores que el backend: 'usuario' | 'nutricionista'.
// Las contraseñas cumplen el mínimo de 8 caracteres que exige la API.
const usuariosRegistrados = [
  { id: 'usr_001', email: 'admin@nutritrack.com', password: 'Admin1234', nombre: 'Administrador', rol: 'nutricionista' },
  { id: 'usr_002', email: 'usuario@nutritrack.com', password: 'Password123', nombre: 'Usuario Demo', rol: 'usuario' },
];

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/** Decodifica el payload de un JWT ({ sub, email, role, exp }). No valida la firma: eso lo hace el servidor. */
function decodificarJwt(token) {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const json = decodeURIComponent(
    atob(payload)
      .split('')
      .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
      .join('')
  );
  return JSON.parse(json);
}

export const authService = {
  /** Devuelve { token, expiresIn, user: { id, email, nombre, rol } } */
  login: async (email, password) => {
    if (USE_MOCK) {
      await esperar(600);
      const emailLimpio = email.trim().toLowerCase();
      const u = usuariosRegistrados.find((x) => x.email === emailLimpio);
      if (!u) throw new Error('El correo electrónico no está registrado.');
      if (u.password !== password) throw new Error('Contraseña incorrecta. Inténtalo de nuevo.');
      return {
        token: `mock-jwt-${u.id}-${Date.now()}`,
        expiresIn: 3600,
        user: { id: u.id, email: u.email, nombre: u.nombre, rol: u.rol },
      };
    }

    // POST /api/v1/auth/login -> 200 { token, expiresIn } | 401 { message, code }
    let response;
    try {
      response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
    } catch {
      throw new Error('No se pudo conectar con el servidor. Revisa tu conexión.');
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(
        response.status === 401 ? 'Correo o contraseña incorrectos.' : data.message || 'Error al iniciar sesión'
      );
    }

    // El login solo entrega el token; los datos del usuario salen de sus claims.
    const claims = decodificarJwt(data.token);
    return {
      token: data.token,
      expiresIn: data.expiresIn,
      user: {
        id: claims.sub,
        email: claims.email,
        nombre: claims.email.split('@')[0], // TODO: reemplazar cuando la API exponga el nombre
        rol: claims.role,
      },
    };
  },

  register: async (nombre, email, password) => {
    if (USE_MOCK) {
      await esperar(600);
      const emailLimpio = email.trim().toLowerCase();
      if (usuariosRegistrados.some((u) => u.email === emailLimpio)) {
        throw new Error('Este correo ya se encuentra registrado.');
      }
      const nuevo = { id: `usr_${Date.now()}`, email: emailLimpio, password, nombre: nombre.trim(), rol: 'usuario' };
      usuariosRegistrados.push(nuevo);
      return {
        token: `mock-jwt-${nuevo.id}-${Date.now()}`,
        expiresIn: 3600,
        user: { id: nuevo.id, email: nuevo.email, nombre: nuevo.nombre, rol: nuevo.rol },
      };
    }

    // OJO: la API todavía no tiene POST /auth/register (hay una rama fix/register en el repo).
    const response = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre, email, password }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || 'Error al registrarse');
    return data;
  },
};
