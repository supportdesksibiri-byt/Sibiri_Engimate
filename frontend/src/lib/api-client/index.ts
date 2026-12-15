import type {
  ApiError,
  ChangePasswordInput,
  ProfileInput,
  ForgotInput,
  GoogleRegisterInput,
  LoginInput,
  OnboardingInput,
  PublicUser,
  RegisterInput,
  ResetPasswordInput,
  VerifyOtpInput,
  VerifyResetInput,
  ContactInput,
} from "@/shared";

export class ApiRequestError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export type AuthResult = { user: PublicUser; accessToken: string };
type VerificationResult = AuthResult | { approvalPending: true };

export type ClientOptions = {
  baseUrl?: string;
  /** called whenever a refresh yields a new session (or null when refresh fails) so the app can sync auth state */
  onSession?: (s: AuthResult | null) => void;
};

/** Typed fetch wrapper: bearer access token in memory, refresh cookie (httpOnly) handled by the browser. */
export function createApiClient({ baseUrl = "/api/v1", onSession }: ClientOptions = {}) {
  let accessToken: string | null = null;
  let refreshing: Promise<AuthResult | null> | null = null;

  const raw = async (path: string, init: RequestInit & { json?: unknown } = {}) => {
    const headers = new Headers(init.headers);
    if (init.json !== undefined) headers.set("content-type", "application/json");
    if (accessToken) headers.set("authorization", `Bearer ${accessToken}`);
    return fetch(baseUrl + path, {
      ...init,
      headers,
      credentials: "include",
      body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
    });
  };

  async function parse<T>(res: Response): Promise<T> {
    const body = (await res.json().catch(() => ({}))) as { data?: T } & Partial<ApiError>;
    if (!res.ok) {
      throw new ApiRequestError(
        res.status,
        body.error?.code ?? "UNKNOWN",
        body.error?.message ?? res.statusText,
        body.error?.details,
      );
    }
    return body.data as T;
  }

  /** Single-flight refresh so parallel 401s trigger one refresh call. */
  const refresh = (): Promise<AuthResult | null> => {
    refreshing ??= raw("/auth/refresh", { method: "POST" })
      .then(async (res) => {
        if (!res.ok) throw new Error("refresh failed");
        const s = await parse<AuthResult>(res);
        accessToken = s.accessToken;
        onSession?.(s);
        return s;
      })
      .catch(() => {
        accessToken = null;
        onSession?.(null);
        return null;
      })
      .finally(() => (refreshing = null));
    return refreshing;
  };

  /** Sends the request, signing in again once if the access token has expired. */
  async function send(
    path: string,
    init: RequestInit & { json?: unknown },
    retry = true,
  ): Promise<Response> {
    const res = await raw(path, init);
    if (res.status === 401 && retry && !path.startsWith("/auth/")) {
      if (await refresh()) return send(path, init, false);
    }
    return res;
  }

  const request = async <T>(path: string, init: RequestInit & { json?: unknown } = {}) =>
    parse<T>(await send(path, init));

  /** For replies that are read bit by bit. Errors are thrown the same way as in request(). */
  async function stream(path: string, init: RequestInit & { json?: unknown } = {}) {
    const res = await send(path, init);
    if (!res.ok) await parse(res);
    return res;
  }

  const post = <T>(path: string, json?: unknown) => request<T>(path, { method: "POST", json });
  const adopt = (s: AuthResult) => ((accessToken = s.accessToken), s);

  return {
    setAccessToken: (t: string | null) => (accessToken = t),
    refresh,
    request,
    stream,
    auth: {
      googleStart: () => post<{ url: string }>("/auth/google/start", { consent: true }),
      googleStatus: () => request<{ enabled: boolean }>("/auth/google/status"),
      googleProfile: () => request<{ email: string; name: string }>("/auth/google/profile"),
      googleRegister: async (input: GoogleRegisterInput) => {
        const result = adopt(await post<AuthResult>("/auth/google/register", input));
        onSession?.(result);
        return result;
      },
      register: (i: RegisterInput) => post<{ email: string }>("/auth/register", i),
      verify: async (i: VerifyOtpInput) => {
        const result = await post<VerificationResult>("/auth/verify", i);
        return "approvalPending" in result ? result : adopt(result);
      },
      login: async (i: LoginInput) => adopt(await post<AuthResult>("/auth/login", i)),
      logout: async () => {
        await post("/auth/logout");
        accessToken = null;
      },
      forgot: (i: ForgotInput) => post<{ message: string }>("/auth/forgot", i),
      verifyReset: (i: VerifyResetInput) => post<{ resetToken: string }>("/auth/verify-reset", i),
      reset: async (i: ResetPasswordInput) => {
        const result = await post<{ message: string }>("/auth/reset", i);
        accessToken = null;
        onSession?.(null);
        return result;
      },
    },
    me: () => request<PublicUser>("/me"),
    updateProfile: (input: ProfileInput) =>
      request<PublicUser>("/me/profile", { method: "PATCH", json: input }),
    /** The server ends every session and starts a new one for this device. */
    changePassword: async (input: ChangePasswordInput) => {
      const session = adopt(await post<AuthResult>("/me/password", input));
      onSession?.(session);
      return session;
    },
    updateOnboarding: (input: OnboardingInput) =>
      request<PublicUser>("/me/onboarding", { method: "PATCH", json: input }),
    academics: {
      universities: () => request<{ _id: string; name: string }[]>("/universities"),
      branches: () => request<{ _id: string; name: string }[]>("/branches"),
    },
    contact: (i: ContactInput) => post<{ received: boolean }>("/contact", i),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
