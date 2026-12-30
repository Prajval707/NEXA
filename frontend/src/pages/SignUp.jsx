import React, { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserDataContext } from "../context/userDataContext";
import { getApiErrorMessage } from "../api/client";
import { signUp } from "../api/auth";
import AuthShell from "../components/auth/AuthShell";
import Button from "../components/ui/Button";
import InputField from "../components/ui/InputField";
import AlertBanner from "../components/ui/AlertBanner";

const SignUp = () => {
  const { setUserData } = useContext(UserDataContext);
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError("Please enter your full name.");
      return;
    }
    if (!trimmedEmail) {
      setError("Please enter your email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const result = await signUp({
        name: trimmedName,
        email: trimmedEmail,
        password,
      });
      setUserData(result.data);
      navigate("/customize");
    } catch (err) {
      setError(getApiErrorMessage(err, "Sign up failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Set up your personal NEXA voice assistant."
      footerPrompt="Already have an account?"
      footerLinkLabel="Sign In"
      footerLinkTo="/signin"
    >
      <form onSubmit={handleSignUp} noValidate className="flex flex-col gap-4">
        <InputField
          label="Full Name"
          type="text"
          name="name"
          autoComplete="name"
          placeholder="Enter your full name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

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
          autoComplete="new-password"
          minLength={6}
          placeholder="Create a password"
          helperText="Must be at least 6 characters."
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
          {loading ? "Creating Account..." : "Sign Up"}
        </Button>
      </form>
    </AuthShell>
  );
};

export default SignUp;
