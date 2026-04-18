import { createContext, useContext, useMemo, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("agrichain_token") || "");
  const [user, setUser] = useState(() => {
    const rawUser = localStorage.getItem("agrichain_user");
    return rawUser ? JSON.parse(rawUser) : null;
  });

  const login = (newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem("agrichain_token", newToken);
    localStorage.setItem("agrichain_user", JSON.stringify(newUser));
  };

  const logout = () => {
    setToken("");
    setUser(null);
    localStorage.removeItem("agrichain_token");
    localStorage.removeItem("agrichain_user");
    window.location.href = "/login";
  };

  const value = useMemo(
    () => ({
      user,
      token,
      login,
      logout,
      isAuthenticated: !!token,
    }),
    [user, token]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

