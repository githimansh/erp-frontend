import api from "./api.js";

export const addUser = async (user) => {
   return await api.post('/admin/register', user);
}

export const deleteUser = async (id) => {
    return await api.post(`/admin/users/delete/${id}`, {});
}

export const fetchUsers = async () => {
    return await api.get('/admin/users');
}
