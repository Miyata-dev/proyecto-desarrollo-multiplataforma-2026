const API_URL = 'http://localhost:3000/api/v1';
const USE_MOCK = false;

// Simulación de la base de datos 
let usuariosRegistrados = [
  {
    id: 'usr_001',
    email: 'admin@nutritrack.com',
    password: '123456',
    nombre: 'Administrador',
    rol: 'nutricionista',
  },
  {
    id: 'usr_002',
    email: 'usuario@nutritrack.com',
    password: 'Password123',
    nombre: 'Usuario Demo',
    rol: 'paciente',
  },
];

export const authService = {
  login: async (email, password) => {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 600));

      const emailLimpio = email.trim().toLowerCase();
      const usuarioEncontrado = usuariosRegistrados.find(
        (u) => u.email === emailLimpio
      );

      // Si el correo no existe
      if (!usuarioEncontrado) {
        throw new Error('El correo electrónico no está registrado.');
      }

      // Si la contraseña no coincide
      if (usuarioEncontrado.password !== password) {
        throw new Error('Contraseña incorrecta. Inténtalo de nuevo.');
      }

      // Login exitoso: retorna token y datos del usuario (sin devolver la contraseña)
      return {
        token: `jwt-token-${usuarioEncontrado.id}-${Date.now()}`,
        user: {
          id: usuarioEncontrado.id,
          email: usuarioEncontrado.email,
          nombre: usuarioEncontrado.nombre,
          rol: usuarioEncontrado.rol,
        },
      };
    }

    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
      }),
    })

    const data = await response.json()
    if (!response.ok) throw new Error(data.message || 'Error al iniciar sesión')

    return {
      token: data.token,
      user: {
        id: data.user.id,
        email: data.user.email,
        nombre: data.user.nombre,
        rol: data.user.role,   // ← mapeo role → rol
      },
    }
  },

  register: async (nombre, email, password) => {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 600));

      const emailLimpio = email.trim().toLowerCase();
      const yaExiste = usuariosRegistrados.some((u) => u.email === emailLimpio);

      if (yaExiste) {
        throw new Error('Este correo ya se encuentra registrado.');
      }

      const nuevoUsuario = {
        id: `usr_${Date.now()}`,
        email: emailLimpio,
        password: password,
        nombre: nombre.trim(),
        rol: 'paciente',
      };

      usuariosRegistrados.push(nuevoUsuario);

      return {
        token: `jwt-token-${nuevoUsuario.id}-${Date.now()}`,
        user: {
          id: nuevoUsuario.id,
          email: nuevoUsuario.email,
          nombre: nuevoUsuario.nombre,
          rol: nuevoUsuario.rol,
        },
      };
    }

    const response = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: nombre.trim(),
        email: email.trim().toLowerCase(),
        password,
      }),
    })

    const data = await response.json()
    if (!response.ok) throw new Error(data.message || 'Error al registrarse')

    return {
      token: data.token,
      user: {
        id: data.user.id,
        email: data.user.email,
        nombre: data.user.nombre,
        rol: data.user.role,
      },
    }
  },
};