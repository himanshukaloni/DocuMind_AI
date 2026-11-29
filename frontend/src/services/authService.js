import api from "./api";

export const authService = {
  register: async (data) => {
    const response = await api.post("/auth/register", data);
    return response.data.data;
  },

  login: async (data) => {
    const response = await api.post("/auth/login", data);
    return response.data.data;
  },

  firebaseLogin: async (data) => {
    const response = await api.post("/auth/firebase", data);
    return response.data.data;
  },

  createFirebaseRegistration: async (data) => {
    const response = await api.post(
      "/auth/firebase/register",
      data
    );

    return response.data.data;
  },

  getProfile: async () => {
    const response = await api.get("/auth/profile");
    return response.data.data;
  },

  updateProfile: async (data) => {
    const response = await api.put("/auth/profile", data);
    return response.data.data;
  },
  completeFirebaseVerification: async (data) => {
  const response = await api.post(
    "/auth/firebase/complete",
    data
  );

  return response.data.data;
},
};