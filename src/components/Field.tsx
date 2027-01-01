type Props = { label: string; name: string; error?: string; as?: "input" | "textarea" | "select"; optional?: boolean; children?: React.ReactNode } & React.InputHTMLAttributes<HTMLElement> & { rows?: number };

export function Field({ label, name, error, as = "input", optional, children, className = "", ...rest }: Props) {
  const Tag = as as React.ElementType;
  return (
    <div className={className}>
      <label htmlFor={name} className="label">{label}{optional && <span className="font-normal text-muted"> (optional)</span>}</label>
      <Tag id={name} name={name} className="field" aria-invalid={!!error} aria-describedby={error ? `${name}-error` : undefined} {...rest}>{children}</Tag>
      {error && <p id={`${name}-error`} className="error">{error}</p>}
    </div>
  );
}
