import { ArrowRight, Search, Store } from "lucide-react";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import TextField from "../components/ui/TextField";
import Container from "../components/ui/Container";
import { useEffect } from "react";
import api, { getErrorMessage } from "../lib/api";

const HomePage = () => {
  useEffect(() => {
    api
      .get("/categories")
      .then((res) => console.log("categorias", res.data))
      .catch((err) => console.log("erro:", getErrorMessage(err)));

    api
      .get("/users/me")
      .catch((err) => console.log("Esperado (401):", getErrorMessage(err)));
  }, []);

  return (
    <Container className="py-12">
      <div className="flex flex-wrap items-center gap-4">
        <Button icon={<ArrowRight size={18} />}>Explorar produtos</Button>
        <Button variant="secondary" icon={<Store size={18} />}>
          Quero vender
        </Button>
        <Button variant="secondary" size="sm">
          Ver detalhes
        </Button>
        <Button size="sm">1</Button>
        <Button disabled>Desabilitado</Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Badge>Produzido sob demanda</Badge>
        <Badge tone="success">Entregue</Badge>
        <Badge tone="warning">A produzir</Badge>
        <Badge tone="neutral">Rascunho</Badge>
      </div>

      <div className="w-72">
        <TextField
          label="Buscar no catálogo"
          placeholder="Digite um produto"
          icon={<Search size={18} className="text-ink-muted" />}
        />
      </div>
    </Container>
  );
};

export default HomePage;
