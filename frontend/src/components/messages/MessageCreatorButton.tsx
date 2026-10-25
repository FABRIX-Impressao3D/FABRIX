import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../lib/api";
import { openConversation } from "../../services/messageService";
import Button from "../ui/Button";

type MessageCreatorButtonProps = {
  creatorId: string;
  // Modelo de onde a conversa começa ("Sobre: ..."), quando houver.
  digitalModelId?: string;
  label?: string;
  variant?: "primary" | "secondary";
  size?: "md" | "sm";
  fullWidth?: boolean;
};

const MessageCreatorButton = ({
  creatorId,
  digitalModelId,
  label = "Enviar mensagem",
  variant = "secondary",
  size = "md",
  fullWidth = false,
}: MessageCreatorButtonProps) => {
  const { status, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ninguém conversa consigo mesmo (o backend também recusa).
  if (user?.id === creatorId) return null;

  const handleClick = async () => {
    if (status !== "authenticated") {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const conversation = await openConversation(creatorId, digitalModelId);
      navigate(`/mensagens/${conversation.id}`);
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível abrir a conversa."));
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <Button
        variant={variant}
        size={size}
        fullWidth={fullWidth}
        disabled={busy}
        onClick={handleClick}
      >
        {busy ? "Abrindo conversa..." : label}
      </Button>
      {error && (
        <p role="alert" className="text-xs font-semibold text-warning">
          {error}
        </p>
      )}
    </div>
  );
};

export default MessageCreatorButton;
