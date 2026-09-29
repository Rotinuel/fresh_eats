import { redirect } from 'next/navigation';

// Paystack sends customers back here. In Next.js 16 `searchParams` is a Promise and must be awaited.
export default async function SuccessRedirect({ searchParams }) {
  const params = await searchParams;
  const ref = params?.reference || params?.trxref || params?.ref || '';
  redirect(`/store/order/success${ref ? `?reference=${encodeURIComponent(ref)}` : ''}`);
}
