export default function FieldError({
  id,
  message,
  className = "",
}: {
  id?: string;
  message?: string | null;
  className?: string;
}) {
  if (!message) return null;

  return (
    <p
      id={id}
      role="alert"
      className={`mt-1 text-xs font-medium text-red-600 ${className}`}
    >
      {message}
    </p>
  );
}
