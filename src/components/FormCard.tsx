export const inputClassName =
  "w-full rounded-xl border border-cream-500 bg-cream-50 px-4 py-3 text-sm outline-none focus:border-coral-500";

type FormFieldProps = {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
};

export function FormField({ label, htmlFor, children }: FormFieldProps) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}

type FormCardProps = {
  title: string;
  onSubmit: () => void;
  onCancel: () => void;
  submitLabel: string;
  pendingLabel: string;
  pending: boolean;
  error?: string;
  className?: string;
  children: React.ReactNode;
};

export default function FormCard({
  title,
  onSubmit,
  onCancel,
  submitLabel,
  pendingLabel,
  pending,
  error,
  className = "mt-8",
  children,
}: FormCardProps) {
  return (
    <section
      className={`rounded-2xl border border-cream-400 bg-white p-6 ${className}`}
    >
      <h3 className="text-lg font-bold">{title}</h3>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
        className="mt-6"
      >
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {children}
        </div>

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-cream-500 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={pending}
            className="rounded-xl bg-coral-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-coral-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? pendingLabel : submitLabel}
          </button>
        </div>
      </form>
    </section>
  );
}
