import api from '../api/client.js';

export const userService = {
  /**
   * Obtiene la ficha institucional completa del usuario autenticado en sesión.
   */
  getMyProfile: () => api.get('/api/users/me'),

  /**
   * Actualiza la contraseña del usuario autenticado en sesión.
   * @param {Object} data { currentPassword, newPassword }
   */
  changeMyPassword: (data) => api.patch('/api/users/me/password', data),
};

export default userService;
