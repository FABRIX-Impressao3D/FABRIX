import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useAuth } from "../contexts/AuthContext";
import { useState } from "react";
import type { SubmitEvent } from "react";
import { getErrorMessage } from "../lib/api";
import { ArrowRight, Eye, EyeOff, Mail, Store } from "lucide-react";
import TextField from "../components/ui/TextField";
import Checkbox from "../components/ui/Checkbox";
import Button from "../components/ui/Button";
import AuthShell from "../components/auth/AuthShell";

const LoginPage = () => {
  const { status, login } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as {
    from?: string;
    passwordReset?: boolean;
    accountCreated?: boolean;
  } | null;
  const passwordReset = Boolean(locationState?.passwordReset);
  const accountCreated = Boolean(locationState?.accountCreated);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const from = locationState?.from ?? "/";

  if (status === "loading") return null;

  if (status === "authenticated") return <Navigate to={from} replace />;

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(email, password, remember);
      navigate(from, { replace: true });
    } catch (err) {
      setError(
        getErrorMessage(err, "Não foi possível entrar. Tente novamente."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      breadcrumb={[{ label: "Início", to: "/" }, { label: "Entrar" }]}
      title="Que bom ter você aqui."
      subtitle="Entre para acompanhar suas compras e suas criações."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <TextField
          label="E-mail"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          icon={<Mail size={18} className="text-ink-muted" aria-hidden />}
        />
        <TextField
          label="Senha"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          icon={
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            >
              {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
            </button>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Checkbox
            label="Manter conectado"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
          />
          <Link
            to="/recuperar-senha"
            className="text-[13px] font-semibold text-action"
          >
            Esqueci minha senha
          </Link>
        </div>

        {passwordReset && !error && (
          <p
            role="status"
            className="rounded-lg bg-blue-soft px-4 py-3 text-[13px] font-semibold text-navy"
          >
            Senha redefinida! Entre com a nova senha.
          </p>
        )}

        {accountCreated && !error && (
          <p
            role="status"
            className="rounded-lg bg-blue-soft px-4 py-3 text-[13px] font-semibold text-navy"
          >
            Conta criada! Entre com seu e-mail e senha.
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
          >
            {error}
          </p>
        )}

        <Button
          type="submit"
          fullWidth
          disabled={submitting}
          icon={<ArrowRight size={18} aria-hidden />}
        >
          {submitting ? "Entrando..." : "Entrar na minha conta"}
        </Button>
      </form>
      <div className="h-px bg-line" />
      <p className="text-center text-sm text-ink">
        É sua primeira vez na FABRIX?
      </p>

      <Button
        variant="secondary"
        fullWidth
        onClick={() => navigate("/cadastro")}
      >
        Criar uma conta
      </Button>

      <div className="flex items-start gap-3 rounded-lg bg-blue-soft p-4.5">
        <Store size={20} className="shrink-0 text-navy" aria-hidden />
        <div className="flex flex-col gap-1">
          <p className="text-sm font-semibold text-ink">
            Uma conta, dois caminhos
          </p>
          <p className="text-[13px] text-ink-muted">
            Com o mesmo cadastro você pode comprar produtos ou abrir sua própria
            loja.
          </p>
        </div>
      </div>

      <p className="text-[11px] text-ink-muted">
        Ao continuar, você concorda com os termos de uso e a política de
        privacidade da Fabrix.
      </p>
    </AuthShell>
  );
};

export default LoginPage;
