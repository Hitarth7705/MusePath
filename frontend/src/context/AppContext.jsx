
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import axios from "axios";

// ========================================
// API Configuration
// ========================================

const apiURL = (
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:5001/api"
).replace(/\/+$/, "");

export const api = axios.create({
  baseURL: apiURL.endsWith("/api")
    ? apiURL
    : `${apiURL}/api`,
  timeout: 20000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

// ========================================
// Attach JWT Token
// ========================================

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("musepath_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

if (import.meta.env.DEV) {
  console.log("MusePath API URL:", api.defaults.baseURL);
}

// ========================================
// API Error Debugging
// ========================================

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("MusePath API Error:", {
      message: error.message,
      code: error.code,
      url: error.config?.url,
      baseURL: error.config?.baseURL,
      status: error.response?.status,
    });

    return Promise.reject(error);
  }
);

// ========================================
// Application Context
// ========================================

const Context = createContext(null);

export const useApp = () => useContext(Context);

// ========================================
// Application Provider
// ========================================

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [favorites, setFavorites] = useState([]);
  const [tours, setTours] = useState([]);
  const [notice, setNotice] = useState("");
  const [builder, setBuilder] = useState([]);

  // ========================================
  // Tour Builder Price Calculations
  // ========================================

  const builderPaidExhibits = builder.filter(
    (item) =>
      Boolean(item.isPaid) &&
      Number(item.price) > 0
  );

  const builderFreeExhibits = builder.filter(
    (item) =>
      !item.isPaid ||
      Number(item.price) <= 0
  );

  const builderPaidCount = builderPaidExhibits.length;
  const builderFreeCount = builderFreeExhibits.length;

  // Prices are stored in rupees.
  const builderTotal = builderPaidExhibits.reduce(
    (total, item) =>
      total + Number(item.price || 0),
    0
  );

  // Convert rupees to paise for payment APIs.
  const builderTotalPaise = Math.round(
    builderTotal * 100
  );

  // ========================================
  // Login
  // ========================================

  function login(data) {
    localStorage.setItem(
      "musepath_token",
      data.token
    );

    localStorage.setItem(
      "musepath_user",
      JSON.stringify(data.user)
    );

    setFavorites([]);
    setTours([]);
    setBuilder([]);
    setUser(data.user);
    setAuthLoading(false);
  }

  // ========================================
  // Logout
  // ========================================

  function logout() {
    localStorage.removeItem("musepath_token");
    localStorage.removeItem("musepath_user");

    sessionStorage.removeItem("adminToken");
    sessionStorage.removeItem("adminUser");

    setUser(null);
    setFavorites([]);
    setTours([]);
    setBuilder([]);
    setNotice("");
    setAuthLoading(false);
  }

  // ========================================
  // Update User Profile
  // ========================================

  function updateUser(data) {
    localStorage.setItem(
      "musepath_user",
      JSON.stringify(data)
    );

    setUser(data);
  }

  // ========================================
  // Verify Saved Login Session
  // ========================================

  useEffect(() => {
    let active = true;

    async function verifySession() {
      const token = localStorage.getItem(
        "musepath_token"
      );

      if (!token) {
        if (active) {
          setAuthLoading(false);
        }
        return;
      }

      try {
        const response = await api.get("/auth/me");

        if (
          active &&
          localStorage.getItem("musepath_token") === token
        ) {
          updateUser(response.data);
        }
      } catch (error) {
        if (
          active &&
          localStorage.getItem("musepath_token") === token
        ) {
          if (error.response?.status === 401) {
            logout();
          } else {
            setNotice(
              "Unable to verify login session"
            );
          }
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    }

    verifySession();

    return () => {
      active = false;
    };
  }, []);

  // ========================================
  // Refresh Visitor Data
  // ========================================

  async function refresh() {
    const token = localStorage.getItem(
      "musepath_token"
    );

    if (!token || user?.role !== "visitor") {
      return;
    }

    try {
      const [
        favoritesResponse,
        toursResponse,
      ] = await Promise.all([
        api.get("/visitor/favorites"),
        api.get("/visitor/tours"),
      ]);

      if (
        localStorage.getItem("musepath_token") === token
      ) {
        setFavorites(favoritesResponse.data);
        setTours(toursResponse.data);
      }
    } catch (error) {
      if (
        error.response?.status === 401 &&
        localStorage.getItem("musepath_token") === token
      ) {
        logout();
      }
    }
  }

  // ========================================
  // Load Visitor Data After Login
  // ========================================

  useEffect(() => {
    if (user?.role === "visitor") {
      refresh();
    } else {
      setFavorites([]);
      setTours([]);
    }
  }, [user?.id, user?.role]);

  // ========================================
  // Automatic Notice Dismissal
  // ========================================

  useEffect(() => {
    if (!notice) return;

    const timer = setTimeout(() => {
      setNotice("");
    }, 4000);

    return () => clearTimeout(timer);
  }, [notice]);

  // ========================================
  // Tour Builder
  // ========================================

  function toggleBuilder(item) {
    setBuilder((previous) => {
      const exists = previous.some(
        (exhibit) => exhibit._id === item._id
      );

      if (exists) {
        return previous.filter(
          (exhibit) => exhibit._id !== item._id
        );
      }

      return [...previous, item];
    });
  }

  // ========================================
  // Toggle Favorite Exhibit
  // ========================================

  async function toggleFavorite(id) {
    if (!user) {
      setNotice("Sign in to save favorites");
      return;
    }

    if (user.role !== "visitor") {
      setNotice(
        "Favorites are available to visitors"
      );
      return;
    }

    try {
      await api.post(`/visitor/favorites/${id}`);
      await refresh();
    } catch (error) {
      setNotice(
        error.response?.data?.message ||
          "Unable to save favorite"
      );
    }
  }

  // ========================================
  // Context Provider
  // ========================================

  return (
    <Context.Provider
      value={{
        user,
        authLoading,
        login,
        logout,
        updateUser,

        favorites,
        tours,
        refresh,

        notice,
        setNotice,

        builder,
        setBuilder,
        toggleBuilder,

        // Tour pricing information
        builderPaidExhibits,
        builderFreeExhibits,
        builderPaidCount,
        builderFreeCount,
        builderTotal,
        builderTotalPaise,

        toggleFavorite,
      }}
    >
      {children}
    </Context.Provider>
  );
}
