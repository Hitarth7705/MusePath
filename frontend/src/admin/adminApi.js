import { api } from "../context/AppContext";

const adminApi = {
  get: (url, config) =>
    api.get(`/admin${url}`, config),

  post: (url, data, config) =>
    api.post(`/admin${url}`, data, config),

  put: (url, data, config) =>
    api.put(`/admin${url}`, data, config),

  delete: (url, config) =>
    api.delete(`/admin${url}`, config),

  patch: (url, data, config) =>
    api.patch(`/admin${url}`, data, config),
};

export { adminApi };

export default adminApi;