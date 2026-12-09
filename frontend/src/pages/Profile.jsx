import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheck, User as UserIcon, UserCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/useAuth";
import { profileSchema } from "@/lib/schemas";
import api from "@/services/api";
import ImageDropzone from "@/components/ImageDropzone";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const Profile = () => {
  const { user, loading, setUser } = useAuth();
  const [selectedFile, setSelectedFile] = useState(null);
  const [serverError, setServerError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || "",
      phone: user?.phone || "",
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        name: user.name || "",
        phone: user.phone || "",
      });
    }
  }, [user, reset]);

  const onSubmit = async (values) => {
    setServerError("");
    setSuccessMsg("");
    try {
      const formData = new FormData();
      formData.append("name", values.name);
      formData.append("phone", values.phone || "");
      if (selectedFile) {
        formData.append("file", selectedFile);
      }

      const response = await api.put("/api/auth/profile", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setUser(response.data?.user || null);
      setSelectedFile(null);
      setSuccessMsg("Profile updated successfully.");
    } catch (error) {
      setServerError(
        error.response?.data?.message || "Failed to update profile."
      );
    }
  };

  if (loading) {
    return <p className="text-sm text-[#5c5156]">Loading profile…</p>;
  }

  if (!user) {
    return (
      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>Authentication Required</CardTitle>
          <CardDescription>
            Please sign in to view and manage your profile.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link to="/login">
            <Button>Go to Login</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const isAdmin = user.role === "admin";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="eyebrow">Account Identity</p>
        <h1 className="page-title mt-2">My Profile</h1>
        <p className="mt-1 text-sm text-[#5c5156]">
          View your account details and update contact information.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-4 border-b border-[rgba(29,26,28,0.08)] pb-5">
          {user.imageUrl ? (
            <img
              src={user.imageUrl}
              alt={user.name}
              className="size-16 rounded-full border border-[rgba(29,26,28,0.12)] object-cover"
            />
          ) : (
            <div className="flex size-16 items-center justify-center rounded-full border border-[rgba(29,26,28,0.12)] bg-[#fbe7da] text-[#1d1a1c]">
              <UserIcon className="size-7" />
            </div>
          )}
          <div>
            <CardTitle>{user.name}</CardTitle>
            <CardDescription>{user.email}</CardDescription>
            <span
              className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                isAdmin
                  ? "bg-[#1d1a1c] text-white"
                  : "bg-[#f7d9c6] text-[#1d1a1c]"
              }`}
            >
              {isAdmin ? (
                <ShieldCheck className="size-3" />
              ) : (
                <UserCheck className="size-3" />
              )}
              {user.role}
            </span>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {serverError && (
              <div
                role="alert"
                className="rounded-xl border border-[#ff4d5e]/35 bg-[#ff4d5e]/10 px-3.5 py-2.5 text-sm text-[#be123c]"
              >
                {serverError}
              </div>
            )}
            {successMsg && (
              <div
                role="status"
                className="rounded-xl border border-[#15803d]/30 bg-[#15803d]/10 px-3.5 py-2.5 text-sm text-[#15803d]"
              >
                {successMsg}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Full Name</Label>
              <Input id="profile-name" {...register("name")} />
              {errors.name && (
                <p className="text-xs text-[#be123c]">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-phone">Phone Number</Label>
              <Input id="profile-phone" {...register("phone")} />
              {errors.phone && (
                <p className="text-xs text-[#be123c]">{errors.phone.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-photo">Profile Photo (Optional)</Label>
              <ImageDropzone
                id="profile-photo"
                label="Upload new profile photo"
                file={selectedFile}
                onFile={setSelectedFile}
                currentUrl={user.imageUrl}
              />
            </div>

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving changes…" : "Save Profile"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Profile;
