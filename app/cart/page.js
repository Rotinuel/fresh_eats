import { redirect } from 'next/navigation';

export default function CartRedirect() {
  redirect('/store/cart');
}
