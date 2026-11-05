import { Link, useNavigate } from "react-router";
import { useAuth } from "../contexts/AuthContext";
import { useState, type SubmitEvent } from "react";
import api, { getErrorMessage } from "../lib/api";
import { ArrowRight, Eye, EyeOff, Mail } from "lucide-react";
import AuthShell from "../components/auth/AuthShell";
import TextField from "../components/ui/TextField";
import Button from "../components/ui/Button";
import Checkbox from "../components/ui/Checkbox";
import { formatPhone, isValidPhone, onlyDigits } from "../lib/format";

type Intent = "buy" | "sell";

const RegisterPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [intent, setIntent] = useState<Intent>("buy");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [newsletter, setNewsletter] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!isValidPhone(phone)) {
      setError("Informe um telefone válido com DDD.");
      return;
    }
    if (password.length < 8) {
      setError("A senha deve ter pelo menos 8 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }
    if (!acceptTerms) {
      setError("Aceite os termos de uso para continuar.");
      return;
    }

    setSubmitting(true);

    try {
      await api.post("/users", {
        name: name.trim(),
        email: email.trim(),
        phone: onlyDigits(phone),
        newsletter,
        password,
      });
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          "Não foi possível criar a conta. Tente novamente.",
        ),
      );
      setSubmitting(false);
      return;
    }

    try {
      await login(email, password, true);
      navigate(intent === "sell" ? "/vender" : "/", { replace: true });
    } catch {
      // A conta já existe: reenviar o cadastro daria "e-mail já em uso".
      navigate("/login", { replace: true, state: { accountCreated: true } });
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
      breadcrumb={[{ label: "Início", to: "/" }, { label: "Criar conta" }]}
      title="Comece a dar forma às ideias."
      subtitle="Crie sua conta para comprar e, se quiser, vender na FABRIX."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <TextField
          label="Nome completo *"
          autoComplete="name"
          required
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <TextField
          label="E-mail *"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          icon={<Mail size={18} className="text-ink-muted" />}
        />
        <TextField
          label="Telefone *"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          maxLength={15}
          placeholder="(11) 99999-1234"
          required
          value={phone}
          onChange={(e) => setPhone(formatPhone(e.target.value))}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Senha *"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            icon={passwordToggle}
          />
          <TextField
            label="Confirmar Senha *"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            icon={passwordToggle}
          />
        </div>

        <p className="-mt-3 text-xs text-ink-muted">
          Use pelo menos 8 caracteres.
        </p>

        <div className="flex flex-col gap-3">
          <p id="intent-label" className="text-sm font-semibold text-ink">
            Como você quer começar?
          </p>
          <div
            role="group"
            aria-labelledby="intent-label"
            className="grid gap-3 sm:grid-cols-2"
          >
            <Button
              variant={intent === "buy" ? "primary" : "secondary"}
              aria-pressed={intent === "buy"}
              onClick={() => setIntent("buy")}
            >
              Quero comprar
            </Button>
            <Button
              variant={intent === "sell" ? "primary" : "secondary"}
              aria-pressed={intent === "sell"}
              onClick={() => setIntent("sell")}
            >
              Quero vender
            </Button>
          </div>

          <p className="text-xs text-ink-muted">
            Você pode mudar de caminho a qualquer momento na sua conta.
          </p>
        </div>

        <Checkbox
          label="Li e aceito os termos de uso e a política de privacidade. *"
          checked={acceptTerms}
          onChange={(e) => setAcceptTerms(e.target.checked)}
        />
                <p className="-mt-2 pl-7 text-xs text-ink-muted">
          Leia os{" "}
          <Link to="/termos" target="_blank" className="font-semibold text-action">
            Termos de uso
          </Link>{" "}
          e a{" "}
          <Link
            to="/privacidade"
            target="_blank"
            className="font-semibold text-action"
          >
            Política de privacidade
          </Link>
          .
        </p>
        <Checkbox
          label="Quero receber novidades e inspirações por e-mail."
          checked={newsletter}
          onChange={(e) => setNewsletter(e.target.checked)}
        />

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
          {submitting ? "Criando conta..." : "Criar minha conta"}
        </Button>
      </form>

      <div className="flex items-center justify-between text-[13px]">
        <span className="text-ink-muted">Já tem uma conta?</span>
        <Link to="/login" className="font-semibold text-action">
          Entrar na Fabrix
        </Link>
      </div>
    </AuthShell>
  );
};

export default RegisterPage;
