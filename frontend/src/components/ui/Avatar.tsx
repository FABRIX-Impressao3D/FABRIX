import { getInitials } from "../../lib/format";

type AvatarProps = {
  name: string;
  url?: string | null;
  // Classes de tamanho e de texto das iniciais (ex.: "size-10 text-sm").
  className?: string;
};

// Foto redonda ou, sem foto, as iniciais.
const Avatar = ({ name, url, className = "size-10 text-sm" }: AvatarProps) =>
  url ? (
    <img
      src={url}
      alt=""
      aria-hidden
      className={`shrink-0 rounded-full border border-line object-cover ${className}`}
    />
  ) : (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full bg-blue-soft font-semibold text-action ${className}`}
    >
      {getInitials(name)}
    </span>
  );

export default Avatar;
