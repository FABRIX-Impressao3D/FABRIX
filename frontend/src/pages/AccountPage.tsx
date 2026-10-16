import { Store } from "lucide-react";
import { Link } from "react-router";
import Notice from "../components/ui/Notice";
import TextField from "../components/ui/TextField";
import { useAuth } from "../contexts/AuthContext";

const AccountPage = () => {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Sua conta, do seu jeito
        </h1>
        <p className="text-[15px] text-ink-muted">
          Gerencie suas informações, endereços e preferências.
        </p>
      </div>

      <section className="flex flex-col gap-5 rounded-xl border border-line bg-card p-6">
        <h2 className="text-xl font-semibold text-ink">Dados pessoais</h2>
        <div className="grid grid-cols-2 gap-x-6 gap-y-5">
          <TextField label="Nome completo" value={user.name} readOnly />
          <TextField label="E-mail" value={user.email} readOnly />
        </div>
        {/* TODO: backend sem PATCH /users/me, telefone, CPF e newsletter */}
        <p className="text-xs text-ink-muted">
          A edição dos dados pessoais estará disponível em breve.
        </p>
      </section>

      {user.sellerAuthorized && (
        <Notice
          icon={<Store size={20} className="text-action" aria-hidden />}
          title="Você também pode vender"
        >
          Seu acesso de vendedor está ativo.{" "}
          <Link to="/vendedor" className="font-semibold text-action">
            Abrir painel do vendedor
          </Link>
        </Notice>
      )}
    </>
  );
};

export default AccountPage;
