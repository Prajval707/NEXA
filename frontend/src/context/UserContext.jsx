import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getApiErrorMessage, setUnauthorizedHandler } from "../api/client";
import { askAssistant, getCurrentUser } from "../api/user";
import { UserDataContext } from "./userDataContext";

const AUTH_PATHS = new Set(["/signin", "/signup"]);

const UserContext = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const pathnameRef = useRef(location.pathname);

  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    pathnameRef.current = location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUserData(null);
      setSessionError("");
      if (!AUTH_PATHS.has(pathnameRef.current)) {
        navigate("/signin", { replace: true });
      }
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [navigate]);

  const handleCurrentUser = useCallback(async () => {
    setLoading(true);
    setSessionError("");
    try {
      const result = await getCurrentUser();
      setUserData(result.data);
    } catch (error) {
      if (error?.response?.status === 401) {
        setUserData(null);
        setSessionError("");
      } else {
        setSessionError(
          getApiErrorMessage(
            error,
            "Unable to reach the server. Please check your connection and try again."
          )
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const getGeminiResponse = useCallback(async (command) => {
    try {
      const result = await askAssistant(command);
      return result.data;
    } catch {
      return null;
    }
  }, []);

  const appendHistoryItem = useCallback((item) => {
    if (!item) return;
    setUserData((prev) => {
      if (!prev) return prev;
      const nextHistory = [...(prev.history || []), item].slice(-20);
      return { ...prev, history: nextHistory };
    });
  }, []);

  const setHistoryItems = useCallback((nextHistory) => {
    setUserData((prev) => {
      if (!prev) return prev;
      return { ...prev, history: nextHistory };
    });
  }, []);

  useEffect(() => {
    handleCurrentUser();
  }, [handleCurrentUser]);

  const value = useMemo(
    () => ({
      userData,
      setUserData,
      loading,
      sessionError,
      retrySessionCheck: handleCurrentUser,
      getGeminiResponse,
      appendHistoryItem,
      setHistoryItems,
    }),
    [
      userData,
      loading,
      sessionError,
      handleCurrentUser,
      getGeminiResponse,
      appendHistoryItem,
      setHistoryItems,
    ]
  );

  return (
    <UserDataContext.Provider value={value}>
      {children}
    </UserDataContext.Provider>
  );
};

export default UserContext;
