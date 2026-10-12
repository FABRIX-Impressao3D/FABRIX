import { Link, useNavigate } from "react-router";
import AuthShell from "../components/auth/AuthShell";
import { useState, type SubmitEvent } from "react";
import TextField from "../components/ui/TextField";
import { Mail, Send, ShieldCheck } from "lucide-react";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";

const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [attempted, setAttempted] = useState(false);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    //TODO: integrar quando o backend tiver o endpoint
    setAttempted(true)
  };

  return (
    <AuthShell
      breadcrumb={[
        { label: "Início", to: "/" },
        { label: "Entrar", to: "/login" },
        { label: "Recuperar senha" },
      ]}
      title="Vamos recuperar seu acesso."
      subtitle="Informe o e-mail cadastrado. Enviaremos as instruções para criar uma nova senha."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <TextField
          label="E-mail da sua conta"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          icon={<Mail size={18} className="text-ink-muted" aria-hidden />}
        />

        {attempted && (
          <p
            role="status"
            className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
          >
            A recuperação de senha ainda não está disponível. Nenhum e-mail foi
            enviado.
          </p>
        )}
        <Button type="submit" fullWidth icon={<Send size={18} aria-hidden />}>
          Enviar link de recuperação
        </Button>
      </form>

      <Notice
        icon={<ShieldCheck size={20} className="text-action" aria-hidden />}
        title="Sua segurança vem primeiro"
      >
        Se este e-mail estiver cadastrado, você receberá um link válido por 30
        minutos. Não compartilhe esse link com ninguém.
      </Notice>

      <div className="flex flex-col gap-5 rounded-xl border border-line bg-card p-6">
        <h2 className="text-xl font-semibold text-ink">
          Não encontrou o e-mail?
        </h2>
        <div className="flex flex-col gap-2.5 text-[13px]">
          <p className="text-ink-muted">
            Confira a caixa de spam ou lixo eletrônico. Aguarde alguns minutos
            antes de solicitar um novo envio.
          </p>
          <Link to="/ajuda" className="font-semibold text-action">
            Preciso de ajuda com meu acesso →
          </Link>
        </div>
      </div>

      <Button variant="secondary" fullWidth onClick={() => navigate("/login")}>
        ← Voltar para o login
      </Button>
    </AuthShell>
  );
};

export default ForgotPasswordPage;
