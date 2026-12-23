import api from "./api.js";

export const latestOrders = async () => {
    return await api.get("/orders/latest");
}

export const createOrder = async (order) => {
    return await api.post("/orders", order);
}

export const deleteOrder = async (id) => {
    return await api.post(`/orders/delete/${id}`, {});
}
