import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  UserRoundPlus,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { registerSchema } from "@/lib/schemas";
import api from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import VolumetricClouds from "@/components/VolumetricClouds";

const Register = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", phone: "", password: "" },
  });

  const password = watch("password", "");
  const criteria = [
    password.length >= 12,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^a-zA-Z0-9]/.test(password),
  ];
  const strength = criteria.filter(Boolean).length;

  const onSubmit = async (values) => {
    setServerError("");
    try {
      await api.post("/api/auth/register", values);
      navigate("/login", { state: { registered: true } });
    } catch (error) {
      setServerError(
        error.response?.data?.message ||
          (error.request
            ? "TransitHub could not reach its server. Check that the backend is running."
            : "Unable to register. Please check your details.")
      );
    }
  };

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#54404a] px-4 py-10 sm:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-[3%] bg-cover bg-center"
        style={{
          backgroundImage:
            'linear-gradient(135deg, rgba(84,64,74,0.46), rgba(247,217,198,0.2)), url("/images/hero-cabin-sunset.jpg")',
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

      <div className="relative z-10 mx-auto grid w-full max-w-6xl items-start gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
        <section className="space-y-5 rounded-3xl bg-[radial-gradient(ellipse_at_left,rgba(42,28,34,0.65)_0%,rgba(42,28,34,0.34)_62%,transparent_100%)] p-2 text-white sm:p-4 lg:self-start lg:pt-6">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-[#1d1a1c]/45 px-4 py-1.5 font-urbanist text-xs font-medium tracking-wide backdrop-blur-md">
            <UserRoundPlus size={14} className="text-[#f7c325]" />
            Passenger Enrollment · Milestone 01
          </p>
          <h1 className="font-urbanist text-[clamp(2.4rem,5vw,4.4rem)] font-bold uppercase leading-[0.94] tracking-[-0.02em] drop-shadow-[0_4px_22px_rgba(29,26,28,0.5)]">
            <span className="hero-metal-word block">JOIN THE</span>
            <span className="hero-metal-word block">TRANSIT NETWORK</span>
          </h1>
          <p className="max-w-md rounded-2xl bg-[#1d1a1c]/35 px-4 py-3 text-sm leading-relaxed text-white backdrop-blur-sm">
            Create your passenger account to inspect active coaches, explore
            city corridors, and follow real-time schedule broadcasts.
          </p>
          <div className="inline-flex items-center gap-3 rounded-2xl border border-white/25 bg-[#1d1a1c]/50 px-4 py-3 text-xs text-white backdrop-blur-md">
            <Check size={16} className="text-[#f7c325]" />
            <span>Public registrations receive the Passenger role automatically.</span>
          </div>
        </section>

        <section className="mx-auto w-full max-w-md rounded-[26px] border border-white/60 bg-[rgba(255,255,255,0.92)] p-6 text-[#1d1a1c] shadow-[0_24px_64px_rgba(90,45,40,0.24)] backdrop-blur-xl sm:p-8">
          <div className="mb-5">
            <p className="eyebrow">Create account</p>
            <h2 className="mt-1 font-display text-3xl text-[#1d1a1c]">
              Join TransitHub
            </h2>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            {serverError && (
              <div
                role="alert"
                className="rounded-xl border border-[#ff4d5e]/35 bg-[#ff4d5e]/10 px-4 py-3 text-xs font-medium text-[#be123c]"
              >
                {serverError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="reg-name" className="text-[#1d1a1c]">
                Full name
              </Label>
              <Input
                id="reg-name"
                autoComplete="name"
                placeholder="Your full name"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "reg-name-error" : undefined}
                {...register("name")}
              />
              {errors.name && (
                <p id="reg-name-error" className="text-xs text-[#be123c]">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-email" className="text-[#1d1a1c]">
                Email address
              </Label>
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "reg-email-error" : undefined}
                {...register("email")}
              />
              {errors.email && (
                <p id="reg-email-error" className="text-xs text-[#be123c]">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-phone" className="text-[#1d1a1c]">
                Phone <span className="font-normal text-[#8a7f83]">(optional)</span>
              </Label>
              <Input
                id="reg-phone"
                type="tel"
                autoComplete="tel"
                placeholder="Phone number"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "reg-phone-error" : undefined}
                {...register("phone")}
              />
              {errors.phone && (
                <p id="reg-phone-error" className="text-xs text-[#be123c]">
                  {errors.phone.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-password" className="text-[#1d1a1c]">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="At least 12 characters"
                  className="pr-12"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby="password-help"
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="focus-ring absolute inset-y-0 right-0 inline-flex min-h-11 w-11 items-center justify-center rounded-r-xl text-[#8a7f83] hover:text-[#1d1a1c]"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              <div id="password-help" className="space-y-1.5" aria-live="polite">
                <div className="flex gap-1.5" aria-hidden="true">
                  {criteria.map((met, index) => (
                    <span
                      key={index}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        met ? "bg-[#15803d]" : "bg-[#fbe7da]"
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs text-[#5c5156]">
                  {password.length < 12
                    ? `${12 - password.length} more characters needed`
                    : strength >= 3
                      ? "Strong password"
                      : "Add uppercase, number or symbol for a stronger password"}
                </p>
              </div>
              {errors.password && (
                <p className="text-xs text-[#be123c]">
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
                "Creating account…"
              ) : (
                <>
                  Create passenger account
                  <ArrowRight size={16} />
                </>
              )}
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-[#5c5156]">
            Already registered?{" "}
            <Link
              to="/login"
              className="font-semibold text-[#b45309] underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
};

export default Register;
