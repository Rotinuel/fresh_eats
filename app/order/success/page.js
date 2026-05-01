import { redirect } from 'next/navigation';

export default function SuccessRedirect({ searchParams }) {
  const ref = searchParams?.reference || searchParams?.ref || '';
  redirect(`/store/order/success${ref ? `?reference=${ref}` : ''}`);
}
