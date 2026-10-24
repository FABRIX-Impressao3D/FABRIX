import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../lib/api";
import { followCreator, unfollowCreator } from "../../services/creatorService";
import type { FollowState } from "../../types/creator";
import Button from "../ui/Button";

type FollowButtonProps = {
  creatorId: string;
  following: boolean;
  onChange: (state: FollowState) => void;
  fullWidth?: boolean;
  size?: "md" | "sm";
};

const FollowButton = ({
  creatorId,
  following,
  onChange,
  fullWidth = false,
  size = "md",
}: FollowButtonProps) => {
  const { status, user } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ninguém segue a si mesmo (o backend também recusa).
  if (user?.id === creatorId) return null;

  const handleClick = async () => {
    if (status !== "authenticated") {
      navigate("/login");
      return;
    }

    setBusy(true);
    setError(null);

    try {
      onChange(
        following
          ? await unfollowCreator(creatorId)
          : await followCreator(creatorId),
      );
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível atualizar."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <Button
        variant={following ? "secondary" : "primary"}
        fullWidth={fullWidth}
        disabled={busy}
        aria-pressed={following}
        onClick={handleClick}
        size={size}
      >
        {following ? "Já seguindo" : "Seguir"}
      </Button>
      {error && (
        <p role="alert" className="text-xs font-semibold text-warning">
          {error}
        </p>
      )}
    </div>
  );
};

export default FollowButton;
