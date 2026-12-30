export type ReceiptLineItem = {
  id: string
  label: string
  amountLabel: string
}

export type ReceiptPreviewVariant2Props = {
  orderLabel: string
  dateLabel: string
  statusLabel: string
  items: ReceiptLineItem[]
  subtotalLabel: string
  taxLabel: string
  totalLabel: string
  paymentMethodLabel: string
}

/**
 * Copy-and-own Tailwind component. Modern digital-receipt card with a paid
 * status badge and a payment-method footer — a UI-native alternative to the
 * thermal-receipt styling in Variant 1, distinct from
 * application-invoice-table's row-based layout.
 */
export function ReceiptPreviewVariant2({
  orderLabel,
  dateLabel,
  statusLabel,
  items,
  subtotalLabel,
  taxLabel,
  totalLabel,
  paymentMethodLabel,
}: ReceiptPreviewVariant2Props) {
  return (
    <div className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-gray-900">Receipt</h2>
          <p className="mt-0.5 text-xs text-gray-500">
            {orderLabel} &middot; {dateLabel}
          </p>
        </div>
        <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
          {statusLabel}
        </span>
      </div>

      <div className="mt-4 flex flex-col gap-2 border-t border-gray-100 pt-4">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between text-sm">
            <span className="text-gray-700">{item.label}</span>
            <span className="text-gray-900">{item.amountLabel}</span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-1.5 border-t border-gray-100 pt-4 text-sm">
        <div className="flex justify-between text-gray-500">
          <span>Subtotal</span>
          <span>{subtotalLabel}</span>
        </div>
        <div className="flex justify-between text-gray-500">
          <span>Tax</span>
          <span>{taxLabel}</span>
        </div>
        <div className="flex justify-between text-base font-semibold text-gray-900">
          <span>Total</span>
          <span>{totalLabel}</span>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-md bg-gray-50 px-3 py-2 text-xs text-gray-600">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="size-4 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0018.75 4.5H5.25A2.25 2.25 0 003 6.75v10.5A2.25 2.25 0 005.25 19.5z"
          />
        </svg>
        {paymentMethodLabel}
      </div>
    </div>
  )
}

/** @deprecated Use `ReceiptPreviewVariant2`. Kept so existing imports keep working. */
export const ReceiptPreview = ReceiptPreviewVariant2
