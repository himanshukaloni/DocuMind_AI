import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signOut,
} from "firebase/auth";

import { auth } from "@/lib/firebase";
import { authService } from "@/services/authService";
import { useToast } from "@/components/ui/use-toast";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Loader2,
  ArrowRight,
  UserRound,
  Mail,
  Lock,
  ShieldCheck,
} from "lucide-react";

export default function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(false);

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

    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();

    if (!name) {
      toast({
        variant: "destructive",
        title: "Name required",
        description: "Please enter your full name.",
      });
      return;
    }

    if (!email) {
      toast({
        variant: "destructive",
        title: "Email required",
        description: "Please enter your email address.",
      });
      return;
    }

    if (form.password.length < 8) {
      toast({
        variant: "destructive",
        title: "Invalid password",
        description: "Password must be at least 8 characters.",
      });
      return;
    }

    if (form.password !== form.confirmPassword) {
      toast({
        variant: "destructive",
        title: "Passwords don't match",
        description: "Please make sure both passwords are the same.",
      });
      return;
    }

    setLoading(true);

    try {
      /*
       * Firebase creates the account and temporarily signs
       * the user in.
       */
      const credential = await createUserWithEmailAndPassword(
        auth,
        email,
        form.password
      );

      /*
       * Get Firebase ID token while the temporary session
       * is active.
       */
      const idToken = await credential.user.getIdToken(true);

      /*
       * Backend creates a short-lived verification session.
       */
      const data = await authService.createFirebaseRegistration({
        idToken,
        name,
      });

      /*
       * Verification email redirects back to our frontend.
       */
      const continueUrl = `${window.location.origin}/finish-signin?verificationToken=${encodeURIComponent(
        data.verificationToken
      )}`;

      await sendEmailVerification(credential.user, {
        url: continueUrl,
        handleCodeInApp: true,
      });

      /*
       * User must NOT remain logged in before verification.
       */
      await signOut(auth);

      localStorage.removeItem("token");
      localStorage.removeItem("user");

      localStorage.setItem("pendingVerificationEmail", email);
      localStorage.setItem("pendingVerificationName", name);

      toast({
        title: "Verification email sent",
        description:
          "Verification link sent to your email. Verify before logging in.",
      });

      navigate("/login");
    } catch (error) {
      console.error("Registration error:", error);

      let message = "Unable to create your account.";

      switch (error.code) {
        case "auth/email-already-in-use":
          message =
            "An account with this email already exists. Please login instead.";
          break;

        case "auth/invalid-email":
          message = "Please enter a valid email address.";
          break;

        case "auth/weak-password":
          message = "Password must be at least 6 characters.";
          break;

        case "auth/operation-not-allowed":
          message =
            "Email/password authentication is not enabled in Firebase.";
          break;

        default:
          message =
            error.response?.data?.message ||
            error.message ||
            message;
      }

      try {
        await signOut(auth);
      } catch {
        // Ignore Firebase cleanup errors
      }

      toast({
        variant: "destructive",
        title: "Registration failed",
        description: message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-7">
      <div>
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border bg-background">
          <ShieldCheck className="h-6 w-6" />
        </div>

        <h1 className="text-3xl font-bold tracking-tight">
          Create account
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Create your account and verify your email to continue.
        </p>
      </div>

      <form onSubmit={submit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="name">Full name</Label>

          <div className="relative">
            <UserRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              id="name"
              name="name"
              type="text"
              placeholder="Your full name"
              value={form.name}
              onChange={handleChange}
              className="pl-10"
              autoComplete="name"
              disabled={loading}
            />
          </div>
        </div>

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
              disabled={loading}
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
              placeholder="Minimum 8 characters"
              value={form.password}
              onChange={handleChange}
              className="pl-10"
              autoComplete="new-password"
              disabled={loading}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">
            Confirm password
          </Label>

          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              placeholder="Repeat your password"
              value={form.confirmPassword}
              onChange={handleChange}
              className="pl-10"
              autoComplete="new-password"
              disabled={loading}
            />
          </div>
        </div>

        <Button
          type="submit"
          className="w-full"
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Creating account...
            </>
          ) : (
            <>
              Create account
              <ArrowRight className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-medium text-foreground underline underline-offset-4"
        >
          Login
        </Link>
      </p>
    </div>
  );
}