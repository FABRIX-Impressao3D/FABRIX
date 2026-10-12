import { Link, Navigate, useNavigate } from "react-router";
import { useAuth } from "../contexts/AuthContext";
import { useState } from "react";
import type { SubmitEvent } from "react";
import { getErrorMessage } from "../lib/api";
import Container from "../components/ui/Container";
import Breadcrumb from "../components/ui/Breadcrumb";
import Badge from "../components/ui/Badge";
import loginHero from "../assets/login-hero.jpg";
import { ArrowRight, Box, Eye, EyeOff, Mail, Store } from "lucide-react";
import TextField from "../components/ui/TextField";
import Checkbox from "../components/ui/Checkbox";
import Button from "../components/ui/Button";

const LoginPage = () => {
  const { status, login } = useAuth();

  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (status === "loading") return null;

  if (status === "authenticated") return <Navigate to="/" replace />;

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(email, password, remember);
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        getErrorMessage(err, "Não foi possível entrar. Tente novamente."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <Breadcrumb items={[{ label: "Início", to: "/" }, { label: "Entrar" }]} />

      <div className="flex">
        <section className="flex min-h-160 w-145 shrink-0 flex-col items-start gap-6.5 rounded-l-5 bg-navy p-12">
          <Badge>CRIAR • COMPRAR • VENDER</Badge>

          <h2 className="text-[38px] leading-[1.45] font-bold text-white">
            Boas ideias merecem ganhar forma.
          </h2>

          <p className="text-[15px] text-ink-on-dark">
            Encontre peçar únicas ou transforme sua criatividade em uma loja na
            Fabrix.
          </p>

          <img
            src={loginHero}
            alt="Peças impressas em 3D: um vado azul e uma luminária"
            className="h-65 w-full rounded-xl object-cover"
          />

          <div className="flex items-center gap-2 text-xs text-ink-on-dark">
            <Box size={20} aria-hidden />
            Feito em camadas. Pensado para você.
          </div>
        </section>

        <section className="flex flex-1 flex-col gap-6 rounded-r-[20px] bg-card p-12">
          <div className="flex flex-col gap-2">
            <h1 className="text-[34px] leading-[1.45] font-bold text-ink">
              Que bom ter você aqui.
            </h1>

            <p className="text-[15px] text-ink-muted">
              Entre para acompanhar suas compras e suas criações.
            </p>
          </div>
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

            <div className="flex items-center justify-between">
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
            É sua primeira vex na FABRIX?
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
                Com o mesmo cadastro você pode comprar produtos ou abrir sua
                própria loja.
              </p>
            </div>
          </div>

          <p className="text-[11px] text-ink-muted">
            Ao continuar, você concorda com os termos de uso e a política de
            privacidade da Fabrix.
          </p>
        </section>
      </div>
    </Container>
  );
};

export default LoginPage;
