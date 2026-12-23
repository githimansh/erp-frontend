import api from "./api.js";

export const login = async (data) => {
    return await api.post("/login", data);
}
