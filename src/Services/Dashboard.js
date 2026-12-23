import api from "./api.js";

export const fetchDashboardData = async () => {
    return await api.get("/dashboard");
}

