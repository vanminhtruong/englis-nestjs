import { io, Socket } from "socket.io-client";
import { useAuthStore } from "../stores/auth.store";
import { watch } from "vue";
import { backendOrigin, ensureBackendOrigin, usesRuntimeBackend } from "../utils/backendRuntime";

// Use the production API endpoint for realtime updates unless explicitly overridden.
const isLan = import.meta.env.MODE === "lan";
const socketUrl = (api: string) => isLan ? window.location.origin
  : usesRuntimeBackend ? api : import.meta.env.VITE_WS_URL || api;

class WebSocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Set<Function>> = new Map();

  private connectedOrigin = "";
  private requested = false;
  private generation = 0;
  private hasConnected = false;

  constructor() {
    watch(backendOrigin, () => {
      if (this.requested) void this.connect();
    });
  }

  async connect() {
    this.requested = true;
    const attempt = ++this.generation;
    let endpoint: string;
    try { endpoint = socketUrl(await ensureBackendOrigin()); }
    catch {
      if (attempt === this.generation) {
        this.socket?.disconnect();
        this.socket = null;
        this.connectedOrigin = "";
      }
      return;
    }
    if (attempt !== this.generation || !this.requested) return;
    const authStore = useAuthStore();
    if (!authStore.token || !endpoint) return;
    if (this.socket && this.connectedOrigin === endpoint) {
      if (!this.socket.connected) this.socket.connect();
      return;
    }
    this.socket?.disconnect();
    this.connectedOrigin = endpoint;
    this.socket = io(endpoint, {
      path: isLan ? "/api/socket.io/" : "/socket.io/",
      auth: {
        token: authStore.token,
      },
      transports: ["websocket", "polling"],
    });

    this.socket.on("connect", () => {
      // Catch up if changes arrived while this browser was disconnected or
      // discovery switched between the paired backends.
      if (this.hasConnected) this.notifyListeners("replica:changed", {});
      this.hasConnected = true;
      console.log("WebSocket connected");
    });

    this.socket.on("disconnect", () => {
      console.log("WebSocket disconnected");
    });

    this.socket.on("connect_error", () => {
      if (usesRuntimeBackend) void ensureBackendOrigin(true).catch(() => {});
    });

    // Setup event listeners
    this.setupEventListeners();
  }

  disconnect() {
    this.requested = false;
    this.generation++;
    this.connectedOrigin = "";
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.hasConnected = false;
    this.listeners.clear();
  }

  private setupEventListeners() {
    if (!this.socket) return;

    const events = [
      "replica:changed",
      "user:connected",
      "user:disconnected",
      "vocabulary:created",
      "vocabulary:updated",
      "vocabulary:synonym-selected",
      "vocabulary:learning-status-changed",
      "vocabulary:deleted",
      "vocabulary:pinned",
      "vocabulary:bydate:refresh",
      "practice:completed",
      "user:typing",
      "user:theme:changed",
      "history:created",
      "history:deleted",
      // category realtime events
      "category:created",
      "category:updated",
      "category:deleted",
      "category:pinned",
      "category:bulk-changed",
      // tag realtime events
      "tag:created",
      "tag:updated",
      "tag:deleted",
      "user:profile:updated",
      "user:layout:changed",
      // data sharing
      "data-share:received",
      "data-share:responded",
      "data-share:cancelled",
    ];

    events.forEach((event) => {
      this.socket!.on(event, (data) => {
        this.notifyListeners(event, data);
      });
    });
  }

  on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
  }

  off(event: string, callback: Function) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.delete(callback);
    }
  }

  emit(event: string, data: any) {
    if (this.socket) {
      this.socket.emit(event, data);
    }
  }

  private notifyListeners(event: string, data: any) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach((callback) => callback(data));
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

export const websocketService = new WebSocketService();
