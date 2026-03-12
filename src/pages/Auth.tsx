import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { TrendingUp } from "lucide-react";
import { useAuth } from "@/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type LocationState = { from?: string } | null;

export default function AuthPage() {
  const { signInWithGoogle, signInWithPassword, signUpWithPassword, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as LocationState)?.from ?? "/upload";

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const emailValid = useMemo(() => email.trim().includes("@"), [email]);

  if (user) {
    navigate(from, { replace: true });
    return null;
  }

  const handleGoogle = async () => {
    setStatus(null);
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (e: any) {
      setStatus(e?.message ?? "Google sign-in failed.");
      setBusy(false);
    }
  };

  const handlePassword = async () => {
    setStatus(null);
    if (!emailValid || password.length < 6) {
      setStatus("Enter a valid email and a password (min 6 chars).");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        await signUpWithPassword(email.trim(), password);
        setStatus("Check your inbox to confirm your email, then sign in.");
        setMode("signin");
      } else {
        await signInWithPassword(email.trim(), password);
        navigate(from, { replace: true });
      }
    } catch (e: any) {
      setStatus(e?.message ?? "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background grid-bg flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-center gap-2">
          <TrendingUp className="w-6 h-6 text-primary" />
          <span className="font-bold text-foreground text-lg">StockTax Pro</span>
        </div>

        <Card className="card-finance">
          <CardHeader>
            <CardTitle>Welcome back</CardTitle>
            <CardDescription>Sign in to save your uploads and access them anywhere.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleGoogle}
              disabled={busy}
            >
              Continue with Google
            </Button>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <div className="flex-1 h-px bg-border" />
              <span>or</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <Tabs value={mode} onValueChange={(v) => setMode(v as any)}>
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="signin">Sign in</TabsTrigger>
                <TabsTrigger value="signup">Sign up</TabsTrigger>
              </TabsList>

              <TabsContent value="signin" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email-in">Email</Label>
                  <Input
                    id="email-in"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    autoComplete="email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pwd-in">Password</Label>
                  <Input
                    id="pwd-in"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                </div>
                <Button className="w-full" onClick={handlePassword} disabled={busy}>
                  Sign in
                </Button>
              </TabsContent>

              <TabsContent value="signup" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email-up">Email</Label>
                  <Input
                    id="email-up"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    autoComplete="email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pwd-up">Password</Label>
                  <Input
                    id="pwd-up"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    autoComplete="new-password"
                  />
                </div>
                <Button className="w-full" onClick={handlePassword} disabled={busy}>
                  Create account
                </Button>
              </TabsContent>
            </Tabs>

            {status && (
              <div className="text-sm text-muted-foreground bg-muted/40 border border-border rounded-md p-3">
                {status}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="text-center text-xs text-muted-foreground">
          By continuing, you agree to store your uploaded trades in your account.
        </div>
      </div>
    </div>
  );
}

