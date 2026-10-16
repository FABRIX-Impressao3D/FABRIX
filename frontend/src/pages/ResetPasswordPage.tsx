import { Link, useNavigate, useSearchParams } from "react-router";
import { useState, type SubmitEvent } from "react";
import { Check, Eye, EyeOff, Lock } from "lucide-react";
import AuthShell from "../components/auth/AuthShell";
import TextField from "../components/ui/TextField";
import Button from "../components/ui/Button";
import { getErrorMessage } from "../lib/api";
import { resetPassword } from "../services/authService";

const ResetPasswordPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!token) return;

    if (password.length < 8 || password.length > 72) {
      setError("A senha deve ter entre 8 e 72 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    setSubmitting(true);

    try {
      await resetPassword(token, password);
      navigate("/login", {
        replace: true,
        state: { passwordReset: true },
      });
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Não foi possível redefinir a senha. Tente novamente.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const passwordToggle = (
    <button
      type="button"
      onClick={() => setShowPassword((visible) => !visible)}
      aria-label={showPassword ? "Ocultar senhas" : "Mostrar senhas"}
      className="text-ink-muted"
    >
      {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
    </button>
  );

  return (
    <AuthShell
      breadcrumb={[
        { label: "Início", to: "/" },
        { label: "Entrar", to: "/login" },
        { label: "Nova senha" },
      ]}
      title="Crie uma nova senha."
      subtitle="Escolha uma senha com pelo menos 8 caracteres."
    >
      {!token ? (
        <div className="flex flex-col gap-4">
          <p
            role="alert"
            className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
          >
            Link inválido. Peça um novo link de recuperação.
          </p>
          <Link to="/recuperar-senha" className="text-sm font-semibold text-action">
            Pedir novo link →
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <TextField
            label="Nova senha"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            icon={<Lock size={18} className="text-ink-muted" aria-hidden />}
          />
          <TextField
            label="Confirmar nova senha"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            icon={passwordToggle}
          />

          {error && (
            <div role="alert" className="flex flex-col gap-2">
              <p className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning">
                {error}
              </p>
              <Link
                to="/recuperar-senha"
                className="text-[13px] font-semibold text-action"
              >
                Pedir novo link →
              </Link>
            </div>
          )}

          <Button
            type="submit"
            fullWidth
            disabled={submitting}
            icon={<Check size={18} aria-hidden />}
          >
            {submitting ? "Salvando..." : "Redefinir senha"}
          </Button>
        </form>
      )}
    </AuthShell>
  );
};

export default ResetPasswordPage;
