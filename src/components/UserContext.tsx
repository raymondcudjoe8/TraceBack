"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export interface TeamUser {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarColor: string;
}

interface UserContextValue {
  users: TeamUser[];
  activeUser: TeamUser | null;
  setActiveUserId: (id: string) => void;
  loading: boolean;
}

const UserContext = createContext<UserContextValue>({
  users: [],
  activeUser: null,
  setActiveUserId: () => {},
  loading: true,
});

const STORAGE_KEY = "pir_active_user_id";

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<TeamUser[]>([]);
  const [activeUserId, setActiveUserIdState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/users")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const list: TeamUser[] = data.users ?? [];
        setUsers(list);
        const saved =
          typeof window !== "undefined"
            ? window.localStorage.getItem(STORAGE_KEY)
            : null;
        if (saved && list.some((u) => u.id === saved)) {
          setActiveUserIdState(saved);
        } else if (list.length > 0) {
          setActiveUserIdState(list[0].id);
        }
      })
      .catch((err) => console.error("Failed to load users:", err))
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const setActiveUserId = (id: string) => {
    setActiveUserIdState(id);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, id);
    }
  };

  const activeUser =
    users.find((u) => u.id === activeUserId) ?? users[0] ?? null;

  return (
    <UserContext.Provider value={{ users, activeUser, setActiveUserId, loading }}>
      {children}
    </UserContext.Provider>
  );
}

export function useActiveUser() {
  return useContext(UserContext);
}
