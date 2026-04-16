"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  Loader2,
  LogOut,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type User = {
  id: string;
  name: string;
  email: string;
};

type Task = {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
};

type AuthMode = "login" | "register";

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
    ...options,
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message ?? "Something went wrong.");
  }

  return data as T;
}

export function TaskApp() {
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const openTasks = useMemo(
    () => tasks.filter((task) => !task.completed).length,
    [tasks],
  );

  async function loadTasks() {
    const data = await fetchJson<{ tasks: Task[] }>("/api/tasks");
    setTasks(data.tasks);
  }

  useEffect(() => {
    async function bootstrap() {
      try {
        const data = await fetchJson<{ user: User | null }>("/api/auth/me");
        setUser(data.user);

        if (data.user) {
          await loadTasks();
        }
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Unable to load app.");
      } finally {
        setLoading(false);
      }
    }

    void bootstrap();
  }, []);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const endpoint =
        authMode === "login" ? "/api/auth/login" : "/api/auth/register";
      const data = await fetchJson<{ user: User }>(endpoint, {
        method: "POST",
        body: JSON.stringify(form),
      });

      setUser(data.user);
      setForm((current) => ({ ...current, password: "" }));
      await loadTasks();
      setMessage(authMode === "login" ? "Welcome back." : "Your account is ready.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    setMessage("");

    try {
      await fetchJson<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
      setUser(null);
      setTasks([]);
      setMessage("Signed out.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not log out.");
    } finally {
      setBusy(false);
    }
  }

  async function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = taskTitle.trim();

    if (!title) {
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const data = await fetchJson<{ task: Task }>("/api/tasks", {
        method: "POST",
        body: JSON.stringify({ title }),
      });

      setTasks((current) => [data.task, ...current]);
      setTaskTitle("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not add task.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleTask(task: Task) {
    const nextCompleted = !task.completed;
    setTasks((current) =>
      current.map((item) =>
        item.id === task.id ? { ...item, completed: nextCompleted } : item,
      ),
    );

    try {
      await fetchJson<{ ok: boolean }>(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ completed: nextCompleted }),
      });
    } catch (error) {
      setTasks((current) =>
        current.map((item) =>
          item.id === task.id ? { ...item, completed: task.completed } : item,
        ),
      );
      setMessage(error instanceof Error ? error.message : "Could not update task.");
    }
  }

  async function deleteTask(taskId: string) {
    const previous = tasks;
    setTasks((current) => current.filter((task) => task.id !== taskId));

    try {
      await fetchJson<{ ok: boolean }>(`/api/tasks/${taskId}`, {
        method: "DELETE",
      });
    } catch (error) {
      setTasks(previous);
      setMessage(error instanceof Error ? error.message : "Could not delete task.");
    }
  }

  return (
    <main className="surface-grid min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-6xl items-center">
        <div className="grid w-full gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <section className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-white/80 px-3 py-1 text-sm font-medium text-muted-foreground shadow-sm backdrop-blur">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              Secure local MongoDB workspace
            </div>
            <div className="max-w-xl space-y-4">
              <h1 className="text-4xl font-semibold leading-tight tracking-normal text-slate-950 sm:text-5xl">
                Task Desk
              </h1>
              <p className="text-lg leading-8 text-slate-700">
                Sign in, keep a clean list, and finish the day with every task stored
                in your own MongoDB account.
              </p>
            </div>
            <div className="grid max-w-xl gap-3 sm:grid-cols-3">
              <StatCard icon={CalendarCheck} label="Tasks" value={tasks.length} />
              <StatCard icon={Sparkles} label="Open" value={openTasks} />
              <StatCard
                icon={CheckCircle2}
                label="Done"
                value={tasks.length - openTasks}
              />
            </div>
          </section>

          {loading ? (
            <Card className="min-h-[460px] animate-pulse border-white/70 bg-white/80" />
          ) : user ? (
            <TaskPanel
              user={user}
              tasks={tasks}
              taskTitle={taskTitle}
              message={message}
              busy={busy}
              setTaskTitle={setTaskTitle}
              addTask={addTask}
              toggleTask={toggleTask}
              deleteTask={deleteTask}
              handleLogout={handleLogout}
            />
          ) : (
            <AuthPanel
              authMode={authMode}
              form={form}
              message={message}
              busy={busy}
              setAuthMode={setAuthMode}
              setForm={setForm}
              handleAuth={handleAuth}
            />
          )}
        </div>
      </div>
    </main>
  );
}

function AuthPanel({
  authMode,
  form,
  message,
  busy,
  setAuthMode,
  setForm,
  handleAuth,
}: {
  authMode: AuthMode;
  form: { name: string; email: string; password: string };
  message: string;
  busy: boolean;
  setAuthMode: (mode: AuthMode) => void;
  setForm: React.Dispatch<
    React.SetStateAction<{ name: string; email: string; password: string }>
  >;
  handleAuth: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <Card className="border-white/75 bg-white/90 backdrop-blur">
      <CardHeader>
        <CardTitle>{authMode === "login" ? "Welcome back" : "Create account"}</CardTitle>
        <CardDescription>
          {authMode === "login"
            ? "Use your account to continue to your private task board."
            : "Start with a name, email, and password."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-5 grid grid-cols-2 rounded-md border border-border bg-muted p-1">
          <Button
            type="button"
            variant={authMode === "login" ? "default" : "ghost"}
            onClick={() => setAuthMode("login")}
            className="h-9"
          >
            Login
          </Button>
          <Button
            type="button"
            variant={authMode === "register" ? "default" : "ghost"}
            onClick={() => setAuthMode("register")}
            className="h-9"
          >
            Register
          </Button>
        </div>

        <form className="space-y-4" onSubmit={handleAuth}>
          {authMode === "register" ? (
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                autoComplete="name"
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
                placeholder="Your name"
                required
              />
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(event) =>
                setForm((current) => ({ ...current, email: event.target.value }))
              }
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete={authMode === "login" ? "current-password" : "new-password"}
              value={form.password}
              onChange={(event) =>
                setForm((current) => ({ ...current, password: event.target.value }))
              }
              placeholder="Minimum 6 characters"
              minLength={6}
              required
            />
          </div>

          {message ? (
            <p className="rounded-md bg-secondary px-3 py-2 text-sm text-secondary-foreground">
              {message}
            </p>
          ) : null}

          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {authMode === "login" ? "Login" : "Create account"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function TaskPanel({
  user,
  tasks,
  taskTitle,
  message,
  busy,
  setTaskTitle,
  addTask,
  toggleTask,
  deleteTask,
  handleLogout,
}: {
  user: User;
  tasks: Task[];
  taskTitle: string;
  message: string;
  busy: boolean;
  setTaskTitle: (value: string) => void;
  addTask: (event: FormEvent<HTMLFormElement>) => void;
  toggleTask: (task: Task) => void;
  deleteTask: (taskId: string) => void;
  handleLogout: () => void;
}) {
  return (
    <Card className="border-white/75 bg-white/92 backdrop-blur">
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle>Good to see you, {user.name}</CardTitle>
          <CardDescription>{user.email}</CardDescription>
        </div>
        <Button type="button" variant="outline" onClick={handleLogout} disabled={busy}>
          <LogOut aria-hidden="true" />
          Logout
        </Button>
      </CardHeader>
      <CardContent className="space-y-5">
        <form className="flex flex-col gap-3 sm:flex-row" onSubmit={addTask}>
          <Input
            value={taskTitle}
            onChange={(event) => setTaskTitle(event.target.value)}
            placeholder="Add a task"
            maxLength={120}
            className="h-11"
          />
          <Button type="submit" disabled={busy || !taskTitle.trim()} className="h-11 sm:w-36">
            {busy ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Plus aria-hidden="true" />
            )}
            Add
          </Button>
        </form>

        {message ? (
          <p className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground">
            {message}
          </p>
        ) : null}

        <div className="overflow-hidden rounded-lg border border-border bg-white">
          {tasks.length ? (
            <ul className="divide-y divide-border">
              {tasks.map((task) => (
                <li
                  key={task.id}
                  className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
                >
                  <Checkbox
                    checked={task.completed}
                    onCheckedChange={() => toggleTask(task)}
                    aria-label={`Mark ${task.title} as ${
                      task.completed ? "open" : "complete"
                    }`}
                  />
                  <span
                    className={`min-w-0 flex-1 break-words text-sm font-medium ${
                      task.completed
                        ? "text-muted-foreground line-through"
                        : "text-foreground"
                    }`}
                  >
                    {task.title}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteTask(task.id)}
                    aria-label={`Delete ${task.title}`}
                    title="Delete task"
                  >
                    <Trash2 className="text-destructive" aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex min-h-48 flex-col items-center justify-center gap-3 px-6 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <CheckCircle2 aria-hidden="true" />
              </div>
              <div>
                <p className="font-medium text-foreground">No tasks yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add your first task when you are ready.
                </p>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof CalendarCheck;
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-lg border border-white/70 bg-white/80 p-4 shadow-sm backdrop-blur">
      <Icon className="mb-3 size-5 text-primary" aria-hidden="true" />
      <p className="text-2xl font-semibold text-slate-950">{value}</p>
      <p className="text-sm text-slate-600">{label}</p>
    </div>
  );
}
