import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabaseClient";

export default function AuthCallback() {
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    supabase.auth.getSession().then(() => {
      if (cancelled) return;
      navigate("/upload", { replace: true });
    });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return (
    <div className="min-h-screen bg-background grid-bg flex items-center justify-center px-6">
      <div className="text-sm text-muted-foreground">Signing you in…</div>
    </div>
  );
}

