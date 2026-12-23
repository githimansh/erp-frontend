import api from "./api.js";

export const addCategory = async (category) => {
    return await api.post('/admin/categories', category);
}

export const deleteCategory = async (categoryId) => {
    return await api.post(`/admin/categories/delete/${categoryId}`, {});
}

export const fetchCategories = async () => {
    return await api.get('/categories');
}
