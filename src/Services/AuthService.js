import axios from "axios";

export const login = async (data) => {
    return await axios.post((import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api/v1.0") + "/login", data);
}
