import { useEffect, useState } from "react";
import { User } from "../types";

interface UserApiResponse {
  success: boolean;
  data?: User;
  message?: string;
}

function getStoredUser(): User | null {
  const stored = localStorage.getItem("civic_admin") || localStorage.getItem("civic_user");
  if (!stored) return null;

  try {
    return { role: "user", ...JSON.parse(stored) } as User;
  } catch (error) {
    console.error("Could not read the locally stored user:", error);
    return null;
  }
}

function saveCurrentUser(user: User) {
  const key = user.role === "admin" ? "civic_admin" : "civic_user";
  localStorage.setItem(key, JSON.stringify(user));
  localStorage.removeItem(user.role === "admin" ? "civic_user" : "civic_admin");
}

function setCurrentUser(user: User) {
  authStore.user = user;
  saveCurrentUser(user);
  authStore.notify();
}

async function requestUser(url: string, options: RequestInit): Promise<User> {
  const response = await fetch(url, options);
  const result: UserApiResponse = await response.json();
  if (!response.ok || !result.success || !result.data?.uid) {
    throw new Error(result.message || `User request failed with status ${response.status}.`);
  }
  return result.data;
}

let currentListeners: (() => void)[] = [];

export const authStore = {
  user: getStoredUser(),

  subscribe(listener: () => void) {
    currentListeners.push(listener);
    return () => {
      currentListeners = currentListeners.filter(currentListener => currentListener !== listener);
    };
  },

  notify() {
    currentListeners.forEach(listener => listener());
  },

  async signUp(name: string, email: string, password: string, state: string, city: string, ward: string) {
    const user = await requestUser("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, state, city, ward })
    });
    setCurrentUser(user);
    return user;
  },

  async login(email: string, password: string) {
    const user = await requestUser("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    setCurrentUser(user);
    return user;
  },

  signInAdmin(uid: string, email: string) {
    const user: User = {
      uid,
      role: "admin",
      name: "Municipal Administrator",
      email,
      city: "Bengaluru",
      ward: "Administration",
      karmaPoints: 0,
      streak: 0,
      reportedCount: 0
    };

    setCurrentUser(user);
    return user;
  },

  async signOut() {
    this.user = null;
    localStorage.removeItem("civic_user");
    localStorage.removeItem("civic_admin");
    this.notify();
  },

  async addKarma(points: number) {
    if (!this.user) return;
    const updatedUser = await requestUser(`/api/users/${encodeURIComponent(this.user.uid)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ karmaPoints: this.user.karmaPoints + points })
    });
    this.user = updatedUser;
    saveCurrentUser(updatedUser);
    this.notify();
  },

  async incrementReports() {
    if (!this.user) return;
    const updatedUser = await requestUser(`/api/users/${encodeURIComponent(this.user.uid)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reportedCount: this.user.reportedCount + 1,
        karmaPoints: this.user.karmaPoints + 50,
        streak: this.user.streak + 1
      })
    });
    this.user = updatedUser;
    saveCurrentUser(updatedUser);
    this.notify();
  }
};

export function useAuthStore() {
  const [user, setUser] = useState<User | null>(authStore.user);

  useEffect(() => {
    const unsubscribe = authStore.subscribe(() => {
      setUser(authStore.user);
    });
    return unsubscribe;
  }, []);

  return {
    user,
    userData: user,
    signUpUser: (name: string, email: string, password: string, state: string, city: string, ward: string) => authStore.signUp(name, email, password, state, city, ward),
    loginUser: (email: string, password: string) => authStore.login(email, password),
    signInAdmin: (uid: string, email: string) => authStore.signInAdmin(uid, email),
    signOutUser: () => authStore.signOut(),
    addKarma: (points: number) => authStore.addKarma(points),
    incrementReports: () => authStore.incrementReports()
  };
}
