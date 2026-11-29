import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  signInWithEmailAndPassword,
  sendEmailVerification,
  signOut,
} from "firebase/auth";

import { auth } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/use-toast";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Loader2,
  ArrowRight,
  Mail,
  Lock,
  ShieldCheck,
} from "lucide-react";

export default function Login() {
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const submit = async (e) => {
    e.preventDefault();

    const email = form.email.trim().toLowerCase();

    if (!email || !form.password) {
      toast({
        variant: "destructive",
        title: "Missing details",
        description: "Enter your email and password.",
      });
      return;
    }

    setLoading(true);

    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        email,
        form.password
      );

      const firebaseUser = credential.user;

      if (!firebaseUser.emailVerified) {
        await signOut(auth);

        localStorage.removeItem("token");
        localStorage.removeItem("user");

        toast({
          variant: "destructive",
          title: "Email not verified",
          description:
            "Please verify your email first. You can resend the verification email below.",
        });

        return;
      }

      await login(firebaseUser);

      localStorage.removeItem("pendingVerificationEmail");
      localStorage.removeItem("pendingVerificationName");

      toast({
        title: "Login successful",
        description: "Welcome back!",
      });

      navigate("/dashboard");
    } catch (error) {
      console.error("Login error:", error);

      let message = "Invalid email or password.";

      switch (error.code) {
        case "auth/invalid-credential":
          message = "Invalid email or password.";
          break;

        case "auth/user-not-found":
          message = "No account exists with this email.";
          break;

        case "auth/wrong-password":
          message = "Incorrect password.";
          break;

        case "auth/invalid-email":
          message = "Please enter a valid email address.";
          break;

        case "auth/too-many-requests":
          message =
            "Too many login attempts. Please try again later.";
          break;

        case "auth/user-disabled":
          message = "This account has been disabled.";
          break;

        default:
          message =
            error.response?.data?.message ||
            error.message ||
            message;
      }

      toast({
        variant: "destructive",
        title: "Login failed",
        description: message,
      });
    } finally {
      setLoading(false);
    }
  };

  const resendVerification = async () => {
    const email = form.email.trim().toLowerCase();

    if (!email || !form.password) {
      toast({
        variant: "destructive",
        title: "Enter your credentials",
        description:
          "Enter your email and password first.",
      });

      return;
    }

    setResending(true);

    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        email,
        form.password
      );

      const firebaseUser = credential.user;

      if (firebaseUser.emailVerified) {
        await signOut(auth);

        toast({
          title: "Email already verified",
          description: "You can login normally now.",
        });

        return;
      }

      await sendEmailVerification(firebaseUser);

      await signOut(auth);

      toast({
        title: "Verification email sent",
        description:
          "Check your inbox and click the verification link.",
      });
    } catch (error) {
      console.error("Resend verification error:", error);

      let message = "Unable to resend verification email.";

      if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/wrong-password"
      ) {
        message = "Invalid email or password.";
      } else if (error.code === "auth/too-many-requests") {
        message =
          "Too many attempts. Please try again later.";
      } else if (error.code === "auth/user-not-found") {
        message = "No account exists with this email.";
      }

      toast({
        variant: "destructive",
        title: "Could not resend email",
        description: message,
      });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="space-y-7">
      <div>
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border bg-background">
          <ShieldCheck className="h-6 w-6" />
        </div>

        <h1 className="text-3xl font-bold tracking-tight">
          Welcome back
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Login to access your AI Knowledge Base.
        </p>
      </div>

      <form onSubmit={submit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>

          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              className="pl-10"
              autoComplete="email"
              disabled={loading || resending}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>

          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              id="password"
              name="password"
              type="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
              className="pl-10"
              autoComplete="current-password"
              disabled={loading || resending}
            />
          </div>
        </div>

        <Button
          type="submit"
          className="w-full"
          disabled={loading || resending}
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Logging in...
            </>
          ) : (
            <>
              Login
              <ArrowRight className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <button
        type="button"
        onClick={resendVerification}
        disabled={loading || resending}
        className="w-full text-center text-sm font-medium underline underline-offset-4 hover:opacity-70 disabled:opacity-50"
      >
        {resending
          ? "Sending verification email..."
          : "Resend verification email"}
      </button>

      <p className="text-center text-sm text-muted-foreground">
        Don't have an account?{" "}
        <Link
          to="/register"
          className="font-medium text-foreground underline underline-offset-4"
        >
          Create account
        </Link>
      </p>
    </div>
  );
}