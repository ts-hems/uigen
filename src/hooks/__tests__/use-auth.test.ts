import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useAuth } from "@/hooks/use-auth";

// Mock next/navigation
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

// Mock server actions
vi.mock("@/actions", () => ({
  signIn: vi.fn(),
  signUp: vi.fn(),
}));

vi.mock("@/actions/get-projects", () => ({
  getProjects: vi.fn(),
}));

vi.mock("@/actions/create-project", () => ({
  createProject: vi.fn(),
}));

vi.mock("@/lib/anon-work-tracker", () => ({
  getAnonWorkData: vi.fn(),
  clearAnonWork: vi.fn(),
}));

import { signIn as signInAction, signUp as signUpAction } from "@/actions";
import { getProjects } from "@/actions/get-projects";
import { createProject } from "@/actions/create-project";
import { getAnonWorkData, clearAnonWork } from "@/lib/anon-work-tracker";

const mockSignInAction = vi.mocked(signInAction);
const mockSignUpAction = vi.mocked(signUpAction);
const mockGetProjects = vi.mocked(getProjects);
const mockCreateProject = vi.mocked(createProject);
const mockGetAnonWorkData = vi.mocked(getAnonWorkData);
const mockClearAnonWork = vi.mocked(clearAnonWork);

beforeEach(() => {
  vi.clearAllMocks();
  mockGetAnonWorkData.mockReturnValue(null);
});

describe("useAuth", () => {
  describe("initial state", () => {
    it("returns isLoading as false initially", () => {
      const { result } = renderHook(() => useAuth());
      expect(result.current.isLoading).toBe(false);
    });

    it("exposes signIn and signUp functions", () => {
      const { result } = renderHook(() => useAuth());
      expect(typeof result.current.signIn).toBe("function");
      expect(typeof result.current.signUp).toBe("function");
    });
  });

  describe("signIn", () => {
    describe("happy path", () => {
      it("sets isLoading to true during sign in", async () => {
        mockSignInAction.mockImplementation(
          () => new Promise((resolve) => setTimeout(() => resolve({ success: true }), 50))
        );
        mockGetProjects.mockResolvedValue([]);
        mockCreateProject.mockResolvedValue({ id: "new-1" } as any);

        const { result } = renderHook(() => useAuth());

        act(() => {
          result.current.signIn("user@test.com", "password123");
        });

        expect(result.current.isLoading).toBe(true);
      });

      it("resets isLoading to false after sign in completes", async () => {
        mockSignInAction.mockResolvedValue({ success: true });
        mockGetProjects.mockResolvedValue([]);
        mockCreateProject.mockResolvedValue({ id: "new-1" } as any);

        const { result } = renderHook(() => useAuth());

        await act(async () => {
          await result.current.signIn("user@test.com", "password123");
        });

        expect(result.current.isLoading).toBe(false);
      });

      it("returns the result from signInAction", async () => {
        mockSignInAction.mockResolvedValue({ success: true });
        mockGetProjects.mockResolvedValue([{ id: "proj-1" }] as any);

        const { result } = renderHook(() => useAuth());

        let returnValue: any;
        await act(async () => {
          returnValue = await result.current.signIn("user@test.com", "password123");
        });

        expect(returnValue).toEqual({ success: true });
      });

      it("navigates to existing project after successful sign in", async () => {
        mockSignInAction.mockResolvedValue({ success: true });
        mockGetProjects.mockResolvedValue([{ id: "proj-abc" }, { id: "proj-xyz" }] as any);

        const { result } = renderHook(() => useAuth());

        await act(async () => {
          await result.current.signIn("user@test.com", "password123");
        });

        expect(mockPush).toHaveBeenCalledWith("/proj-abc");
      });

      it("creates a new project and navigates to it when no projects exist", async () => {
        mockSignInAction.mockResolvedValue({ success: true });
        mockGetProjects.mockResolvedValue([]);
        mockCreateProject.mockResolvedValue({ id: "brand-new" } as any);

        const { result } = renderHook(() => useAuth());

        await act(async () => {
          await result.current.signIn("user@test.com", "password123");
        });

        expect(mockCreateProject).toHaveBeenCalledWith(
          expect.objectContaining({ messages: [], data: {} })
        );
        expect(mockPush).toHaveBeenCalledWith("/brand-new");
      });
    });

    describe("with anonymous work", () => {
      it("saves anon work as a new project and navigates to it", async () => {
        const anonWork = {
          messages: [{ role: "user", content: "hello" }],
          fileSystemData: { "/": { type: "directory" } },
        };
        mockGetAnonWorkData.mockReturnValue(anonWork);
        mockSignInAction.mockResolvedValue({ success: true });
        mockCreateProject.mockResolvedValue({ id: "saved-anon" } as any);

        const { result } = renderHook(() => useAuth());

        await act(async () => {
          await result.current.signIn("user@test.com", "password123");
        });

        expect(mockCreateProject).toHaveBeenCalledWith({
          name: expect.stringContaining("Design from"),
          messages: anonWork.messages,
          data: anonWork.fileSystemData,
        });
        expect(mockClearAnonWork).toHaveBeenCalled();
        expect(mockPush).toHaveBeenCalledWith("/saved-anon");
      });

      it("does not fetch existing projects when anon work is present", async () => {
        mockGetAnonWorkData.mockReturnValue({
          messages: [{ role: "user", content: "hi" }],
          fileSystemData: {},
        });
        mockSignInAction.mockResolvedValue({ success: true });
        mockCreateProject.mockResolvedValue({ id: "anon-proj" } as any);

        const { result } = renderHook(() => useAuth());

        await act(async () => {
          await result.current.signIn("user@test.com", "password123");
        });

        expect(mockGetProjects).not.toHaveBeenCalled();
      });

      it("skips anon work flow when messages array is empty", async () => {
        mockGetAnonWorkData.mockReturnValue({ messages: [], fileSystemData: {} });
        mockSignInAction.mockResolvedValue({ success: true });
        mockGetProjects.mockResolvedValue([{ id: "existing" }] as any);

        const { result } = renderHook(() => useAuth());

        await act(async () => {
          await result.current.signIn("user@test.com", "password123");
        });

        expect(mockGetProjects).toHaveBeenCalled();
        expect(mockPush).toHaveBeenCalledWith("/existing");
      });
    });

    describe("error states", () => {
      it("does not navigate when sign in fails", async () => {
        mockSignInAction.mockResolvedValue({ success: false, error: "Invalid credentials" });

        const { result } = renderHook(() => useAuth());

        await act(async () => {
          await result.current.signIn("user@test.com", "wrong-password");
        });

        expect(mockPush).not.toHaveBeenCalled();
      });

      it("resets isLoading to false even when sign in throws", async () => {
        mockSignInAction.mockRejectedValue(new Error("Network error"));

        const { result } = renderHook(() => useAuth());

        await act(async () => {
          await result.current.signIn("user@test.com", "password123").catch(() => {});
        });

        expect(result.current.isLoading).toBe(false);
      });

      it("propagates errors thrown by signInAction", async () => {
        mockSignInAction.mockRejectedValue(new Error("Server down"));

        const { result } = renderHook(() => useAuth());

        await expect(
          act(async () => {
            await result.current.signIn("user@test.com", "password123");
          })
        ).rejects.toThrow("Server down");
      });

      it("returns the error result from signInAction", async () => {
        mockSignInAction.mockResolvedValue({ success: false, error: "Invalid credentials" });

        const { result } = renderHook(() => useAuth());

        let returnValue: any;
        await act(async () => {
          returnValue = await result.current.signIn("user@test.com", "bad-pass");
        });

        expect(returnValue).toEqual({ success: false, error: "Invalid credentials" });
      });
    });
  });

  describe("signUp", () => {
    describe("happy path", () => {
      it("sets isLoading to true during sign up", async () => {
        mockSignUpAction.mockImplementation(
          () => new Promise((resolve) => setTimeout(() => resolve({ success: true }), 50))
        );
        mockGetProjects.mockResolvedValue([]);
        mockCreateProject.mockResolvedValue({ id: "new-1" } as any);

        const { result } = renderHook(() => useAuth());

        act(() => {
          result.current.signUp("new@test.com", "password123");
        });

        expect(result.current.isLoading).toBe(true);
      });

      it("resets isLoading to false after sign up completes", async () => {
        mockSignUpAction.mockResolvedValue({ success: true });
        mockGetProjects.mockResolvedValue([]);
        mockCreateProject.mockResolvedValue({ id: "new-1" } as any);

        const { result } = renderHook(() => useAuth());

        await act(async () => {
          await result.current.signUp("new@test.com", "password123");
        });

        expect(result.current.isLoading).toBe(false);
      });

      it("navigates to a new project after successful sign up when no projects exist", async () => {
        mockSignUpAction.mockResolvedValue({ success: true });
        mockGetProjects.mockResolvedValue([]);
        mockCreateProject.mockResolvedValue({ id: "first-proj" } as any);

        const { result } = renderHook(() => useAuth());

        await act(async () => {
          await result.current.signUp("new@test.com", "password123");
        });

        expect(mockPush).toHaveBeenCalledWith("/first-proj");
      });

      it("returns the result from signUpAction", async () => {
        mockSignUpAction.mockResolvedValue({ success: true });
        mockGetProjects.mockResolvedValue([]);
        mockCreateProject.mockResolvedValue({ id: "p1" } as any);

        const { result } = renderHook(() => useAuth());

        let returnValue: any;
        await act(async () => {
          returnValue = await result.current.signUp("new@test.com", "password123");
        });

        expect(returnValue).toEqual({ success: true });
      });
    });

    describe("error states", () => {
      it("does not navigate when sign up fails", async () => {
        mockSignUpAction.mockResolvedValue({ success: false, error: "Email already registered" });

        const { result } = renderHook(() => useAuth());

        await act(async () => {
          await result.current.signUp("existing@test.com", "password123");
        });

        expect(mockPush).not.toHaveBeenCalled();
      });

      it("resets isLoading to false even when sign up throws", async () => {
        mockSignUpAction.mockRejectedValue(new Error("Network error"));

        const { result } = renderHook(() => useAuth());

        await act(async () => {
          await result.current.signUp("new@test.com", "password123").catch(() => {});
        });

        expect(result.current.isLoading).toBe(false);
      });

      it("returns the error result from signUpAction", async () => {
        mockSignUpAction.mockResolvedValue({ success: false, error: "Email already registered" });

        const { result } = renderHook(() => useAuth());

        let returnValue: any;
        await act(async () => {
          returnValue = await result.current.signUp("existing@test.com", "password123");
        });

        expect(returnValue).toEqual({ success: false, error: "Email already registered" });
      });
    });
  });
});
