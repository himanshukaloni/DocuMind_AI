import { createContext, useContext, useState, useEffect } from "react";
import { signOut } from "firebase/auth";

import { auth } from "@/lib/firebase";
import { authService } from "@/services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem("user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      localStorage.removeItem("user");
      return null;
    }
  });

  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      setIsLoading(false);
      return;
    }

    authService
      .getProfile()
      .then((data) => {
        const currentUser = data.user;

        setUser(currentUser);
        localStorage.setItem(
          "user",
          JSON.stringify(currentUser)
        );
      })
      .catch(() => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const login = async (firebaseUser) => {
    const idToken = await firebaseUser.getIdToken(true);

    const data = await authService.firebaseLogin({
      idToken,
      name: firebaseUser.displayName || "",
    });

    localStorage.setItem("token", data.token);
    localStorage.setItem(
      "user",
      JSON.stringify(data.user)
    );

    setUser(data.user);

    return data.user;
  };

  const register = async () => {
    throw new Error(
      "Registration is handled through Firebase."
    );
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error(
        "Firebase logout error:",
        error
      );
    }

    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem(
      "pendingVerificationEmail"
    );
    localStorage.removeItem(
      "pendingVerificationName"
    );

    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        isLoading,
        login,
        register,
        logout,
        isAdmin: user?.role === "admin",
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error(
      "useAuth must be used within an AuthProvider"
    );
  }

  return ctx;
}