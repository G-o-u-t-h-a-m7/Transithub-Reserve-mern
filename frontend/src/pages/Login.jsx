import { createElement, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Radio,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/useAuth";
import { loginSchema } from "@/lib/schemas";
import api from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import VolumetricClouds from "@/components/VolumetricClouds";

const roles = {
  passenger: {
    title: "Passenger portal",
    eyebrow: "TRAVEL ACCESS",
    icon: UserRound,
    description:
      "Browse active coaches, explore city corridors, and inspect published departure schedules.",
  },
  admin: {
    title: "Fleet command",
    eyebrow: "OPERATIONS ACCESS",
    icon: ShieldCheck,
    description:
      "Orchestrate vehicles, seat matrices, routes, and trip timetables with live Socket.IO sync.",
  },
};

const Login = () => {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeRole, setActiveRole] = useState("passenger");
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");
  const role = roles[activeRole];
  const RoleIcon = role.icon;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values) => {
    setServerError("");
    try {
      const response = await api.post("/api/auth/login", values);
      setUser(response.data?.user || null);
      navigate("/", { replace: true });
    } catch (error) {
      setServerError(
        error.response?.data?.message ||
          (error.request
            ? "TransitHub could not reach its server. Check that the backend is running."
            : "Unable to sign in. Please try again.")
      );
    }
  };

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#54404a] px-4 py-10 sm:px-8">
      {/* Sunset Coach Backdrop + Top Mauve Tint + Screen-Blended Clouds */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-[3%] bg-cover bg-center"
        style={{
          backgroundImage:
            'linear-gradient(135deg, rgba(84,64,74,0.46), rgba(247,217,198,0.2)), url("/images/hero-coach-viaduct.jpg")',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(58,40,48,0.62) 0%, rgba(58,40,48,0.28) 42%, transparent 72%)",
        }}
      />
      <VolumetricClouds />

      <div className="relative z-10 mx-auto grid w-full max-w-6xl items-start gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
        {/* Left Editorial Frosted Showcase */}
        <section className="space-y-6 rounded-3xl bg-[radial-gradient(ellipse_at_left,rgba(42,28,34,0.65)_0%,rgba(42,28,34,0.34)_62%,transparent_100%)] p-2 text-white sm:p-4 lg:self-start lg:pt-6">
          <Link
            to="/login"
            className="focus-ring inline-flex items-center gap-2.5 rounded-full border border-white/35 bg-[#1d1a1c]/45 px-4 py-1.5 backdrop-blur-md"
          >
            <Radio size={14} className="text-[#f7c325]" />
            <span className="font-urbanist text-sm font-light tracking-wide">
              TransitHub · Milestone 01
            </span>
          </Link>

          <h1 className="font-urbanist text-[clamp(2.5rem,5.4vw,4.75rem)] font-bold uppercase leading-[0.94] tracking-[-0.02em] drop-shadow-[0_4px_22px_rgba(29,26,28,0.5)]">
            <span className="hero-metal-word block">A CLEARER VIEW</span>
            <span className="hero-metal-word block">OF EVERY JOURNEY</span>
          </h1>

          <p className="max-w-md rounded-2xl bg-[#1d1a1c]/35 px-4 py-3 text-sm leading-relaxed text-white backdrop-blur-sm sm:text-base">
            {role.description}
          </p>
        </section>

        {/* Right Harmonized Translucent Ivory Card */}
        <section className="mx-auto w-full max-w-md rounded-[26px] border border-white/60 bg-[rgba(255,255,255,0.92)] p-6 text-[#1d1a1c] shadow-[0_24px_64px_rgba(90,45,40,0.24)] backdrop-blur-xl sm:p-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="eyebrow">{role.eyebrow}</p>
              <h2 className="mt-1 font-display text-3xl text-[#1d1a1c]">
                Sign in
              </h2>
            </div>
            <span className="grid size-11 place-items-center rounded-2xl bg-[#fbe7da] text-[#1d1a1c]">
              <RoleIcon size={19} />
            </span>
          </div>

          {/* Sliding Role Switcher */}
          <div
            className="relative mb-6 grid grid-cols-2 rounded-full border border-[rgba(29,26,28,0.1)] bg-[#fdf0e7] p-1"
            role="tablist"
            aria-label="Sign-in portal"
          >
            <span
              aria-hidden="true"
              className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#1d1a1c] shadow-sm transition-transform duration-300 ${
                activeRole === "admin" ? "translate-x-full" : "translate-x-0"
              }`}
            />
            {[
              ["passenger", UserRound, "Passenger"],
              ["admin", ShieldCheck, "Admin"],
            ].map(([key, IconComponent, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={activeRole === key}
                onClick={() => {
                  setActiveRole(key);
                  setServerError("");
                }}
                className={`relative z-10 flex min-h-10 items-center justify-center gap-2 rounded-full text-xs font-semibold transition-colors ${
                  activeRole === key
                    ? "text-white"
                    : "text-[#5c5156] hover:text-[#1d1a1c]"
                }`}
              >
                {createElement(IconComponent, {
                  size: 15,
                  "aria-hidden": "true",
                })}
                {label}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            {location.state?.registered && (
              <p
                role="status"
                className="rounded-xl border border-[#15803d]/30 bg-[#15803d]/10 px-4 py-3 text-xs font-medium text-[#15803d]"
              >
                Account created. Sign in with your new passenger account.
              </p>
            )}
            {serverError && (
              <div
                role="alert"
                className="rounded-xl border border-[#ff4d5e]/35 bg-[#ff4d5e]/10 px-4 py-3 text-xs font-medium text-[#be123c]"
              >
                {serverError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="login-email" className="text-[#1d1a1c]">
                Email address
              </Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="username"
                placeholder="name@example.com"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "login-email-error" : undefined}
                {...register("email")}
              />
              {errors.email && (
                <p id="login-email-error" className="text-xs text-[#be123c]">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password" className="text-[#1d1a1c]">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="pr-12"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password ? "login-password-error" : undefined
                  }
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="focus-ring absolute inset-y-0 right-0 flex min-h-11 w-11 items-center justify-center rounded-r-xl text-[#8a7f83] hover:text-[#1d1a1c]"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {errors.password && (
                <p
                  id="login-password-error"
                  className="text-xs text-[#be123c]"
                >
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="default"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                "Signing in…"
              ) : (
                <>
                  Continue as {activeRole === "admin" ? "Admin" : "Passenger"}
                  <ArrowRight size={16} />
                </>
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-[#5c5156]">
            {activeRole === "admin"
              ? "Admin accounts are seeded on the backend. Need a passenger account? "
              : "New passenger? "}
            <Link
              to="/register"
              className="font-semibold text-[#b45309] underline-offset-4 hover:underline"
            >
              Create an account
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
};

export default Login;
