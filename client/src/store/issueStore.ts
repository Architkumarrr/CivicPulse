import { useEffect, useState } from "react";
import { CivicIssue } from "../types";
import { notificationStore } from "./notificationStore";

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  const result: ApiResponse<T> = await response.json();
  if (!response.ok || !result.success || result.data === undefined) {
    throw new Error(result.message || `Request failed with status ${response.status}.`);
  }
  return result.data;
}

let currentListeners: (() => void)[] = [];

export const issueStore = {
  issues: [] as CivicIssue[],
  loading: false,
  error: null as string | null,

  subscribe(listener: () => void) {
    currentListeners.push(listener);
    return () => {
      currentListeners = currentListeners.filter(currentListener => currentListener !== listener);
    };
  },

  notify() {
    currentListeners.forEach(listener => listener());
  },

  async fetchIssues() {
    this.loading = true;
    this.error = null;
    this.notify();
    try {
      this.issues = await request<CivicIssue[]>("/api/issues");
    } catch (error) {
      console.error("Could not load civic issues:", error);
      this.error = error instanceof Error ? error.message : "Could not load civic issues.";
    } finally {
      this.loading = false;
      this.notify();
    }
  },

  async reportIssue(payload: Partial<CivicIssue>) {
    this.error = null;
    try {
      const issue = await request<CivicIssue>("/api/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      this.issues = [issue, ...this.issues];
      this.notify();
      return { success: true, data: issue };
    } catch (error) {
      console.error("Could not submit civic report:", error);
      this.error = error instanceof Error ? error.message : "Could not submit civic report.";
      return { success: false, error: this.error };
    }
  },

  async voteIssue(id: string) {
    try {
      const updated = await request<CivicIssue>(`/api/issues/${encodeURIComponent(id)}/vote`, { method: "POST" });
      this.issues = this.issues.map(issue => issue.id === id ? updated : issue);
      this.notify();
      return true;
    } catch (error) {
      console.error("Could not vote for civic issue:", error);
      return false;
    }
  },

  async addComment(id: string, author: string, text: string) {
    try {
      const updated = await request<CivicIssue>(`/api/issues/${encodeURIComponent(id)}/comment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ author, text })
      });
      this.issues = this.issues.map(issue => issue.id === id ? updated : issue);
      notificationStore.add({ type: "community", title: "Community update posted", detail: updated.title });
      this.notify();
      return true;
    } catch (error) {
      console.error("Could not post issue comment:", error);
      return false;
    }
  },

  async updateStatus(id: string, status: CivicIssue["status"], remarks?: string) {
    try {
      const updated = await request<CivicIssue>(`/api/issues/${encodeURIComponent(id)}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, remarks })
      });
      this.issues = this.issues.map(issue => issue.id === id ? updated : issue);
      this.notify();
      return true;
    } catch (error) {
      console.error("Could not update issue status:", error);
      return false;
    }
  }
};

export function useIssueStore() {
  const [issues, setIssues] = useState<CivicIssue[]>(issueStore.issues);
  const [loading, setLoading] = useState<boolean>(issueStore.loading);
  const [error, setError] = useState<string | null>(issueStore.error);

  useEffect(() => {
    const unsubscribe = issueStore.subscribe(() => {
      setIssues([...issueStore.issues]);
      setLoading(issueStore.loading);
      setError(issueStore.error);
    });

    if (issueStore.issues.length === 0) {
      issueStore.fetchIssues();
    }

    return unsubscribe;
  }, []);

  return {
    issues,
    loading,
    error,
    fetchIssues: () => issueStore.fetchIssues(),
    reportIssue: (payload: Partial<CivicIssue>) => issueStore.reportIssue(payload),
    voteIssue: (id: string) => issueStore.voteIssue(id),
    addComment: (id: string, author: string, text: string) => issueStore.addComment(id, author, text),
    updateStatus: (id: string, status: CivicIssue["status"], remarks?: string) => issueStore.updateStatus(id, status, remarks)
  };
}
