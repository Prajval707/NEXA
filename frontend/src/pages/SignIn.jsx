import React, { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserDataContext } from "../context/userDataContext";
import { getApiErrorMessage } from "../api/client";
import { signIn } from "../api/auth";
import AuthShell from "../components/auth/AuthShell";
import Button from "../components/ui/Button";
import InputField from "../components/ui/InputField";
import AlertBanner from "../components/ui/AlertBanner";

const SignIn = () => {
  const { setUserData } = useContext(UserDataContext);
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Please enter your email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      const result = await signIn({ email: trimmedEmail, password });
      setUserData(result.data);
      navigate("/");
    } catch (err) {
      setError(getApiErrorMessage(err, "Sign in failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to talk to your NEXA assistant."
      footerPrompt="Don't have an account?"
      footerLinkLabel="Sign Up"
      footerLinkTo="/signup"
    >
      <form onSubmit={handleSignIn} noValidate className="flex flex-col gap-4">
        <InputField
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <InputField
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {error && <AlertBanner variant="error">{error}</AlertBanner>}

        <Button
          type="submit"
          variant="listening"
          size="lg"
          disabled={loading}
          className="w-full mt-2"
        >
          {loading ? "Signing In..." : "Sign In"}
        </Button>
      </form>
    </AuthShell>
  );
};

export default SignIn;
