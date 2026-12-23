import api from "./api.js";

export const addItem = async (item) => {
    return await api.post(`/admin/items`, item);
}

export const deleteItem = async (itemId) => {
    return await api.post(`/admin/items/delete/${itemId}`, {});
}

export const fetchItems = async () => {
    return await api.get('/items');
}
