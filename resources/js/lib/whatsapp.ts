/**
 * WhatsApp deep links for invoice sharing.
 *
 * `number` is the backend-normalized destination (digits only). When it is
 * missing the chat picker is used, so the customer never receives a malformed
 * link.
 */
export function whatsappUrl(number: string | null | undefined, message: string): string {
  const text = `text=${encodeURIComponent(message)}`
  return number ? `https://wa.me/${number}?${text}` : `https://wa.me/?${text}`
}
