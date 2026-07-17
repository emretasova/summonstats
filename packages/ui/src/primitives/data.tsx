import type {
  HTMLAttributes,
  ReactNode,
  TableHTMLAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from "react";

export function Pagination({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <nav className="ss-pagination" aria-label={label}>
      {children}
    </nav>
  );
}

export function ProgressBase({
  label,
  value,
  max = 100,
}: {
  label: string;
  value?: number;
  max?: number;
}) {
  return (
    <label className="ss-progress">
      <span>{label}</span>
      <progress value={value} max={max} />
    </label>
  );
}

export function Skeleton({ label = "Loading" }: { label?: string }) {
  return (
    <span className="ss-skeleton" role="status" aria-label={label}>
      <span className="ss-skeleton__shape" aria-hidden="true" />
    </span>
  );
}

export function TableFrame({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div
      className="ss-table-frame"
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      <table className="ss-table">{children}</table>
    </div>
  );
}

export function TableHead({
  children,
  ...props
}: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead {...props}>{children}</thead>;
}

export function TableBody({
  children,
  ...props
}: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody {...props}>{children}</tbody>;
}

export function TableRow({
  children,
  ...props
}: HTMLAttributes<HTMLTableRowElement>) {
  return <tr {...props}>{children}</tr>;
}

export function TableHeaderCell({
  children,
  scope = "col",
  ...props
}: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th {...props} scope={scope}>
      {children}
    </th>
  );
}

export function TableCell({
  children,
  ...props
}: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td {...props}>{children}</td>;
}

export function TableBase({
  children,
  className = "",
  ...props
}: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <table {...props} className={`ss-table ${className}`.trim()}>
      {children}
    </table>
  );
}

export function FormErrorSummary({
  title,
  errors,
}: {
  title: string;
  errors: readonly string[];
}) {
  if (!errors.length) return null;
  return (
    <section className="ss-form-error" role="alert" tabIndex={-1}>
      <strong>{title}</strong>
      <ul>
        {errors.map((error) => (
          <li key={error}>{error}</li>
        ))}
      </ul>
    </section>
  );
}
